import Link from "next/link";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import {notFound} from "next/navigation";
import {ArrowLeft,CalendarDays,FileKey2,Phone,UserRound} from "lucide-react";
import {db} from "@/lib/db";
import {assignBedAction,setResidentStatusAction} from "@/app/actions";
import {dateInIndia,inr,initials} from "@/lib/format";
import {DocumentRow,DocumentUpload} from "@/components/document-upload";
export const dynamic="force-dynamic";
export default async function ResidentDetailPage({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const resident=await db.resident.findUnique({where:{id},include:{property:true,bed:{include:{room:true}},documents:{orderBy:{createdAt:"desc"}}}});
 if(!resident)notFound();
 const availableBeds=await db.bed.findMany({where:{room:{propertyId:resident.propertyId},resident:null},include:{room:true},orderBy:{room:{roomNumber:"asc"}}});
 return <main className="page-content"><div className="page-heading"><div><div className="eyebrow">RESIDENT RECORD · {resident.property.code}</div><h1 className="page-title">{resident.fullName}</h1><p className="page-description">{resident.property.name} · Resident since {dateInIndia(resident.moveInAt)}</p></div><Link href="/residents" className="btn btn-secondary"><ArrowLeft/> All residents</Link></div>
  <div className="resident-detail-grid"><div className="content-stack">
   <section className="panel"><div className="panel-header"><div><div className="panel-title">Resident details</div><div className="panel-subtitle">Personal and emergency contact information</div></div><span className={"status-pill "+(resident.status==="ACTIVE"?"status-good":resident.status==="NOTICE_GIVEN"?"status-warning":"status-neutral")}>{resident.status==="ACTIVE"?"Active":resident.status==="NOTICE_GIVEN"?"Notice given":"Moved out"}</span></div>
    <div className="panel-body"><div className="detail-list"><Detail label="Mobile" value={resident.phone}/><Detail label="Email" value={resident.email??"Not provided"}/><Detail label="PG property" value={resident.property.name}/><Detail label="Room and bed" value={resident.bed?"Room "+resident.bed.room.roomNumber+" · "+resident.bed.label:"Not assigned"}/><Detail label="Monthly rent" value={inr(resident.monthlyRent)}/><Detail label="Rent due day" value={String(resident.rentDueDay)+" of each month"}/><Detail label="Security deposit" value={inr(resident.securityDeposit)}/><Detail label="Emergency contact" value={resident.emergencyName??"Not provided"}/><Detail label="Emergency phone" value={resident.emergencyPhone??"Not provided"}/>{resident.notes&&<Detail label="Private notes" value={resident.notes}/>}</div></div>
   </section>
   <section className="panel"><div className="panel-header"><div><div className="panel-title">Identity documents</div><div className="panel-subtitle">Private to the owner · encrypted in Turso</div></div><span className="metric-icon"><FileKey2/></span></div><div className="panel-body">
    {resident.documents.length?<div className="action-list">{resident.documents.map(d=><DocumentRow key={d.id} id={d.id} name={d.originalName} category={d.category} size={d.byteSize}/>)}</div>:<div className="due-empty">No documents have been added for this resident.</div>}
    {resident.documents.length<6&&<div style={{borderTop:"1px solid var(--line)",marginTop:16,paddingTop:15}}><div className="panel-title" style={{marginBottom:12}}>Add a photo or proof</div><DocumentUpload residentId={resident.id}/></div>}
   </div></section>
  </div><aside className="content-stack">
   <section className="panel"><div className="panel-header"><div className="panel-title">Stay and rent</div><CalendarDays style={{width:17,color:"#6571d1"}}/></div><div className="panel-body"><div className="detail-list"><Detail label="Move-in date" value={dateInIndia(resident.moveInAt)}/><Detail label="Next rent date" value={"Day "+resident.rentDueDay+" each month"}/><Detail label="Resident status" value={resident.status==="ACTIVE"?"Currently staying":resident.status==="NOTICE_GIVEN"?"Notice period":"Moved out"}/></div><Link href="/rent" className="btn btn-secondary full-mobile" style={{marginTop:15,width:"100%"}}>Open rent ledger</Link></div></section>
   {!resident.bed&&resident.status==="ACTIVE"&&availableBeds.length>0&&<section className="panel"><div className="panel-header"><div><div className="panel-title">Assign a bed</div><div className="panel-subtitle">Vacant beds in {resident.property.name}</div></div></div><div className="panel-body"><form action={assignBedAction} className="form-field"><input type="hidden" name="residentId" value={resident.id}/><label>Choose a bed</label><select className="select-control" name="bedId" required><option value="" disabled>Select room and bed</option>{availableBeds.map(b=><option value={b.id} key={b.id}>Room {b.room.roomNumber} · {b.label}</option>)}</select><PendingSubmitButton pendingLabel="Assigning bed…" style={{marginTop:11}}>Assign bed</PendingSubmitButton></form></div></section>}
   <section className="panel"><div className="panel-header"><div><div className="panel-title">Update stay status</div><div className="panel-subtitle">Moving out releases the assigned bed.</div></div></div><div className="panel-body"><form action={setResidentStatusAction} className="content-stack"><input type="hidden" name="residentId" value={resident.id}/><select name="status" defaultValue={resident.status} className="select-control"><option value="ACTIVE">Active</option><option value="NOTICE_GIVEN">Notice given</option><option value="MOVED_OUT">Moved out</option></select><PendingSubmitButton pendingLabel="Saving status…" className="btn btn-secondary">Save status</PendingSubmitButton></form></div></section>
  </aside></div>
 </main>;
}
function Detail({label,value}:{label:string;value:string}){return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>}
