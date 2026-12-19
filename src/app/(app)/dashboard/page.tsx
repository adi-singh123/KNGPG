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
  const [properties,dueSoon,unpaid]=await Promise.all([
    db.property.findMany({orderBy:{name:"asc"},include:{residents:{where:{status:"ACTIVE"},select:{id:true}},rooms:{include:{beds:{include:{resident:{select:{id:true,status:true}}}}}}}}),
    db.rentPayment.findMany({where:{paidAt:null,dueAt:{gte:rentWindow.start,lt:rentWindow.end}},include:{resident:{include:{property:true,bed:{include:{room:true}},documents:{where:{category:"RESIDENT_PHOTO"},select:{id:true},take:1}}}},orderBy:{dueAt:"asc"},take:6}),
    db.rentPayment.aggregate({where:{paidAt:null,dueAt:{gte:rentWindow.start,lt:rentWindow.end}},_sum:{amountDue:true}}),
  ]);
  const propertyStats=properties.map(property=>{
    const propertyBeds=property.rooms.flatMap(room=>room.beds);
    return {label:property.name.replace(/^KGN\s*/i,"")||property.name,residents:property.residents.length,bedsAvailable:propertyBeds.filter(bed=>bed.resident?.status!=="ACTIVE").length};
  });
  const activeResidents=propertyStats.reduce((sum,property)=>sum+property.residents,0);
  const availableBeds=propertyStats.reduce((sum,property)=>sum+property.bedsAvailable,0);
  const residentColumns=[{label:propertyStats[0]?.label??"PG 1",value:propertyStats[0]?.residents??0},{label:propertyStats[1]?.label??"PG 2",value:propertyStats[1]?.residents??0},{label:"Total",value:activeResidents}];
  const bedColumns=[{label:propertyStats[0]?.label??"PG 1",value:propertyStats[0]?.bedsAvailable??0},{label:propertyStats[1]?.label??"PG 2",value:propertyStats[1]?.bedsAvailable??0},{label:"Total",value:availableBeds}];
  const dueTotal=unpaid._sum.amountDue??0;
  return <div className="page-content">
    <div className="page-heading"><h1 className="page-title">KGN</h1></div>
    <div className="metrics-grid">
      <Metric icon={<Building2/>} label="PG properties" value={String(properties.length)} note="Your KGN locations"/>
      <BreakdownMetric icon={<UsersRound/>} label="Current residents" items={residentColumns}/>
      <BreakdownMetric icon={<BedDouble/>} label="Beds available" items={bedColumns}/>
      <Metric icon={<IndianRupee/>} label="Rent due in 4 days" value={inr(dueTotal)} note={String(dueSoon.length)+" upcoming payment"+(dueSoon.length===1?"":"s")} tone={dueTotal?"warning":"good"}/>
    </div>
    <div className="dashboard-grid dashboard-grid-single">
      <section className="panel"><div className="panel-header"><div><div className="panel-title">Rent due soon</div><div className="panel-subtitle">Individual due dates across both PGs</div></div><Link className="text-link" href="/rent">View rent ledger <ArrowUpRight style={{width:13,height:13,verticalAlign:"middle"}}/></Link></div>
        {dueSoon.length?<div className="table-wrap"><table className="data-table"><thead><tr><th>RESIDENT</th><th>PROPERTY / BED</th><th>DUE DATE</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{dueSoon.map(p=>{const bedText=p.resident.bed?"Room "+p.resident.bed.room.roomNumber+" · "+p.resident.bed.label:"Bed unassigned"; const statusClass=p.dueAt<now?"status-danger":"status-warning"; return <tr key={p.id}><td><div className="resident-cell"><ResidentAvatar name={p.resident.fullName} photoId={p.resident.documents[0]?.id}/><div><div className="person-name">{p.resident.fullName}</div><div className="person-sub">{p.resident.phone}</div></div></div></td><td>{p.resident.property.name}<div className="person-sub">{bedText}</div></td><td>{dayInIndia(p.dueAt)}</td><td><strong>{inr(p.amountDue)}</strong></td><td><span className={"status-pill "+statusClass}>{p.dueAt<now?"Overdue":"Upcoming"}</span></td></tr>})}</tbody></table></div>:<div className="due-empty"><CircleCheck style={{width:21,height:21,display:"block",margin:"0 auto 8px",color:"#21866a"}}/>You’re all clear for the next 4 days.<br/>Upcoming rent dates will appear here.</div>}
      </section>
    </div>
  </div>;
}
function Metric({icon,label,value,note,tone}:{icon:React.ReactNode;label:string;value:string;note:string;tone?:"good"|"warning"}) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><div className="metric-value">{value}</div><div className={"metric-note "+(tone??"")}>{note}</div></div>;
}
function BreakdownMetric({icon,label,items}:{icon:React.ReactNode;label:string;items:{label:string;value:number}[]}) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><div className="metric-breakdown">{items.map(item=><div className="metric-breakdown-item" key={item.label}><div className="metric-breakdown-value">{item.value}</div><div className="metric-breakdown-label">{item.label}</div></div>)}</div></div>;
}
