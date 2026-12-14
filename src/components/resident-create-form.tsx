"use client";

import {useActionState,useState} from "react";
import type {ReactNode} from "react";
import Link from "next/link";
import {ArrowLeft,ShieldCheck,UserRoundPlus} from "lucide-react";
import {createResidentAction} from "@/app/actions";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import {ResidentFileFields} from "@/components/resident-file-fields";

type PropertyOption={id:string;name:string};
type BedOption={id:string;label:string;propertyId:string};
export function ResidentCreateForm({properties,beds}:{properties:PropertyOption[];beds:BedOption[]}) {
 const [state,formAction]=useActionState(createResidentAction,{});
 const [propertyId,setPropertyId]=useState("");
 const [bedId,setBedId]=useState("");
 return <form action={formAction} encType="multipart/form-data" className="panel" style={{maxWidth:880,padding:22}}>
  <div className="panel-title" style={{marginBottom:18}}>Resident details</div>
  {state.error&&<div className="form-error-box" role="alert">{state.error}</div>}
  <div className="form-grid">
   <Field label="Full name"><input className="input-control" name="fullName" required maxLength={100} autoComplete="name" placeholder="Resident’s full name"/></Field>
   <Field label="Mobile number"><input className="input-control" name="phone" type="tel" required maxLength={24} autoComplete="tel" placeholder="+91"/></Field>
   <Field label="Email address (optional)"><input className="input-control" name="email" type="email" maxLength={254} autoComplete="email" placeholder="name@example.com"/></Field>
   <Field label="PG property"><select className="select-control" name="propertyId" required value={propertyId} onChange={event=>{setPropertyId(event.target.value);setBedId("")}}><option value="" disabled>Select a PG</option>{properties.map(property=><option value={property.id} key={property.id}>{property.name}</option>)}</select></Field>
   <Field label="Room and bed (optional)"><select className="select-control" name="bedId" value={bedId} onChange={event=>setBedId(event.target.value)}><option value="">Assign later</option>{beds.filter(bed=>bed.propertyId===propertyId).map(bed=><option key={bed.id} value={bed.id}>{bed.label}</option>)}<option value="__new_room__">＋ Add a new room now</option></select><span className="field-hint">Choose a vacant bed, or add a room here without leaving this form.</span></Field>
   {bedId==="__new_room__"&&<div className="panel" style={{gridColumn:"1 / -1",padding:16,background:"#f8f9fc"}}><div className="panel-title" style={{marginBottom:12}}>New room for this resident</div><div className="form-grid"><Field label="Room number"><input className="input-control" name="newRoomNumber" required maxLength={20} placeholder="e.g. 101"/></Field><Field label="Floor (optional)"><input className="input-control" name="newRoomFloor" type="number" min="0" max="100" placeholder="Ground floor = 0"/></Field><Field label="Assign bed"><select className="select-control" name="newRoomBed" defaultValue="Bed 1"><option>Bed 1</option><option>Bed 2</option></select></Field></div><span className="field-hint">Two beds will be created. The selected bed will be assigned to this resident; the other stays vacant. Room rent uses the resident’s monthly rent.</span></div>}
   <Field label="Move-in date"><input className="input-control" name="moveInAt" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></Field>
   <Field label="Monthly rent (₹)"><input className="input-control" name="monthlyRent" type="number" min="0" max="1000000" required placeholder="e.g. 6500"/></Field>
   <Field label="Rent paid at move-in (₹)"><input className="input-control" name="moveInPayment" type="number" min="0" max="1000000" defaultValue="0"/><span className="field-hint">Enter what they pay on move-in. Leave 0 if unpaid. Next rent is due on the selected day.</span></Field>
   <Field label="Rent due day"><select className="select-control" name="rentDueDay" defaultValue={String(new Date().getDate())}>{Array.from({length:31},(_,index)=><option value={index+1} key={index}>{index+1}{index===0?"st":index===1?"nd":index===2?"rd":"th"} of each month</option>)}</select><span className="field-hint">This resident’s recurring rent date.</span></Field>
   <Field label="Security deposit (₹) (optional)"><input className="input-control" name="securityDeposit" type="number" min="0" max="2000000" defaultValue="0"/></Field>
   <Field label="Emergency contact name"><input className="input-control" name="emergencyName" maxLength={100} placeholder="Optional"/></Field>
   <Field label="Emergency contact phone"><input className="input-control" name="emergencyPhone" type="tel" maxLength={24} placeholder="Optional"/></Field>
   <ResidentFileFields/>
   <div className="form-field" style={{gridColumn:"1 / -1"}}><label>Private notes</label><textarea className="textarea-control" name="notes" maxLength={1000} placeholder="Optional notes visible only to the owner"/></div>
  </div>
  <div className="notice-box" style={{marginTop:18}}><ShieldCheck/>Resident photo and Aadhaar proof are encrypted before they are stored in Turso. Only the owner can view or download them.</div>
  <div className="form-footer"><Link href="/residents" className="btn btn-secondary">Cancel</Link><PendingSubmitButton pendingLabel="Saving resident securely…"><UserRoundPlus/> Save resident</PendingSubmitButton></div>
 </form>;
}
function Field({label,children}:{label:string;children:ReactNode}) {return <div className="form-field"><label>{label}</label>{children}</div>}
