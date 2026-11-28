import Link from "next/link";
import { BedDouble, DoorOpen, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { inr } from "@/lib/format";
export const dynamic="force-dynamic";
export default async function RoomsPage({searchParams}:{searchParams:Promise<{property?:string}>}) {
 const {property:propertyId}=await searchParams;
 const [properties,rooms]=await Promise.all([
  db.property.findMany({orderBy:{name:"asc"},select:{id:true,name:true}}),
  db.room.findMany({where:propertyId?{propertyId}:undefined,orderBy:[{property:{name:"asc"}},{roomNumber:"asc"}],include:{property:true,beds:{orderBy:{label:"asc"},include:{resident:{where:{status:"ACTIVE"},select:{id:true,fullName:true}}}}}})
 ]);
 const total=rooms.reduce((n,r)=>n+r.beds.length,0),occupied=rooms.reduce((n,r)=>n+r.beds.filter(b=>b.resident).length,0);
 return <main className="page-content"><div className="page-heading"><div><div className="eyebrow">BED INVENTORY</div><h1 className="page-title">Rooms & beds</h1><p className="page-description">See every room, who is in each bed, and what is vacant.</p></div><Link href="/rooms/new" className="btn btn-primary"><Plus/> Add room</Link></div>
 <div className="metrics-grid"><Metric label="Rooms" value={String(rooms.length)}/><Metric label="Beds" value={String(total)}/><Metric label="Occupied" value={String(occupied)}/><Metric label="Vacant" value={String(total-occupied)}/></div>
 <form action="/rooms" method="get" className="filters-row panel" style={{marginBottom:15}}><div className="summary-inline"><strong>Filter by PG</strong></div><select className="select-control" name="property" defaultValue={propertyId??""} aria-label="PG filter"><option value="">All PGs</option>{properties.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select><button className="btn btn-secondary btn-small">Apply filter</button><Link href="/rooms" className="text-link">Clear filter</Link></form>
 {rooms.length?<div className="grid-rooms">{rooms.map(r=><section className="panel room-card" key={r.id}><div className="room-top"><div><div className="room-number">Room {r.roomNumber}</div><div className="room-meta">{r.property.name} · {r.floor===null?"Floor not set":"Floor "+r.floor}</div></div><span className="property-glyph"><DoorOpen/></span></div><div className="bed-row">{r.beds.map(b=><div className={"bed-chip "+(b.resident?"filled":"")} key={b.id}><span className="bed-dot"/><span>{b.label}</span></div>)}</div><div className="detail-list" style={{marginTop:11}}>{r.beds.map(b=><div key={b.id} className="detail-row"><span>{b.label}</span><strong>{b.resident?.fullName??"Vacant"}</strong></div>)}</div><div className="room-meta" style={{marginTop:10}}>{inr(r.monthlyRent)} per bed / month</div></section>)}</div>:<div className="panel empty-state"><span className="empty-state-icon"><BedDouble/></span><h3>No rooms have been added</h3><p>Add a PG property first, then create its rooms. Every room gets two beds automatically.</p><Link href={properties.length?"/rooms/new":"/properties/new"} className="btn btn-primary"><Plus/> {properties.length?"Add first room":"Add a PG property"}</Link></div>}
 </main>;
}
function Metric({label,value}:{label:string;value:string}) {return <div className="metric-card"><div className="metric-top">{label}<span className="metric-icon"><BedDouble/></span></div><div className="metric-value">{value}</div></div>}
