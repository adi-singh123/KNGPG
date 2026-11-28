import Link from "next/link";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import { ArrowLeft, Building2 } from "lucide-react";
import { createPropertyAction } from "@/app/actions";
export default function NewPropertyPage() {
 return <main className="page-content">
  <div className="page-heading"><div><div className="eyebrow">PROPERTY MANAGEMENT</div><h1 className="page-title">Add a PG property</h1><p className="page-description">Give this location a name you’ll recognize in the KGN workspace.</p></div><Link href="/properties" className="btn btn-secondary"><ArrowLeft/> Back</Link></div>
  <form action={createPropertyAction} className="panel" style={{maxWidth:720,padding:22}}>
   <div className="panel-title" style={{marginBottom:18}}>Property details</div>
   <div className="form-grid">
    <Field label="PG name"><input className="input-control" name="name" required maxLength={80} placeholder="KGN PG 1"/></Field>
    <Field label="Short code"><input className="input-control" name="code" required maxLength={24} pattern="[A-Za-z0-9-]+" placeholder="KGN-1"/><span className="field-hint">Used as a short reference in reports.</span></Field>
    <Field label="Address"><input className="input-control" name="address" maxLength={240} placeholder="Street, area, city"/></Field>
    <Field label="Contact phone"><input className="input-control" name="contactPhone" type="tel" maxLength={24} placeholder="+91"/></Field>
   </div><div className="notice-box" style={{marginTop:18}}><Building2/>Add your rooms after creating the property. Each room starts with two beds, and you can set the monthly rent per resident.</div>
   <div className="form-footer"><Link href="/properties" className="btn btn-secondary">Cancel</Link><PendingSubmitButton pendingLabel="Saving property…">Save property</PendingSubmitButton></div>
  </form>
 </main>;
}
function Field({label,children}:{label:string;children:React.ReactNode}) {return <div className="form-field"><label>{label}</label>{children}</div>}
