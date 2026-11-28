import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BedDouble, Building2, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { inr } from "@/lib/format";
export const dynamic="force-dynamic";
export default async function PropertyDetailPage({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const property=await db.property.findUnique({where:{id},include:{rooms:{orderBy:{roomNumber:"asc"},include:{beds:{orderBy:{label:"asc"},include:{resident:{select:{id:true,fullName:true,status:true}}}}}}}});
 if(!property) notFound();
 const total=property.rooms.reduce((n,r)=>n+r.beds.length,0);
 const filled=property.rooms.reduce((n,r)=>n+r.beds.filter(b=>b.resident?.status==="ACTIVE").length,0);
 return <main className="page-content">
  <div className="page-heading"><div><div className="eyebrow">KGN PROPERTY · {property.code}</div><h1 className="page-title">{property.name}</h1><p className="page-description">{property.address||"No address has been added."}</p></div><Link href="/properties" className="btn btn-secondary"><ArrowLeft/> All properties</Link></div>
  <div className="metrics-grid"><Metric label="Rooms" value={String(property.rooms.length)}/><Metric label="Beds" value={String(total)}/><Metric label="Occupied" value={String(filled)}/><Metric label="Vacant beds" value={String(total-filled)}/></div>
  <section className="panel"><div className="panel-header"><div><div className="panel-title">Rooms and beds</div><div className="panel-subtitle">Two beds are created for each room.</div></div><Link href={"/rooms/new?propertyId="+property.id} className="btn btn-primary btn-small"><Plus/> Add room</Link></div>
   {property.rooms.length?<div className="panel-body"><div className="grid-rooms">{property.rooms.map(room=><div className="panel room-card" key={room.id}><div className="room-top"><div><div className="room-number">Room {room.roomNumber}</div><div className="room-meta">{room.floor===null?"Floor not set":"Floor "+room.floor} · {inr(room.monthlyRent)} / month</div></div><span className="property-glyph"><BedDouble/></span></div><div className="bed-row">{room.beds.map(b=><div className={"bed-chip "+(b.resident?.status==="ACTIVE"?"filled":"")} key={b.id}><span className="bed-dot"/><span>{b.label}</span></div>)}</div><div className="room-meta" style={{marginTop:11}}>{room.beds.filter(b=>b.resident?.status==="ACTIVE").map(b=>b.resident?.fullName).filter(Boolean).join(", ")||"No active residents"}</div></div>)}</div></div>:<div className="empty-state"><span className="empty-state-icon"><BedDouble/></span><h3>No rooms yet</h3><p>Add your first room to track its two beds and show vacancies.</p><Link href={"/rooms/new?propertyId="+property.id} className="btn btn-primary"><Plus/> Add room</Link></div>}
  </section></main>;
}
function Metric({label,value}:{label:string;value:string}) {return <div className="metric-card"><div className="metric-top">{label}<span className="metric-icon"><Building2/></span></div><div className="metric-value">{value}</div></div>}
