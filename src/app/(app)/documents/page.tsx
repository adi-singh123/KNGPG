import Link from "next/link";
import {FileKey2,ShieldCheck,UsersRound} from "lucide-react";
import {db} from "@/lib/db";
import {DocumentRow} from "@/components/document-upload";
import {dateInIndia,inr,initials} from "@/lib/format";
export const dynamic="force-dynamic";

export default async function DocumentsPage() {
 const residents=await db.resident.findMany({orderBy:{fullName:"asc"},include:{property:true,bed:{include:{room:true}},documents:{select:{id:true,originalName:true,category:true,byteSize:true,createdAt:true},orderBy:{createdAt:"desc"}}}});
 const documents=residents.flatMap(resident=>resident.documents);
 const counts=documents.reduce((result,document)=>{result[document.category]=(result[document.category]??0)+1;return result;},{} as Record<string,number>);
 return <main className="page-content">
  <div className="page-heading"><div><div className="eyebrow">RESIDENT RECORDS</div><h1 className="page-title">Documents</h1><p className="page-description">Resident details, photos, and ID proof in one place.</p></div><span className="metric-icon" style={{width:39,height:39}}><ShieldCheck/></span></div>
  <div className="metrics-grid"><Metric label="Residents" value={String(residents.length)}/><Metric label="Identity proofs" value={String(counts.IDENTITY_PROOF??0)}/><Metric label="Resident photos" value={String(counts.RESIDENT_PHOTO??0)}/><Metric label="Other files" value={String(counts.OTHER??0)}/></div>
  {residents.length?<div className="resident-record-grid">{residents.map(resident=>{
   const portrait=resident.documents.find(document=>document.category==="RESIDENT_PHOTO");
   return <section className="panel resident-record-card" key={resident.id}>
    <div className="resident-record-heading"><div className="resident-record-person">{portrait?<img className="resident-record-photo" src={"/api/documents/"+portrait.id} alt={resident.fullName+" resident photo"} loading="lazy" decoding="async"/>:<span className="resident-record-placeholder">{initials(resident.fullName)}</span>}<div><Link className="resident-record-name" href={"/residents/"+resident.id}>{resident.fullName}</Link><div className="person-sub">{resident.property.name} · {resident.status==="ACTIVE"?"Active":resident.status==="NOTICE_GIVEN"?"Notice given":"Moved out"}</div></div></div><Link href={"/residents/"+resident.id} className="text-link">Profile</Link></div>
    <div className="resident-record-details"><Detail label="Mobile" value={resident.phone}/><Detail label="Email" value={resident.email??"Not provided"}/><Detail label="Room and bed" value={resident.bed?"Room "+resident.bed.room.roomNumber+" · "+resident.bed.label:"Not assigned"}/><Detail label="Move-in date" value={dateInIndia(resident.moveInAt)}/><Detail label="Monthly rent" value={inr(resident.monthlyRent)}/><Detail label="Monthly rent day" value={"Day "+resident.moveInAt.getUTCDate()+" each month"}/><Detail label="Security deposit" value={inr(resident.securityDeposit)}/><Detail label="Emergency contact" value={resident.emergencyName?resident.emergencyName+(resident.emergencyPhone?" · "+resident.emergencyPhone:""):"Not provided"}/></div>
    <div className="resident-record-files">{resident.documents.filter(document=>document.id!==portrait?.id).length?<div className="action-list">{resident.documents.filter(document=>document.id!==portrait?.id).map(document=><DocumentRow key={document.id} id={document.id} name={document.originalName} category={document.category} size={document.byteSize}/>)}</div>:<div className="resident-record-no-files"><FileKey2/> No ID proof or other files saved</div>}</div>
   </section>;
  })}</div>:<div className="panel empty-state"><span className="empty-state-icon"><UsersRound/></span><h3>No residents yet</h3><p>Add a resident to see their profile and documents here.</p><Link href="/residents/new" className="btn btn-primary">Add a resident</Link></div>}
  <div className="pagination-row"><span>{residents.length} resident record{residents.length===1?"":"s"}</span><span>Photos and ID proof are encrypted in Turso</span></div>
 </main>;
}
function Metric({label,value}:{label:string;value:string}) {return <div className="metric-card"><div className="metric-top">{label}<span className="metric-icon"><FileKey2/></span></div><div className="metric-value">{value}</div></div>}
function Detail({label,value}:{label:string;value:string}) {return <div className="resident-record-detail"><span>{label}</span><strong>{value}</strong></div>}
