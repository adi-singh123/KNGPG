"use server";

import { randomBytes, createHash } from "node:crypto";
import { compare } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import {periodOf} from "@/lib/rent";
import {cleanFileName,detectAllowedMime,detectImageMime,encryptDocument} from "@/lib/crypto";
import { createOwnerSession, endOwnerSession, getOwnerSession } from "@/lib/auth";

export type LoginState = { error?: string };
export async function loginAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) }).safeParse({
    email: formData.get("email"), password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter a valid email and password." };
  const email = parsed.data.email.trim().toLowerCase();
  const attempt = await db.loginAttempt.findUnique({ where: { email } });
  if (attempt?.blockedUntil && attempt.blockedUntil > new Date()) return { error: "Too many attempts. Try again in 15 minutes." };
  const owner = await db.owner.findUnique({ where: { email } });
  const ok = owner ? await compare(parsed.data.password, owner.passwordHash) : false;
  if (!ok) {
    const failures = (attempt?.failureCount ?? 0) + 1;
    await db.loginAttempt.upsert({
      where: { email },
      create: { email, failureCount: failures, blockedUntil: failures >= 5 ? new Date(Date.now() + 15 * 60_000) : null },
      update: { failureCount: failures, blockedUntil: failures >= 5 ? new Date(Date.now() + 15 * 60_000) : null },
    });
    return { error: "The email or password doesn't match." };
  }
  await db.loginAttempt.deleteMany({ where: { email } });
  if(!owner)return {error:"The email or password does not match."};
  await createOwnerSession(owner);
  redirect("/dashboard");
}

export async function logoutAction() {
  await endOwnerSession();
  redirect("/login");
}

async function ownerOrRedirect() {
  const owner = await getOwnerSession();
  if (!owner) redirect("/login");
  return owner;
}

export async function createPropertyAction(formData: FormData) {
  const owner = await ownerOrRedirect();
  const parsed = z.object({
    name: z.string().trim().min(2).max(80),
    code: z.string().trim().min(2).max(24).regex(/^[a-zA-Z0-9-]+$/),
    address: z.string().trim().max(240).optional(),
    contactPhone: z.string().trim().max(24).optional(),
  }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Please check the property details.");
  await db.property.create({ data: { ...parsed.data, code: parsed.data.code.toUpperCase() } });
  await db.auditEvent.create({ data: { ownerId: owner.id, action: "PROPERTY_CREATED", entityType: "Property" } });
  revalidatePath("/dashboard"); revalidatePath("/properties");
  redirect("/properties?created=1");
}

export async function createRoomAction(formData: FormData) {
  const owner = await ownerOrRedirect();
  const parsed = z.object({
    propertyId: z.string().min(1),
    roomNumber: z.string().trim().min(1).max(20),
    floor: z.coerce.number().int().min(0).max(100).optional(),
    monthlyRent: z.coerce.number().int().min(0).max(1_000_000),
  }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Please enter a room number and rent.");
  const property = await db.property.findUnique({ where: { id: parsed.data.propertyId } });
  if (!property) throw new Error("Choose a PG property.");
  await db.room.create({
    data: {
      propertyId: property.id,
      roomNumber: parsed.data.roomNumber,
      floor: parsed.data.floor,
      monthlyRent: parsed.data.monthlyRent,
      beds: { create: [{ label: "Bed 1" }, { label: "Bed 2" }] },
    },
  });
  await db.auditEvent.create({ data: { ownerId: owner.id, action: "ROOM_CREATED", entityType: "Room", metadata: property.name } });
  revalidatePath("/rooms"); revalidatePath("/dashboard");
  redirect("/rooms?created=1");
}

export type RoomNumberState={error?:string;success?:boolean};
export async function updateRoomNumberAction(_:RoomNumberState,formData:FormData):Promise<RoomNumberState> {
  const owner=await ownerOrRedirect();
  const parsed=z.object({roomId:z.string().min(1),roomNumber:z.string().trim().min(1).max(20)}).safeParse(Object.fromEntries(formData));
  if(!parsed.success)return {error:"Enter a valid room number."};
  const room=await db.room.findUnique({where:{id:parsed.data.roomId},select:{id:true,propertyId:true,roomNumber:true}});
  if(!room)return {error:"Room not found."};
  const duplicate=await db.room.findFirst({where:{propertyId:room.propertyId,roomNumber:parsed.data.roomNumber,id:{not:room.id}},select:{id:true}});
  if(duplicate)return {error:"That room number is already used in this PG."};
  try {
    await db.$transaction([
      db.room.update({where:{id:room.id},data:{roomNumber:parsed.data.roomNumber}}),
      db.auditEvent.create({data:{ownerId:owner.id,action:"ROOM_NUMBER_UPDATED",entityType:"Room",entityId:room.id,metadata:room.roomNumber+" → "+parsed.data.roomNumber}}),
    ]);
  } catch(error) {
    if(typeof error==="object"&&error!==null&&"code" in error&&error.code==="P2002")return {error:"That room number is already used in this PG."};
    return {error:"Could not update the room number. Please try again."};
  }
  revalidatePath("/rooms");revalidatePath("/dashboard");revalidatePath("/residents");
  return {success:true};
}

export type ResidentCreateState={error?:string};
export async function createResidentAction(_:ResidentCreateState,formData:FormData):Promise<ResidentCreateState> {
  const owner=await ownerOrRedirect();
  const parsed=z.object({
    fullName:z.string().trim().min(2).max(100),
    phone:z.string().trim().min(7).max(24),
    email:z.union([z.string().email().max(254),z.literal("")]),
    propertyId:z.string().min(1),
    bedId:z.union([z.string().min(1),z.literal("")]),
    newRoomNumber:z.string().trim().max(20).optional(),
    newRoomFloor:z.union([z.literal(""),z.coerce.number().int().min(0).max(100)]).optional(),
    newRoomBed:z.enum(["Bed 1","Bed 2"]).optional(),
    moveInAt:z.coerce.date(),
    monthlyRent:z.coerce.number().int().min(0).max(1_000_000),
    notes:z.string().trim().max(1000).optional(),
  }).safeParse(Object.fromEntries(formData));
  if(!parsed.success)return {error:"Check the required fields, rent amounts, and contact details."};
  const isCreatingRoom=parsed.data.bedId==="__new_room__";
  if(isCreatingRoom&&!parsed.data.newRoomNumber)return {error:"Enter a room number to create the room."};
  const photo=formData.get("residentPhoto"),identity=formData.get("identityProof");
  if(!(photo instanceof File)||photo.size===0)return {error:"Choose a resident photo before saving."};
  if(!(identity instanceof File)||identity.size===0)return {error:"Choose the Aadhaar photo or scan before saving."};
  if(photo.size>2*1024*1024)return {error:"The resident photo must be no larger than 2 MB."};
  if(identity.size>5*1024*1024)return {error:"The Aadhaar file must be no larger than 5 MB."};
  if(photo.size+identity.size>3_500*1024)return {error:"Together, the resident photo and Aadhaar file must be under 3.5 MB. Choose smaller files and retry."};
  const photoBytes=Buffer.from(await photo.arrayBuffer()),identityBytes=Buffer.from(await identity.arrayBuffer());
  const photoMime=detectImageMime(photoBytes),identityMime=detectAllowedMime(identityBytes);
  if(!photoMime)return {error:"The resident photo must be a JPEG, PNG, or HEIC image."};
  if(!identityMime)return {error:"The Aadhaar file must be a JPEG, PNG, HEIC image, or PDF."};
  let photoEncrypted,identityEncrypted;
  try {photoEncrypted=encryptDocument(photoBytes);identityEncrypted=encryptDocument(identityBytes);}
  catch(error){console.error("Resident document encryption failed",error);return {error:"Secure document storage is unavailable. Check the deployment encryption-key configuration."};}
  const uploads=[
    {category:"RESIDENT_PHOTO",originalName:cleanFileName(photo.name),mimeType:photoMime,byteSize:photoBytes.length,encryptedContent:photoEncrypted.content,iv:photoEncrypted.iv,authTag:photoEncrypted.authTag},
    {category:"IDENTITY_PROOF",originalName:cleanFileName(identity.name),mimeType:identityMime,byteSize:identityBytes.length,encryptedContent:identityEncrypted.content,iv:identityEncrypted.iv,authTag:identityEncrypted.authTag},
  ];
  try {
    await db.$transaction(async tx=>{
      let assignedBedId=parsed.data.bedId||null;
      if(isCreatingRoom){
        const roomNumber=parsed.data.newRoomNumber!;
        const existingRoom=await tx.room.findFirst({where:{propertyId:parsed.data.propertyId,roomNumber},select:{id:true}});
        if(existingRoom)throw new Error("A room with this number already exists in the selected PG. Choose another room number.");
        const room=await tx.room.create({data:{
          propertyId:parsed.data.propertyId,roomNumber,
          floor:parsed.data.newRoomFloor===""?null:parsed.data.newRoomFloor,
          monthlyRent:parsed.data.monthlyRent,
          beds:{create:[{label:"Bed 1"},{label:"Bed 2"}]},
        },include:{beds:true}});
        assignedBedId=room.beds.find(bed=>bed.label===(parsed.data.newRoomBed||"Bed 1"))?.id??null;
        if(!assignedBedId)throw new Error("Could not create a bed for the new room. Please retry.");
        await tx.auditEvent.create({data:{ownerId:owner.id,action:"ROOM_CREATED",entityType:"Room",metadata:roomNumber}});
      }else if(assignedBedId){
        const bed=await tx.bed.findUnique({where:{id:assignedBedId},include:{room:true,resident:true}});
        if(!bed||bed.room.propertyId!==parsed.data.propertyId||bed.resident)throw new Error("That bed is no longer available at the selected PG.");
      }
      const resident=await tx.resident.create({data:{
        fullName:parsed.data.fullName,phone:parsed.data.phone,email:parsed.data.email||null,
        propertyId:parsed.data.propertyId,bedId:assignedBedId==="__new_room__"?null:assignedBedId,moveInAt:parsed.data.moveInAt,
        rentDueDay:parsed.data.moveInAt.getUTCDate(),monthlyRent:parsed.data.monthlyRent,securityDeposit:0,
        emergencyName:null,emergencyPhone:null,notes:parsed.data.notes||null,
        documents:{create:uploads},
        payments:{create:{period:periodOf(parsed.data.moveInAt),dueAt:parsed.data.moveInAt,amountDue:parsed.data.monthlyRent}},
      }});
      await tx.auditEvent.create({data:{ownerId:owner.id,action:"RESIDENT_CREATED",entityType:"Resident",entityId:resident.id}});
    });
  } catch(error){
    console.error("Resident creation failed",error);
    const message=error instanceof Error?error.message:"";
    if(message==="That bed is no longer available at the selected PG."||message==="A room with this number already exists in the selected PG. Choose another room number."||message==="Could not create a bed for the new room. Please retry.")return {error:message};
    return {error:"Could not save the resident to the database. Please retry; no record was saved."};
  }
  revalidatePath("/residents");revalidatePath("/rooms");revalidatePath("/dashboard");revalidatePath("/rent");
  redirect("/residents?created=1");
}
export async function markPaymentPaidAction(formData: FormData) {
  const owner = await ownerOrRedirect();
  const paymentId = String(formData.get("paymentId") ?? "");
  const amount = Number(formData.get("amountPaid"));
  const bankReceived = formData.get("bankReceived") === "yes";
  const mode = bankReceived ? "BANK" : String(formData.get("paymentMode") ?? "");
  if (!paymentId || !Number.isInteger(amount) || amount < 0 || !["CASH", "UPI", "BANK", "OTHER"].includes(mode)) throw new Error("Check payment details.");
  const payment = await db.rentPayment.findUnique({ where: { id: paymentId } });
  if (!payment) throw new Error("Rent entry not found.");
  if(amount>payment.amountDue)throw new Error("The payment cannot be greater than the amount due.");
  await db.rentPayment.update({ where: { id: paymentId }, data: { amountPaid: amount, paidAt: amount >= payment.amountDue ? new Date() : null, paymentMode: mode } });
  await db.auditEvent.create({ data: { ownerId: owner.id, action: "RENT_RECORDED", entityType: "RentPayment", entityId: paymentId } });
  revalidatePath("/rent"); revalidatePath("/dashboard");
}

export async function createAdmissionLinkAction(_: { link?: string; error?: string }, formData: FormData) {
  await ownerOrRedirect();
  const propertyId = String(formData.get("propertyId") ?? "");
  const expiresInDays = Number(formData.get("expiresInDays") ?? 14);
  if (!propertyId || !Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 30) return { error: "Choose a PG and a link expiry between 1 and 30 days." };
  if (!await db.property.findUnique({ where: { id: propertyId } })) return { error: "PG property not found." };
  const token = randomBytes(32).toString("base64url");
  await db.admissionRequest.create({
    data: { propertyId, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + expiresInDays * 86400_000) },
  });
  const base = process.env.APP_BASE_URL ?? "http://localhost:3000";
  revalidatePath("/applications");
  return { link: base + "/apply/" + token };
}
export async function submitAdmissionAction(formData: FormData) {
  const token=String(formData.get("token")??"");
  const hash=createHash("sha256").update(token).digest("hex");
  const request=await db.admissionRequest.findUnique({where:{tokenHash:hash}});
  if(!request||request.expiresAt<new Date()||request.status!=="OPEN") redirect("/apply/expired");
  const parsed=z.object({
    fullName:z.string().trim().min(2).max(100),
    phone:z.string().trim().min(7).max(24),
    email:z.union([z.string().email().max(254),z.literal("")]),
    emergencyName:z.string().trim().min(2).max(100),
    emergencyPhone:z.string().trim().min(7).max(24),
    preferredMoveIn:z.coerce.date(),
  }).safeParse(Object.fromEntries(formData));
  if(!parsed.success) throw new Error("Please check the form and enter valid contact details.");
  const photo=formData.get("residentPhoto"), proof=formData.get("identityProof");
  if(formData.get("consent")!=="on") throw new Error("Confirm that your details and files may be shared with the KGN PG owner.");
  if(!(photo instanceof File)||!(proof instanceof File)||photo.size===0||proof.size===0) throw new Error("Add a resident photo and one identity proof document.");
  const photoBytes=Buffer.from(await photo.arrayBuffer()), proofBytes=Buffer.from(await proof.arrayBuffer());
  if(photoBytes.length>2*1024*1024||proofBytes.length>5*1024*1024) throw new Error("Photo must be under 2 MB and identity proof under 5 MB.");
  const photoMime=detectImageMime(photoBytes), proofMime=detectAllowedMime(proofBytes);
  if(!photoMime||!proofMime) throw new Error("Use a JPEG, PNG, HEIC photo and a JPEG, PNG, HEIC or PDF identity proof.");
  const encryptedPhoto=encryptDocument(photoBytes), encryptedProof=encryptDocument(proofBytes);
  await db.admissionRequest.update({where:{id:request.id},data:{
    status:"SUBMITTED",consentedAt:new Date(),fullName:parsed.data.fullName,phone:parsed.data.phone,email:parsed.data.email||null,
    emergencyName:parsed.data.emergencyName,emergencyPhone:parsed.data.emergencyPhone,preferredMoveIn:parsed.data.preferredMoveIn,
    photoEncryptedContent:encryptedPhoto.content,photoIv:encryptedPhoto.iv,photoAuthTag:encryptedPhoto.authTag,
    photoName:cleanFileName(photo.name),photoMimeType:photoMime,photoByteSize:photoBytes.length,
    documentEncryptedContent:encryptedProof.content,documentIv:encryptedProof.iv,documentAuthTag:encryptedProof.authTag,
    documentName:cleanFileName(proof.name),documentMimeType:proofMime,documentByteSize:proofBytes.length,
  }});
  redirect("/apply/received");
}

export async function approveAdmissionAction(formData:FormData) {
  const owner=await ownerOrRedirect();
  const requestId=String(formData.get("requestId")??"");
  const request=await db.admissionRequest.findUnique({where:{id:requestId}});
  if(!request||request.status!=="SUBMITTED"||!request.fullName||!request.phone||!request.propertyId) throw new Error("This admission form is not ready to approve.");
  const monthlyRent=Number(formData.get("monthlyRent")??0);
  const moveInAt=request.preferredMoveIn??new Date();
  const rentDueDay=moveInAt.getUTCDate();
  const bedId=String(formData.get("bedId")??"");
  if(!Number.isInteger(monthlyRent)||monthlyRent<0||monthlyRent>1000000) throw new Error("Enter a valid rent amount.");
  if(bedId){const bed=await db.bed.findUnique({where:{id:bedId},include:{room:true,resident:true}});if(!bed||bed.room.propertyId!==request.propertyId||bed.resident)throw new Error("Choose an available bed at the selected PG.");}
  const created=await db.$transaction(async tx=>{
    const resident=await tx.resident.create({data:{
      fullName:request.fullName!,phone:request.phone!,email:request.email,propertyId:request.propertyId!,bedId:bedId||null,
      moveInAt,rentDueDay,
      monthlyRent,securityDeposit:0,emergencyName:request.emergencyName,emergencyPhone:request.emergencyPhone,
    }});
    if(request.photoEncryptedContent&&request.photoIv&&request.photoAuthTag&&request.photoName&&request.photoMimeType&&request.photoByteSize) await tx.residentDocument.create({data:{
      residentId:resident.id,category:"RESIDENT_PHOTO",originalName:request.photoName,mimeType:request.photoMimeType,byteSize:request.photoByteSize,
      encryptedContent:request.photoEncryptedContent,iv:request.photoIv,authTag:request.photoAuthTag,
    }});
    if(request.documentEncryptedContent&&request.documentIv&&request.documentAuthTag&&request.documentName&&request.documentMimeType&&request.documentByteSize) await tx.residentDocument.create({data:{
      residentId:resident.id,category:"IDENTITY_PROOF",originalName:request.documentName,mimeType:request.documentMimeType,byteSize:request.documentByteSize,
      encryptedContent:request.documentEncryptedContent,iv:request.documentIv,authTag:request.documentAuthTag,
    }});
    await tx.admissionRequest.update({where:{id:request.id},data:{status:"APPROVED",reviewedAt:new Date(),residentId:resident.id,photoEncryptedContent:null,photoIv:null,photoAuthTag:null,documentEncryptedContent:null,documentIv:null,documentAuthTag:null}});
    await tx.auditEvent.create({data:{ownerId:owner.id,action:"ADMISSION_APPROVED",entityType:"AdmissionRequest",entityId:request.id}});
    return resident;
  });
  revalidatePath("/applications");revalidatePath("/residents");revalidatePath("/documents");
  redirect("/residents/"+created.id);
}

export async function rejectAdmissionAction(formData:FormData) {
  const owner=await ownerOrRedirect();
  const requestId=String(formData.get("requestId")??"");
  await db.admissionRequest.update({where:{id:requestId},data:{status:"REJECTED",reviewedAt:new Date(),photoEncryptedContent:null,photoIv:null,photoAuthTag:null,documentEncryptedContent:null,documentIv:null,documentAuthTag:null}});
  await db.auditEvent.create({data:{ownerId:owner.id,action:"ADMISSION_REJECTED",entityType:"AdmissionRequest",entityId:requestId}});
  revalidatePath("/applications");
}

export async function setResidentStatusAction(formData:FormData) {
  const owner=await ownerOrRedirect();
  const id=String(formData.get("residentId")??"");
  const status=String(formData.get("status")??"");
  if(!["ACTIVE","NOTICE_GIVEN","MOVED_OUT"].includes(status)) throw new Error("Choose a valid resident status.");
  await db.resident.update({where:{id},data:{status,moveOutAt:status==="MOVED_OUT"?new Date():null,bedId:status==="MOVED_OUT"?null:undefined}});
  await db.auditEvent.create({data:{ownerId:owner.id,action:"RESIDENT_STATUS_CHANGED",entityType:"Resident",entityId:id,metadata:status}});
  revalidatePath("/residents");revalidatePath("/rooms");revalidatePath("/dashboard");revalidatePath("/rent");
}

export async function assignBedAction(formData:FormData) {
  await ownerOrRedirect();
  const residentId=String(formData.get("residentId")??"");
  const bedId=String(formData.get("bedId")??"");
  const resident=await db.resident.findUnique({where:{id:residentId}});
  const bed=bedId?await db.bed.findUnique({where:{id:bedId},include:{room:true,resident:true}}):null;
  if(!resident||!bed||bed.room.propertyId!==resident.propertyId||bed.resident) throw new Error("Choose an available bed at this resident’s PG.");
  await db.resident.update({where:{id:residentId},data:{bedId}});
  revalidatePath("/residents/"+residentId);revalidatePath("/rooms");revalidatePath("/dashboard");
}

export async function updateResidentDetailsAction(_: {error?:string},formData:FormData):Promise<{error?:string}> {
  const owner=await ownerOrRedirect();
  const parsed=z.object({
    residentId:z.string().min(1),
    fullName:z.string().trim().min(2).max(100),
    phone:z.string().trim().min(7).max(24),
    email:z.union([z.string().email().max(254),z.literal("")]),
    propertyId:z.string().min(1),
    bedId:z.union([z.string().min(1),z.literal("")]),
    moveInAt:z.coerce.date(),
    monthlyRent:z.coerce.number().int().min(0).max(1_000_000),
    securityDeposit:z.coerce.number().int().min(0).max(1_000_000),
    emergencyName:z.string().trim().max(100).optional(),
    emergencyPhone:z.string().trim().max(24).optional(),
    notes:z.string().trim().max(1000).optional(),
  }).safeParse(Object.fromEntries(formData));
  if(!parsed.success)return {error:"Check the resident details and enter valid values."};
  const {residentId,...fields}=parsed.data;
  const resident=await db.resident.findUnique({where:{id:residentId},select:{id:true}});
  if(!resident)return {error:"Resident record not found."};
  const property=await db.property.findUnique({where:{id:fields.propertyId},select:{id:true}});
  if(!property)return {error:"Choose a valid PG property."};
  if(fields.bedId){
    const bed=await db.bed.findUnique({where:{id:fields.bedId},include:{room:true,resident:true}});
    if(!bed||bed.room.propertyId!==fields.propertyId||(bed.resident&&bed.resident.id!==residentId))return {error:"That bed is no longer available in the selected PG."};
  }
  await db.$transaction([
    db.resident.update({where:{id:residentId},data:{
      fullName:fields.fullName,phone:fields.phone,email:fields.email||null,propertyId:fields.propertyId,bedId:fields.bedId||null,
      moveInAt:fields.moveInAt,rentDueDay:fields.moveInAt.getUTCDate(),monthlyRent:fields.monthlyRent,
      securityDeposit:fields.securityDeposit,emergencyName:fields.emergencyName||null,
      emergencyPhone:fields.emergencyPhone||null,notes:fields.notes||null,
    }}),
    db.auditEvent.create({data:{ownerId:owner.id,action:"RESIDENT_DETAILS_UPDATED",entityType:"Resident",entityId:residentId}}),
  ]);
  revalidatePath("/residents");revalidatePath("/residents/"+residentId);revalidatePath("/documents");revalidatePath("/dashboard");revalidatePath("/rent");
  redirect("/residents/"+residentId+"?updated=1");
}






export async function deleteMovedOutResidentAction(formData:FormData) {
  const owner=await ownerOrRedirect();
  const residentId=String(formData.get("residentId")??"");
  if(!residentId)throw new Error("Choose a resident to delete.");
  const propertyId=await db.$transaction(async tx=>{
    const resident=await tx.resident.findUnique({where:{id:residentId},select:{id:true,fullName:true,status:true,propertyId:true,bedId:true}});
    if(!resident)throw new Error("Resident record not found.");
    if(resident.status!=="MOVED_OUT")throw new Error("Mark the resident as moved out before deleting their record.");
    if(resident.bedId)await tx.resident.update({where:{id:residentId},data:{bedId:null}});
    await tx.resident.delete({where:{id:residentId}});
    await tx.auditEvent.create({data:{ownerId:owner.id,action:"RESIDENT_DELETED",entityType:"Resident",entityId:resident.id,metadata:resident.fullName}});
    return resident.propertyId;
  });
  revalidatePath("/residents");revalidatePath("/rooms");revalidatePath("/properties");revalidatePath("/properties/"+propertyId);revalidatePath("/dashboard");revalidatePath("/documents");revalidatePath("/rent");
  redirect("/residents?deleted=1");
}
