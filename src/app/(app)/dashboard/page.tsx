import Link from "next/link";
import { Building2, BedDouble, UsersRound, IndianRupee, ArrowUpRight, CircleCheck } from "lucide-react";
import { db } from "@/lib/db";
import { ensureUpcomingRentCycles,indiaDayWindow } from "@/lib/rent";
import { dateInIndia, dayInIndia, inr } from "@/lib/format";
import {ResidentAvatar} from "@/components/resident-avatar";

export const dynamic="force-dynamic";

export default async function DashboardPage() {
  await ensureUpcomingRentCycles();
  const now=new Date();
  const rentWindow=indiaDayWindow(now,4);
  const [properties,activeResidents,rooms,beds,dueSoon,unpaid]=await Promise.all([
    db.property.findMany({orderBy:{name:"asc"},include:{rooms:{include:{beds:{include:{resident:{select:{id:true,status:true}}}}}}}}),
    db.resident.count({where:{status:"ACTIVE"}}),
    db.room.count(),
    db.bed.count(),
    db.rentPayment.findMany({where:{paidAt:null,dueAt:{gte:rentWindow.start,lt:rentWindow.end}},include:{resident:{include:{property:true,bed:{include:{room:true}},documents:{where:{category:"RESIDENT_PHOTO"},select:{id:true},take:1}}}},orderBy:{dueAt:"asc"},take:6}),
    db.rentPayment.aggregate({where:{paidAt:null,dueAt:{gte:rentWindow.start,lt:rentWindow.end}},_sum:{amountDue:true}}),
  ]);
  const occupied=beds?await db.resident.count({where:{status:"ACTIVE",bedId:{not:null}}}):0;
  const dueTotal=unpaid._sum.amountDue??0;
  return <div className="page-content">
    <div className="page-heading"><h1 className="page-title">KGN</h1></div>
    <div className="metrics-grid">
      <Metric icon={<Building2/>} label="PG properties" value={String(properties.length)} note="Your KGN locations"/>
      <Metric icon={<UsersRound/>} label="Current residents" value={String(activeResidents)} note="Active stays" tone="good"/>
      <Metric icon={<BedDouble/>} label="Beds available" value={String(Math.max(0,beds-occupied))} note={String(occupied)+" of "+String(beds)+" beds occupied"}/>
      <Metric icon={<IndianRupee/>} label="Rent due in 4 days" value={inr(dueTotal)} note={String(dueSoon.length)+" upcoming payment"+(dueSoon.length===1?"":"s")} tone={dueTotal?"warning":"good"}/>
    </div>
    <div className="eyebrow" style={{margin:"23px 0 11px"}}>YOUR PROPERTIES</div>
    <div className="property-strip">{properties.map((property)=>{
      const roomCount=property.rooms.length;
      const bedCount=property.rooms.reduce((sum,r)=>sum+r.beds.length,0);
      const used=property.rooms.reduce((sum,r)=>sum+r.beds.filter(b=>b.resident?.status==="ACTIVE").length,0);
      const pct=bedCount?Math.round(100*used/bedCount):0;
      return <Link href={"/properties/"+property.id} key={property.id} className="panel property-card">
        <div className="property-name"><span className="property-glyph"><Building2/></span>{property.name}</div><div className="property-meta">{property.address||"Add the address in property details"}</div>
        <div className="occupancy-track"><span style={{width:String(pct)+"%"}}/></div>
        <div className="property-stats"><span><strong>{roomCount}</strong> rooms</span><span><strong>{used}/{bedCount}</strong> beds occupied</span><span><strong>{Math.max(0,bedCount-used)}</strong> vacant</span><span className="text-link">Manage <ArrowUpRight style={{width:13,height:13,verticalAlign:"middle"}}/></span></div>
      </Link>;
    })}{properties.length===0&&<div className="panel property-card"><strong>Set up your first PG</strong><div className="property-meta">Add your properties to start managing rooms and residents.</div><Link className="text-link" href="/properties/new">Add a property</Link></div>}</div>
    <div className="dashboard-grid dashboard-grid-single">
      <section className="panel"><div className="panel-header"><div><div className="panel-title">Rent due soon</div><div className="panel-subtitle">Individual due dates across both PGs</div></div><Link className="text-link" href="/rent">View rent ledger <ArrowUpRight style={{width:13,height:13,verticalAlign:"middle"}}/></Link></div>
        {dueSoon.length?<div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>PROPERTY / BED</th><th>DUE DATE</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{dueSoon.map(p=>{const bedText=p.resident.bed?"Room "+p.resident.bed.room.roomNumber+" · "+p.resident.bed.label:"Bed unassigned"; const statusClass=p.dueAt<now?"status-danger":"status-warning"; return <tr key={p.id}><td><div className="resident-cell"><ResidentAvatar name={p.resident.fullName} photoId={p.resident.documents[0]?.id}/><div><div className="person-name">{p.resident.fullName}</div><div className="person-sub">{p.resident.phone}</div></div></div></td><td>{p.resident.property.name}<div className="person-sub">{bedText}</div></td><td>{dayInIndia(p.dueAt)}</td><td><strong>{inr(p.amountDue)}</strong></td><td><span className={"status-pill "+statusClass}>{p.dueAt<now?"Overdue":"Upcoming"}</span></td></tr>})}</tbody></table></div>:<div className="due-empty"><CircleCheck style={{width:21,height:21,display:"block",margin:"0 auto 8px",color:"#21866a"}}/>You’re all clear for the next 7 days.<br/>Upcoming rent dates will appear here.</div>}
      </section>
    </div>
  </div>;
}
function Metric({icon,label,value,note,tone}:{icon:React.ReactNode;label:string;value:string;note:string;tone?:"good"|"warning"}) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><div className="metric-value">{value}</div><div className={"metric-note "+(tone??"")}>{note}</div></div>;
}
