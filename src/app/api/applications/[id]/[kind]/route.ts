import {NextRequest,NextResponse} from "next/server";
import {db} from "@/lib/db";
import {getOwnerSession} from "@/lib/auth";
import {cleanFileName,decryptDocument} from "@/lib/crypto";
export const runtime="nodejs";
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string;kind:string}>}) {
 const owner=await getOwnerSession();if(!owner)return NextResponse.json({error:"Sign in required."},{status:401});
 const {id,kind}=await params;if(kind!=="photo"&&kind!=="proof")return NextResponse.json({error:"Not found."},{status:404});
 const app=await db.admissionRequest.findUnique({where:{id}});
 if(!app)return NextResponse.json({error:"Application not found."},{status:404});
 const content=kind==="photo"?app.photoEncryptedContent:app.documentEncryptedContent;
 const iv=kind==="photo"?app.photoIv:app.documentIv;
 const tag=kind==="photo"?app.photoAuthTag:app.documentAuthTag;
 const name=kind==="photo"?app.photoName:app.documentName;
 const mime=kind==="photo"?app.photoMimeType:app.documentMimeType;
 if(!content||!iv||!tag||!name||!mime)return NextResponse.json({error:"File not found."},{status:404});
 const bytes=decryptDocument(content,iv,tag);
 return new NextResponse(new Uint8Array(bytes),{headers:{"Content-Type":mime,"Content-Length":String(bytes.length),"Content-Disposition":"attachment; filename=\""+cleanFileName(name)+"\"","Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox"}});
}
