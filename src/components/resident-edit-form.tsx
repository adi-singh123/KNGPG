"use client";

import {useState,useActionState} from "react";
import {Check,Pencil} from "lucide-react";
import {updateResidentDetailsAction} from "@/app/actions";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import {inr} from "@/lib/format";

type ResidentEditValues={id:string;fullName:string;phone:string;email:string|null;propertyId:string;propertyName:string;bedId:string|null;bedLabel:string|null;moveInAt:Date;monthlyRent:number;securityDeposit:number;emergencyName:string|null;emergencyPhone:string|null;notes:string|null};
type PropertyOption={id:string;name:string};
type BedOption={id:string;propertyId:string;roomNumber:string;label:string};

export function ResidentEditForm({resident,properties,beds,status}:{resident:ResidentEditValues;properties:PropertyOption[];beds:BedOption[];status:string}) {
 const [editing,setEditing]=useState(false);
 const [state,action]=useActionState(updateResidentDetailsAction,{});
 const [propertyId,setPropertyId]=useState(resident.propertyId);
 const [bedId,setBedId]=useState(resident.bedId??"");
 const availableBeds=beds.filter(bed=>bed.propertyId===propertyId);
 return <section className="panel">
  <div className="panel-header"><div><div className="panel-title">Resident details</div><div className="panel-subtitle">Personal and emergency contact information</div></div><div style={{display:"flex",alignItems:"center",gap:8}}><span className={"status-pill "+(status==="ACTIVE"?"status-good":status==="NOTICE_GIVEN"?"status-warning":"status-neutral")}>{status==="ACTIVE"?"Active":status==="NOTICE_GIVEN"?"Notice given":"Moved out"}</span>{!editing&&<button type="button" className="btn btn-secondary btn-small" style={{padding:"8px"}} onClick={()=>{setPropertyId(resident.propertyId);setBedId(resident.bedId??"");setEditing(true)}} aria-label="Edit resident details" title="Edit resident details"><Pencil/></button>}{editing&&<button type="button" className="btn btn-secondary btn-small" onClick={()=>{setPropertyId(resident.propertyId);setBedId(resident.bedId??"");setEditing(false)}}>Cancel</button>}</div></div>
  {editing?<form action={action} className="panel-body content-stack" key="resident-edit"><input type="hidden" name="residentId" value={resident.id}/>
   <div className="form-grid">
    <Field label="Full name"><input className="input-control" name="fullName" required minLength={2} maxLength={100} defaultValue={resident.fullName}/></Field>
    <Field label="Mobile"><input className="input-control" name="phone" type="tel" required minLength={7} maxLength={24} defaultValue={resident.phone}/></Field>
    <Field label="Email"><input className="input-control" name="email" type="email" maxLength={254} defaultValue={resident.email??""}/></Field>
    <Field label="PG property"><select className="select-control" name="propertyId" required value={propertyId} onChange={event=>{setPropertyId(event.target.value);setBedId("")}}>{properties.map(property=><option key={property.id} value={property.id}>{property.name}</option>)}</select></Field>
    <Field label="Room and bed"><select className="select-control" name="bedId" value={bedId} onChange={event=>setBedId(event.target.value)}><option value="">Not assigned</option>{availableBeds.map(bed=><option key={bed.id} value={bed.id}>Room {bed.roomNumber} · {bed.label}</option>)}</select></Field>
    <Field label="Move-in date"><input className="input-control" name="moveInAt" type="date" required defaultValue={resident.moveInAt.toISOString().slice(0,10)}/></Field>
    <Field label="Monthly rent (₹)"><input className="input-control" name="monthlyRent" type="number" min={0} max={1000000} step={1} required defaultValue={resident.monthlyRent}/></Field>
    <Field label="Security deposit (₹)"><input className="input-control" name="securityDeposit" type="number" min={0} max={1000000} step={1} required defaultValue={resident.securityDeposit}/></Field>
    <Field label="Emergency contact name"><input className="input-control" name="emergencyName" maxLength={100} defaultValue={resident.emergencyName??""}/></Field>
    <Field label="Emergency phone"><input className="input-control" name="emergencyPhone" type="tel" maxLength={24} defaultValue={resident.emergencyPhone??""}/></Field>
    <div className="form-field" style={{gridColumn:"1 / -1"}}><label>Private notes</label><textarea className="textarea-control" name="notes" maxLength={1000} defaultValue={resident.notes??""}/></div>
   </div>
   {state.error&&<div className="login-error" role="alert">{state.error}</div>}
   <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}><PendingSubmitButton pendingLabel="Saving…"><Check/> Save changes</PendingSubmitButton></div>
  </form>:<div className="panel-body"><div className="detail-list"><Detail label="Name" value={resident.fullName}/><Detail label="Mobile" value={resident.phone}/><Detail label="Email" value={resident.email??"Not provided"}/><Detail label="PG property" value={resident.propertyName}/><Detail label="Room and bed" value={resident.bedId&&resident.bedLabel?resident.bedLabel:"Not assigned"}/><Detail label="Monthly rent" value={inr(resident.monthlyRent)}/><Detail label="Monthly rent day" value={"Day "+resident.moveInAt.getUTCDate()+" each month"}/><Detail label="Security deposit" value={inr(resident.securityDeposit)}/><Detail label="Emergency contact" value={resident.emergencyName??"Not provided"}/><Detail label="Emergency phone" value={resident.emergencyPhone??"Not provided"}/><Detail label="Private notes" value={resident.notes??"Not provided"}/></div></div>}
 </section>;
}
function Field({label,children}:{label:string;children:React.ReactNode}){return <div className="form-field"><label>{label}</label>{children}</div>}
function Detail({label,value}:{label:string;value:string}){return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>}
