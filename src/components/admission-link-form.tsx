"use client";

import { useActionState,useState } from "react";
import { Clipboard, Link2 } from "lucide-react";
import { createAdmissionLinkAction } from "@/app/actions";

export function AdmissionLinkForm({properties}:{properties:{id:string;name:string}[]}) {
 type FormState={link?:string;error?:string};
 const [state,action,pending]=useActionState<FormState,FormData>(createAdmissionLinkAction,{});
 const [copied,setCopied]=useState(false);
 async function copy() {if(!state.link)return;await navigator.clipboard.writeText(state.link);setCopied(true);setTimeout(()=>setCopied(false),1800);}
 return <form action={action} className="panel" style={{padding:18}}>
  <div className="panel-title">Create a shareable form</div><p className="page-description" style={{marginBottom:15}}>Applicants can add contact details, a photo, and ID proof. Files are encrypted before storage.</p>
  <div className="form-grid"><div className="form-field"><label>PG property</label><select name="propertyId" className="select-control" required defaultValue=""><option value="" disabled>Choose a PG</option>{properties.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></div><div className="form-field"><label>Link expires after</label><select name="expiresInDays" className="select-control" defaultValue="14"><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></div></div>
  {state.error&&<div role="alert" style={{color:"#c75252",marginTop:12}}>{state.error}</div>}
  {state.link&&<div className="form-field" style={{marginTop:14}}><label>Application link</label><div style={{display:"flex",gap:8}}><input readOnly className="input-control" value={state.link}/><button type="button" className="btn btn-secondary" onClick={copy}><Clipboard/>{copied?"Copied":"Copy"}</button></div></div>}
  <div className="form-footer"><button disabled={pending} className="btn btn-primary"><Link2/>{pending?"Creating…":"Create form link"}</button></div>
 </form>;
}

