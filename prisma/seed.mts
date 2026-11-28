import nextEnv from "@next/env";
const {loadEnvConfig}=nextEnv;
import {hash} from "bcryptjs";
loadEnvConfig(process.cwd());
const {db}=await import("../src/lib/db");

async function main(){
 const email=process.env.KNG_OWNER_EMAIL?.trim().toLowerCase();
 const password=process.env.KNG_OWNER_PASSWORD??"";
 const displayName=process.env.KNG_OWNER_NAME?.trim()||"PG Owner";
 if(!email||!email.includes("@"))throw new Error("Set KNG_OWNER_EMAIL in .env.local before first-run setup.");
 if(password.length<5)throw new Error("Set KNG_OWNER_PASSWORD to at least 5 characters in .env.local.");
 if(!process.env.TURSO_AUTH_TOKEN)throw new Error("Set TURSO_AUTH_TOKEN in .env.local before first-run setup.");
 if(!process.env.AUTH_SECRET||!process.env.DOCUMENTS_ENCRYPTION_KEY)throw new Error("Set the session and document encryption secrets in .env.local.");
 const existing=await db.owner.findUnique({where:{email}});
 if(!existing)await db.owner.create({data:{email,passwordHash:await hash(password,12),displayName}});
 await db.property.upsert({where:{code:"KNG-1"},create:{name:"KNG PG 1",code:"KNG-1"},update:{}});
 await db.property.upsert({where:{code:"KNG-2"},create:{name:"KNG PG 2",code:"KNG-2"},update:{}});
 console.log("KNG owner and two PG records are ready.");
}
main().catch(error=>{console.error(error instanceof Error?error.message:"KNG setup failed.");process.exitCode=1}).finally(async()=>{const {db}=await import("../src/lib/db");await db.$disconnect()});
