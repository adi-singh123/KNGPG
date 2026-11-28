import Link from "next/link";
import { ArrowLeft, ShieldCheck, UserRoundPlus } from "lucide-react";
import { db } from "@/lib/db";
import { createResidentAction } from "@/app/actions";
import {ResidentFileFields} from "@/components/resident-file-fields";
export const dynamic="force-dynamic";
export default async function NewResidentPage() {
 const properties=await db.property.findMany({orderBy:{name:"asc"},include:{rooms:{orderBy:{roomNumber:"asc"},include:{beds:{include:{resident:{where:{status:"ACTIVE"},select:{id:true}}}}}}}});
 const beds=properties.flatMap(p=>p.rooms.flatMap(r=>r.beds.filter(b=>!b.resident).map(b=>({id:b.id,label:p.name+" · Room "+r.roomNumber+" · "+b.label,propertyId:p.id}))));
 return <main className="page-content"><div className="page-heading"><div><div className="eyebrow">RESIDENT INTAKE</div><h1 className="page-title">Add a resident</h1><p className="page-description">Create their KNG record, assign a bed, and set their personal rent date.</p></div><Link href="/residents" className="btn btn-secondary"><ArrowLeft/> Back</Link></div>
 {properties.length?<form action={createResidentAction} encType="multipart/form-data" className="panel" style={{maxWidth:880,padding:22}}><div className="panel-title" style={{marginBottom:18}}>Resident details</div>
  <div className="form-grid">
   <Field label="Full name"><input className="input-control" name="fullName" required maxLength={100} autoComplete="name" placeholder="Resident’s full name"/></Field>
   <Field label="Mobile number"><input className="input-control" name="phone" type="tel" required maxLength={24} autoComplete="tel" placeholder="+91"/></Field>
   <Field label="Email address (optional)"><input className="input-control" name="email" type="email" maxLength={254} autoComplete="email" placeholder="name@example.com"/></Field>
   <Field label="PG property"><select className="select-control" name="propertyId" required defaultValue=""><option value="" disabled>Select a PG</option>{properties.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></Field>
   <Field label="Room and bed (optional)"><select className="select-control" name="bedId" defaultValue=""><option value="">Assign later</option>{beds.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</select><span className="field-hint">Only currently vacant beds appear here.</span></Field>
   <Field label="Move-in date"><input className="input-control" name="moveInAt" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></Field>
   <Field label="Monthly rent (₹)"><input className="input-control" name="monthlyRent" type="number" min="0" max="1000000" required placeholder="e.g. 6500"/></Field>
   <Field label="Rent paid at move-in (₹)"><input className="input-control" name="moveInPayment" type="number" min="0" max="1000000" defaultValue="0"/><span className="field-hint">Enter what they pay on move-in. Leave 0 if unpaid. Next rent is due on the selected day.</span></Field>
   <Field label="Move-in payment method"><select className="select-control" name="moveInPaymentMode" defaultValue="UPI"><option value="UPI">UPI</option><option value="BANK">Bank</option><option value="CASH">Cash</option><option value="OTHER">Other</option></select><span className="field-hint">Used only when a move-in rent amount is entered.</span></Field>
   <Field label="Rent due day"><select className="select-control" name="rentDueDay" defaultValue={String(new Date().getDate())}>{Array.from({length:31},(_,i)=><option value={i+1} key={i}>{i+1}{i===0?"st":i===1?"nd":i===2?"rd":"th"} of each month</option>)}</select><span className="field-hint">This resident’s recurring rent date.</span></Field>
   <Field label="Security deposit (₹) (optional)"><input className="input-control" name="securityDeposit" type="number" min="0" max="2000000" defaultValue="0"/></Field>
   <Field label="Emergency contact name"><input className="input-control" name="emergencyName" maxLength={100} placeholder="Optional"/></Field>
   <Field label="Emergency contact phone"><input className="input-control" name="emergencyPhone" type="tel" maxLength={24} placeholder="Optional"/></Field>
   <ResidentFileFields/>
   <div className="form-field" style={{gridColumn:"1 / -1"}}><label>Private notes</label><textarea className="textarea-control" name="notes" maxLength={1000} placeholder="Optional notes visible only to the owner"/></div>
  </div>
  <div className="notice-box" style={{marginTop:18}}><ShieldCheck/>Resident photo and Aadhaar proof are encrypted before they are stored in Turso. Only the owner can view or download them.</div>
  <div className="form-footer"><Link href="/residents" className="btn btn-secondary">Cancel</Link><button className="btn btn-primary"><UserRoundPlus/> Save resident</button></div>
 </form>:<div className="panel empty-state"><h3>Set up a PG first</h3><p>Create the property and its rooms before adding residents.</p><Link href="/properties/new" className="btn btn-primary">Add PG property</Link></div>}
 </main>;
}
function Field({label,children}:{label:string;children:React.ReactNode}) {return <div className="form-field"><label>{label}</label>{children}</div>}
