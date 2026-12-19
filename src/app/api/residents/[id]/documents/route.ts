import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { cleanFileName, detectAllowedMime, detectImageMime, encryptDocument } from "@/lib/crypto";

export const runtime="nodejs";
const MAX_COUNT=6;
function requestOriginMatches(request:NextRequest,origin:string|null) {
 if(!origin)return true;
 let browserOrigin:string;
 try {browserOrigin=new URL(origin).origin;} catch {return false;}
 if(browserOrigin==="null")return false;
 const first=(value:string|null)=>value?.split(",")[0]?.trim()||null;
 const candidates=[request.nextUrl.origin];
 const host=first(request.headers.get("x-forwarded-host"))??first(request.headers.get("host"));
 const protocol=first(request.headers.get("x-forwarded-proto"))??request.nextUrl.protocol.replace(":","");
 if(host)candidates.push(protocol+"://"+host);
 if(process.env.APP_BASE_URL)candidates.push(process.env.APP_BASE_URL);
 if(process.env.VERCEL_URL)candidates.push("https://"+process.env.VERCEL_URL);
 return candidates.some(candidate=>{
  try {const expected=new URL(candidate);return (expected.protocol==="http:"||expected.protocol==="https:")&&expected.origin===browserOrigin;}
  catch {return false;}
 });
}
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
 const owner=await getOwnerSession();
 if(!owner) return NextResponse.json({error:"Sign in required."},{status:401});
 const origin=request.headers.get("origin");
 if(!requestOriginMatches(request,origin)) return NextResponse.json({error:"Invalid request origin."},{status:403});
 const {id}=await params;
 const resident=await db.resident.findUnique({where:{id},select:{id:true}});
 if(!resident) return NextResponse.json({error:"Resident not found."},{status:404});
 const form=await request.formData(),file=form.get("file"),category=String(form.get("category")??"");
 if(!(file instanceof File)||file.size===0) return NextResponse.json({error:"Choose a file."},{status:400});
 if(file.size>(category==="RESIDENT_PHOTO"?2:5)*1024*1024) return NextResponse.json({error:"Photo limit is 2 MB; identity proof limit is 5 MB."},{status:413});
 if(!["RESIDENT_PHOTO","IDENTITY_PROOF","OTHER"].includes(category)) return NextResponse.json({error:"Choose a supported document type."},{status:400});
 const bytes=Buffer.from(await file.arrayBuffer());
 const mime=category==="RESIDENT_PHOTO"?detectImageMime(bytes):detectAllowedMime(bytes);
 if(!mime) return NextResponse.json({error:"File content must be JPEG, PNG, HEIC, or PDF."},{status:415});
 const encrypted=encryptDocument(bytes);
 const data={
  residentId:id,category,originalName:cleanFileName(file.name),mimeType:mime,byteSize:bytes.length,
  encryptedContent:encrypted.content,iv:encrypted.iv,authTag:encrypted.authTag,
 };
 const existing=category==="OTHER"?null:await db.residentDocument.findFirst({where:{residentId:id,category},orderBy:{createdAt:"desc"}});
 if(existing){
  const document=await db.$transaction(async tx=>{
   const updated=await tx.residentDocument.update({where:{id:existing.id},data:{...data,createdAt:new Date()}});
   await tx.auditEvent.create({data:{ownerId:owner.id,action:"RESIDENT_DOCUMENT_REPLACED",entityType:"ResidentDocument",entityId:updated.id,metadata:category}});
   return updated;
  });
  return NextResponse.json({id:document.id,name:document.originalName,category:document.category,replaced:true},{status:200,headers:{"Cache-Control":"no-store"}});
 }
 const count=await db.residentDocument.count({where:{residentId:id}});
 if(count>=MAX_COUNT) return NextResponse.json({error:"This resident has reached the six-document limit."},{status:409});
 const document=await db.residentDocument.create({data});
 await db.auditEvent.create({data:{ownerId:owner.id,action:"RESIDENT_DOCUMENT_UPLOADED",entityType:"ResidentDocument",entityId:document.id,metadata:category}});
 return NextResponse.json({id:document.id,name:document.originalName,category:document.category,replaced:false},{status:201,headers:{"Cache-Control":"no-store"}});
}
