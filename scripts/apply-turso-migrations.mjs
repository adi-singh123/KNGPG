import nextEnv from "@next/env";
const {loadEnvConfig}=nextEnv;
import {readdir,readFile} from "node:fs/promises";
import path from "node:path";
loadEnvConfig(process.cwd());
const {createClient}=await import("@libsql/client");

const url=process.env.TURSO_DATABASE_URL;
const authToken=process.env.TURSO_AUTH_TOKEN;
if(!url||!authToken)throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env.local before applying migrations.");
const client=createClient({url,authToken});
const root=path.join(process.cwd(),"prisma","migrations");
await client.execute("CREATE TABLE IF NOT EXISTS _kng_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
const directories=(await readdir(root,{withFileTypes:true})).filter(x=>x.isDirectory()).map(x=>x.name).sort();
for(const name of directories){
 const found=await client.execute({sql:"SELECT name FROM _kng_migrations WHERE name = ?",args:[name]});
 if(found.rows.length)continue;
 const sql=await readFile(path.join(root,name,"migration.sql"),"utf8");
 await client.executeMultiple(sql);
 await client.execute({sql:"INSERT INTO _kng_migrations (name, applied_at) VALUES (?, ?)",args:[name,new Date().toISOString()]});
 console.log("Applied migration "+name);
}
await client.close();
console.log("Turso schema is current.");
