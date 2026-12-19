"use client";

import {useState} from "react";
import {FileKey2, Upload} from "lucide-react";

export function DocumentUpload({residentId,existingCategories}:{residentId:string;existingCategories:string[]}) {
 const [error,setError]=useState(""); const [saving,setSaving]=useState(false); const [category,setCategory]=useState("IDENTITY_PROOF");
 async function submit(formData:FormData) {
  setError("");setSaving(true);
  try {
   const response=await fetch("/api/residents/"+residentId+"/documents",{method:"POST",body:formData,credentials:"same-origin"});
   const body=await response.json();
   if(!response.ok) {setError(body.error??"Could not save this file.");return;}
   window.location.reload();
  }catch{setError("Could not reach KGN. Check your connection and try again.");}
  finally{setSaving(false);}
 }
 return <form action={submit} className="upload-form">
  <div className="form-grid">
   <div className="form-field"><label>Document type</label><select className="select-control" name="category" value={category} onChange={e=>setCategory(e.target.value)}><option value="IDENTITY_PROOF">Identity proof{existingCategories.includes("IDENTITY_PROOF")?" · replace saved":""}</option><option value="RESIDENT_PHOTO">Resident photo{existingCategories.includes("RESIDENT_PHOTO")?" · replace saved":""}</option><option value="OTHER">Other document · add new</option></select></div>
   <div className="form-field"><label>{existingCategories.includes(category)&&category!=="OTHER"?"Choose replacement file":"Choose file"}</label><input className="input-control" name="file" type="file" required accept={category==="IDENTITY_PROOF"||category==="OTHER"?".jpg,.jpeg,.png,.heic,.pdf":".jpg,.jpeg,.png,.heic"}/><span className="field-hint">{existingCategories.includes(category)&&category!=="OTHER"?"This replaces the saved "+(category==="RESIDENT_PHOTO"?"resident photo":"identity proof")+" · ":"Encrypted before saving in Turso · "}{category==="RESIDENT_PHOTO"?"2 MB photo limit":"5 MB limit"}</span></div>
  </div>
  {error&&<div className="login-error" role="alert">{error}</div>}
  <div className="form-footer"><button className="btn btn-primary" disabled={saving}><Upload/>{saving?"Saving securely…":existingCategories.includes(category)&&category!=="OTHER"?"Replace saved file":"Save encrypted document"}</button></div>
 </form>;
}
export function DocumentRow({id,name,category,size}:{id:string;name:string;category:string;size:number}) {
 return <a className="quick-action" href={"/api/documents/"+id+"?download=1"}><span className="quick-icon"><FileKey2/></span><span className="quick-copy"><strong>{category==="RESIDENT_PHOTO"?"Resident photo":category==="IDENTITY_PROOF"?"Identity proof":"Other document"}</strong><span>{name} · {(size/1024).toFixed(0)} KB · stored encrypted</span></span><span className="text-link" style={{marginLeft:"auto"}}>Download</span></a>
}
