import { NextRequest, NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { cleanFileName, detectAllowedMime, detectImageMime, encryptDocument } from "@/lib/crypto";

export const runtime="nodejs";
const MAX_COUNT=6;
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
 const owner=await getOwnerSession();
 if(!owner) return NextResponse.json({error:"Sign in required."},{status:401});
 const origin=request.headers.get("origin");
 if(origin&&origin!==request.nextUrl.origin) return NextResponse.json({error:"Invalid request origin."},{status:403});
 const {id}=await params;
 const resident=await db.resident.findUnique({where:{id},select:{id:true}});
 if(!resident) return NextResponse.json({error:"Resident not found."},{status:404});
 const form=await request.formData(),file=form.get("file"),category=String(form.get("category")??"");
 if(!(file instanceof File)||file.size===0) return NextResponse.json({error:"Choose a file."},{status:400});
 if(file.size>(category==="RESIDENT_PHOTO"?2:5)*1024*1024) return NextResponse.json({error:"Photo limit is 2 MB; identity proof limit is 5 MB."},{status:413});
 if(!["RESIDENT_PHOTO","IDENTITY_PROOF","OTHER"].includes(category)) return NextResponse.json({error:"Choose a supported document type."},{status:400});
 const count=await db.residentDocument.count({where:{residentId:id}});
 if(count>=MAX_COUNT) return NextResponse.json({error:"This resident has reached the six-document limit."},{status:409});
 const bytes=Buffer.from(await file.arrayBuffer());
 const mime=category==="RESIDENT_PHOTO"?detectImageMime(bytes):detectAllowedMime(bytes);
 if(!mime) return NextResponse.json({error:"File content must be JPEG, PNG, HEIC, or PDF."},{status:415});
 const encrypted=encryptDocument(bytes);
 const document=await db.residentDocument.create({data:{
  residentId:id,category,originalName:cleanFileName(file.name),mimeType:mime,byteSize:bytes.length,
  encryptedContent:encrypted.content,iv:encrypted.iv,authTag:encrypted.authTag,
 }});
 await db.auditEvent.create({data:{ownerId:owner.id,action:"RESIDENT_DOCUMENT_UPLOADED",entityType:"ResidentDocument",entityId:document.id,metadata:category}});
 return NextResponse.json({id:document.id,name:document.originalName,category:document.category},{status:201,headers:{"Cache-Control":"no-store"}});
}
