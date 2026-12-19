import Link from "next/link";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import {ConfirmSubmitButton} from "@/components/confirm-submit-button";
import {notFound} from "next/navigation";
import {ArrowLeft,CalendarDays,FileKey2,Phone,Trash2,UserRound} from "lucide-react";
import {db} from "@/lib/db";
import {deleteMovedOutResidentAction,setResidentStatusAction} from "@/app/actions";
import {dateInIndia,inr,initials} from "@/lib/format";
import {DocumentRow,DocumentUpload} from "@/components/document-upload";
import {ResidentEditForm} from "@/components/resident-edit-form";
export const dynamic="force-dynamic";
export default async function ResidentDetailPage({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const resident=await db.resident.findUnique({where:{id},include:{property:true,bed:{include:{room:true}},documents:{select:{id:true,originalName:true,category:true,byteSize:true,createdAt:true},orderBy:{createdAt:"desc"}}}});
 if(!resident)notFound();
 const properties=await db.property.findMany({select:{id:true,name:true},orderBy:{name:"asc"}});
 const editableBeds=await db.bed.findMany({where:{OR:[{resident:null},{resident:{is:{id:resident.id}}}]},include:{room:true},orderBy:{room:{roomNumber:"asc"}}});
 return <main className="page-content"><div className="page-heading"><div><div className="eyebrow">RESIDENT RECORD · {resident.property.code}</div><h1 className="page-title">{resident.fullName}</h1><p className="page-description">{resident.property.name} · Resident since {dateInIndia(resident.moveInAt)}</p></div><Link href="/residents" className="btn btn-secondary"><ArrowLeft/> All residents</Link></div>
  <div className="resident-detail-grid"><div className="content-stack">
   <ResidentEditForm resident={{id:resident.id,fullName:resident.fullName,phone:resident.phone,email:resident.email,propertyId:resident.propertyId,propertyName:resident.property.name,bedId:resident.bedId,bedLabel:resident.bed?"Room "+resident.bed.room.roomNumber+" · "+resident.bed.label:null,moveInAt:resident.moveInAt,monthlyRent:resident.monthlyRent,securityDeposit:resident.securityDeposit,emergencyName:resident.emergencyName,emergencyPhone:resident.emergencyPhone,notes:resident.notes}} properties={properties} beds={editableBeds.map(b=>({id:b.id,propertyId:b.room.propertyId,roomNumber:b.room.roomNumber,label:b.label}))} status={resident.status}/>
   <section className="panel"><div className="panel-header"><div><div className="panel-title">Identity documents</div><div className="panel-subtitle">Private to the owner · encrypted in Turso</div></div><span className="metric-icon"><FileKey2/></span></div><div className="panel-body">
    {resident.documents.length?<div className="action-list">{resident.documents.map(d=><DocumentRow key={d.id} id={d.id} name={d.originalName} category={d.category} size={d.byteSize}/>)}</div>:<div className="due-empty">No documents have been added for this resident.</div>}
    <div style={{borderTop:"1px solid var(--line)",marginTop:16,paddingTop:15}}><div className="panel-title" style={{marginBottom:5}}>Update a photo or proof</div><div className="panel-subtitle" style={{marginBottom:12}}>Resident photo and identity proof replace the saved file; other documents are added.</div><DocumentUpload residentId={resident.id} existingCategories={resident.documents.map(document=>document.category)}/></div>
   </div></section>
  </div><aside className="content-stack">
    <section className="panel"><div className="panel-header"><div className="panel-title">Stay and rent</div><CalendarDays style={{width:17,color:"#6571d1"}}/></div><div className="panel-body"><div className="detail-list"><Detail label="Move-in date" value={dateInIndia(resident.moveInAt)}/><Detail label="Monthly rent date" value={"Day "+resident.moveInAt.getUTCDate()+" each month"}/><Detail label="Resident status" value={resident.status==="ACTIVE"?"Currently staying":resident.status==="NOTICE_GIVEN"?"Notice period":"Moved out"}/></div><Link href="/rent" className="btn btn-secondary full-mobile" style={{marginTop:15,width:"100%"}}>Open rent ledger</Link></div></section>
   <section className="panel"><div className="panel-header"><div><div className="panel-title">Update stay status</div><div className="panel-subtitle">Moving out releases the assigned bed.</div></div></div><div className="panel-body"><form action={setResidentStatusAction} className="content-stack"><input type="hidden" name="residentId" value={resident.id}/><select name="status" defaultValue={resident.status} className="select-control"><option value="ACTIVE">Active</option><option value="NOTICE_GIVEN">Notice given</option><option value="MOVED_OUT">Moved out</option></select><PendingSubmitButton pendingLabel="Saving status…" className="btn btn-secondary">Save status</PendingSubmitButton></form></div></section>
   {resident.status==="MOVED_OUT"&&<section className="panel"><div className="panel-header"><div><div className="panel-title">Remove former resident</div><div className="panel-subtitle">Delete the resident and their saved records.</div></div></div><div className="panel-body"><form action={deleteMovedOutResidentAction}><input type="hidden" name="residentId" value={resident.id}/><ConfirmSubmitButton pendingLabel="Deleting resident…" className="btn btn-danger" confirmMessage="Permanently delete this former resident, their ID documents, photos, and rent history? Their bed will be available again. This cannot be undone."><Trash2/> Delete resident record</ConfirmSubmitButton></form></div></section>}  </aside></div>
 </main>;
}
function Detail({label,value}:{label:string;value:string}){return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>}
