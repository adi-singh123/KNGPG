"use client";
import {useEffect,useState,type ChangeEvent} from "react";

const PHOTO_BUDGET=900*1024;
const PROOF_BUDGET=2_400*1024;
const TOTAL_BUDGET=3_500*1024;

export function ResidentFileFields(){
 const [portrait,setPortrait]=useState<File|null>(null);
 const [proof,setProof]=useState<File|null>(null);
 return <>
  <FileField id="resident-photo" name="residentPhoto" label="Resident photo" accept="image/jpeg,image/png,image/heic,.jpg,.jpeg,.png,.heic" file={portrait} onChange={setPortrait} maxBytes={PHOTO_BUDGET} maxEdge={1600} hint="Camera opens directly · optimized to fit upload limits"/>
  <FileField id="resident-proof" name="identityProof" label="Aadhaar photo, scan, or PDF" accept="image/jpeg,image/png,image/heic,application/pdf,.jpg,.jpeg,.png,.heic,.pdf" file={proof} onChange={setProof} maxBytes={PROOF_BUDGET} maxEdge={2200} hint="Camera or file · images optimized · PDF max 2.4 MB"/>
 </>;
}
function FileField({id,name,label,accept,file,onChange,maxBytes,maxEdge,hint}:{id:string;name:string;label:string;accept:string;file:File|null;onChange:(file:File|null)=>void;maxBytes:number;maxEdge:number;hint:string}){
 const [preview,setPreview]=useState("");
 const [processing,setProcessing]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{if(!file||!file.type.startsWith("image/")){setPreview("");return}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url)},[file]);
 async function selectFile(event:ChangeEvent<HTMLInputElement>){
  const input=event.currentTarget;
  const selected=input.files?.[0]??null;
  if(!selected){onChange(null);setError("");return;}
  setError("");
  const heic=isHeicFile(selected);
  if(heic||(selected.type.startsWith("image/")&&selected.size>maxBytes)){
   setProcessing(true);
   input.setCustomValidity("Wait while this photo is prepared for upload.");
   try{
    const jpeg=heic?await convertHeicToJpeg(selected):selected;
    const optimized=await optimizeImage(jpeg,maxBytes,maxEdge);
    if(optimized.size>maxBytes){input.value="";onChange(null);setError("This image is still too large after optimization. Try taking a closer photo or choose a smaller file.");return;}
    const transfer=new DataTransfer();transfer.items.add(optimized);input.files=transfer.files;onChange(optimized);
   }catch{
    input.value="";onChange(null);setError(heic?"This HEIC photo could not be opened. In your camera settings, choose ‘Most compatible’, then take the photo again.":"This image could not be optimized. Choose a JPEG or PNG photo and try again.");
   }finally{input.setCustomValidity("");setProcessing(false);}
   return;
  }
  if(selected.size>maxBytes){input.value="";onChange(null);setError(label.includes("Aadhaar")?"The PDF must be 2.4 MB or smaller.":"The selected file is too large.");return;}
  onChange(selected);
 }
 return <div className="form-field resident-file-field" style={{gridColumn:"1 / -1"}}><label htmlFor={id}>{label}</label><input id={id} className="input-control" name={name} type="file" required accept={accept} capture="environment" onChange={selectFile}/><span className="field-hint">{processing?"Optimizing photo for a reliable upload…":hint}</span>{error&&<span className="field-error" role="alert">{error}</span>}{file&&<div className="resident-file-preview">{preview?<img src={preview} alt={label+" preview"}/>:<span className="resident-file-preview-icon">PDF</span>}<span><strong>{file.name}</strong><small>{(file.size/1024).toFixed(0)} KB · {file.size<=maxBytes?"ready to upload":"too large"}</small></span></div>}</div>;
}
function isHeicFile(file:File){return /\.(heic|heif)$/i.test(file.name)||/image\/(heic|heif)/i.test(file.type);}
async function convertHeicToJpeg(file:File):Promise<File>{
 const {heicTo}=await import("heic-to");
 const blob=await heicTo({blob:file,type:"image/jpeg",quality:0.9});
 const base=file.name.replace(/\.[^.]+$/,"" )||"resident-photo";
 return new File([blob],base+".jpg",{type:"image/jpeg",lastModified:Date.now()});
}
async function optimizeImage(file:File,maxBytes:number,maxEdge:number):Promise<File>{
 if(file.size<=maxBytes&&file.type!=="image/heic"&&file.type!=="image/heif")return file;
 const bitmap=await createImageBitmap(file);
 let scale=Math.min(1,maxEdge/Math.max(bitmap.width,bitmap.height));
 try{
  for(let resize=0;resize<7;resize++){
   const canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   const context=canvas.getContext("2d");if(!context)throw new Error("Canvas is unavailable.");
   context.drawImage(bitmap,0,0,canvas.width,canvas.height);
   for(const quality of [0.86,0.78,0.7,0.62]){
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
    if(blob&&blob.size<=maxBytes){const base=file.name.replace(/\.[^.]+$/,"" )||"resident-photo";return new File([blob],base+".jpg",{type:"image/jpeg",lastModified:Date.now()});}
   }
   scale*=0.82;
  }
  return new File([await new Promise<Blob>((resolve,reject)=>{const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext("2d");if(!ctx)return reject(new Error("Canvas is unavailable."));ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Image encoding failed.")),"image/jpeg",0.58);})],file.name.replace(/\.[^.]+$/,"" )+".jpg",{type:"image/jpeg",lastModified:Date.now()});
 }finally{bitmap.close();}
}
