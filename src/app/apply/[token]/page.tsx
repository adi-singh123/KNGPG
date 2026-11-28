import {createHash} from "node:crypto";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import {ShieldCheck,UserRoundPlus} from "lucide-react";
import {db} from "@/lib/db";
import {submitAdmissionAction} from "@/app/actions";

export const dynamic="force-dynamic";

export default async function ApplyPage({params}:{params:Promise<{token:string}>}) {
 const {token}=await params;
 const tokenHash=createHash("sha256").update(token).digest("hex");
 const form=await db.admissionRequest.findUnique({where:{tokenHash},include:{property:true}});
 if(!form||form.status!=="OPEN"||form.expiresAt<new Date()) return <ApplyInfo title="This form link has expired" text="Ask the KGN PG owner for a new application link."/>;
 return <main className="public-page"><section className="public-card">
  <div className="login-brand"><span className="kng-mark">K</span><div><strong>KGN</strong><span>RESIDENT INTAKE</span></div></div>
  <div className="login-heading"><div className="eyebrow">{form.property?.name??"KGN PG"}</div><h1>Resident application</h1><p>Fill in your details. KGN will save your application privately for the PG owner to review.</p></div>
  <form action={submitAdmissionAction} className="public-form"><input type="hidden" name="token" value={token}/>
   <div className="form-grid">
    <Field label="Full name"><input className="input-control" name="fullName" required maxLength={100} autoComplete="name"/></Field>
    <Field label="Mobile number"><input className="input-control" name="phone" type="tel" required maxLength={24} autoComplete="tel"/></Field>
    <Field label="Email (optional)"><input className="input-control" name="email" type="email" maxLength={254} autoComplete="email"/></Field>
    <Field label="Preferred move-in date"><input className="input-control" name="preferredMoveIn" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></Field>
    <Field label="Emergency contact name"><input className="input-control" name="emergencyName" required maxLength={100}/></Field>
    <Field label="Emergency contact phone"><input className="input-control" name="emergencyPhone" type="tel" required maxLength={24}/></Field>
    <Field label="Resident photo"><input className="input-control" name="residentPhoto" type="file" accept=".jpg,.jpeg,.png,.heic" required/><span className="field-hint">JPEG, PNG, or HEIC · max 2 MB</span></Field>
    <Field label="Identity proof"><input className="input-control" name="identityProof" type="file" accept=".jpg,.jpeg,.png,.heic,.pdf" required/><span className="field-hint">JPEG, PNG, HEIC, or PDF · max 5 MB</span></Field>
   </div>
   <div className="notice-box"><ShieldCheck/>Your photo and proof are encrypted before they are stored. The KGN PG owner can review the submitted details and files.</div>
   <label className="consent-check"><input type="checkbox" name="consent" required/><span>I agree to share these details and files with the KGN PG owner for admission review.</span></label>
   <PendingSubmitButton pendingLabel="Submitting securely…" className="btn btn-primary full-mobile" style={{width:"100%"}}><UserRoundPlus/> Submit application</PendingSubmitButton>
  </form>
 </section></main>;
}
function Field({label,children}:{label:string;children:React.ReactNode}) {return <div className="form-field"><label>{label}</label>{children}</div>}
function ApplyInfo({title,text}:{title:string;text:string}) {return <main className="public-page"><section className="public-card"><div className="login-brand"><span className="kng-mark">K</span><strong className="kng-brand-name">KGN</strong></div><div className="login-heading"><h1>{title}</h1><p>{text}</p></div></section></main>}
