import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey() {
  const encoded = process.env.DOCUMENTS_ENCRYPTION_KEY;
  if (!encoded) throw new Error("Set DOCUMENTS_ENCRYPTION_KEY before storing resident documents.");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("DOCUMENTS_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  return key;
}
export function encryptDocument(data: Uint8Array) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
  return { content: ciphertext.toString("base64"), iv: iv.toString("base64"), authTag: cipher.getAuthTag().toString("base64") };
}
export function decryptDocument(content: string, iv: string, authTag: string) {
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(authTag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(content, "base64")), decipher.final()]);
}
export function detectImageMime(data: Uint8Array): string | null {
  if(data.length>=3&&data[0]===0xff&&data[1]===0xd8&&data[2]===0xff) return "image/jpeg";
  if(data.length>=8&&Buffer.from(data.slice(0,8)).toString("hex")==="89504e470d0a1a0a") return "image/png";
  if(data.length>=12&&Buffer.from(data.slice(4,8)).toString()==="ftyp") return "image/heic";
  return null;
}
export function detectAllowedMime(data: Uint8Array): string | null {
  if(data.length>=4&&Buffer.from(data.slice(0,4)).toString()==="%PDF") return "application/pdf";
  return detectImageMime(data);
}
export function cleanFileName(name: string) {
  const safe=name.replace(/[\\x00-\\x1f\\x7f/\\\\]/g,"_").trim().slice(0,120);
  return safe||"document";
}
