import { NextRequest,NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { cleanFileName,decryptDocument } from "@/lib/crypto";

export const runtime="nodejs";
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}) {
 const owner=await getOwnerSession();
 if(!owner) return NextResponse.json({error:"Sign in required."},{status:401});
 const {id}=await params;
 const document=await db.residentDocument.findUnique({where:{id},select:{originalName:true,mimeType:true,category:true,encryptedContent:true,iv:true,authTag:true}});
 if(!document) return NextResponse.json({error:"Document not found."},{status:404});
 try{
  const bytes=decryptDocument(document.encryptedContent,document.iv,document.authTag);
  const headers:Record<string,string>={
   "Content-Type":document.mimeType,
   "Content-Length":String(bytes.length),
   "Content-Disposition":(request.nextUrl.searchParams.get("download")==="1"?"attachment":document.category==="RESIDENT_PHOTO"?"inline":"attachment")+"; filename=\""+cleanFileName(document.originalName)+"\"",
   "Cache-Control":"private, no-store, max-age=0",
   "X-Content-Type-Options":"nosniff",
  };
  if(document.category!=="RESIDENT_PHOTO")headers["Content-Security-Policy"]="sandbox";
  return new NextResponse(new Uint8Array(bytes),{headers});
 }catch{return NextResponse.json({error:"The encrypted document could not be opened."},{status:500});}
}
