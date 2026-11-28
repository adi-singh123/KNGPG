"use client";
import {useEffect,useState} from "react";

export function ResidentFileFields(){
 const [portrait,setPortrait]=useState<File|null>(null);
 const [proof,setProof]=useState<File|null>(null);
 return <>
  <FileField id="resident-photo" name="residentPhoto" label="Resident photo" accept="image/jpeg,image/png,image/heic,.jpg,.jpeg,.png,.heic" file={portrait} onChange={setPortrait} hint="Camera opens directly · up to 2 MB"/>
  <FileField id="resident-proof" name="identityProof" label="Aadhaar photo or scan" accept="image/jpeg,image/png,image/heic,.jpg,.jpeg,.png,.heic" file={proof} onChange={setProof} hint="Camera opens directly · up to 5 MB"/>
 </>;
}
function FileField({id,name,label,accept,file,onChange,hint}:{id:string;name:string;label:string;accept:string;file:File|null;onChange:(file:File|null)=>void;hint:string}){
 const [preview,setPreview]=useState("");
 useEffect(()=>{if(!file||!file.type.startsWith("image/")){setPreview("");return}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url)},[file]);
 return <div className="form-field resident-file-field" style={{gridColumn:"1 / -1"}}><label htmlFor={id}>{label}</label><input id={id} className="input-control" name={name} type="file" required accept={accept} capture="environment" onChange={event=>onChange(event.currentTarget.files?.[0]??null)}/><span className="field-hint">Choose a file or use your phone’s camera · {hint}</span>{file&&<div className="resident-file-preview">{preview?<img src={preview} alt={label+" preview"}/>:<span className="resident-file-preview-icon">PDF</span>}<span><strong>{file.name}</strong><small>{(file.size/1024).toFixed(0)} KB · selected</small></span></div>}</div>;
}
