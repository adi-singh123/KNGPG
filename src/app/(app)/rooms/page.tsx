import Link from "next/link";
import {BedDouble,Plus,Search} from "lucide-react";
import {db} from "@/lib/db";
import {RoomCard} from "@/components/room-card";
export const dynamic="force-dynamic";

type SearchParams={property?:string;q?:string;occupancy?:string};
export default async function RoomsPage({searchParams}:{searchParams:Promise<SearchParams>}) {
 const params=await searchParams;
 const propertyId=params.property??"";
 const query=(params.q??"").trim().toLocaleLowerCase();
 const occupancy=["VACANCY","FULL"].includes(params.occupancy??"")?params.occupancy!:"ALL";
 const properties=await db.property.findMany({orderBy:{name:"asc"},select:{id:true,name:true}});
 const allRooms=await db.room.findMany({orderBy:[{property:{name:"asc"}},{roomNumber:"asc"}],include:{property:true,beds:{orderBy:{label:"asc"},include:{resident:{where:{status:"ACTIVE"},select:{id:true,fullName:true}}}}}});
 const stats=properties.map(property=>{
  const propertyRooms=allRooms.filter(room=>room.propertyId===property.id);
  const beds=propertyRooms.flatMap(room=>room.beds);
  const occupied=beds.filter(bed=>bed.resident).length;
  return {rooms:propertyRooms.length,beds:beds.length,occupied,vacant:beds.length-occupied};
 });
 const total={rooms:stats.reduce((n,s)=>n+s.rooms,0),beds:stats.reduce((n,s)=>n+s.beds,0),occupied:stats.reduce((n,s)=>n+s.occupied,0),vacant:stats.reduce((n,s)=>n+s.vacant,0)};
 const selectedRooms=allRooms.filter(room=>{
  if(propertyId&&room.propertyId!==propertyId)return false;
  if(query&&!room.roomNumber.toLocaleLowerCase().includes(query)&&!room.property.name.toLocaleLowerCase().includes(query))return false;
  const occupiedBeds=room.beds.filter(bed=>bed.resident).length;
  if(occupancy==="VACANCY"&&occupiedBeds===room.beds.length)return false;
  if(occupancy==="FULL"&&(room.beds.length===0||occupiedBeds!==room.beds.length))return false;
  return true;
 });
 const values=(key:"rooms"|"beds"|"occupied"|"vacant")=>[
  {label:"PG 1",value:stats[0]?.[key]??0},
  {label:"PG 2",value:stats[1]?.[key]??0},
  {label:"Total",value:total[key]},
 ];
 return <main className="page-content"><div className="page-heading"><div><div className="eyebrow">BED INVENTORY</div><h1 className="page-title">Rooms & beds</h1><p className="page-description">See every room, who is in each bed, and what is vacant.</p></div><Link href="/rooms/new" className="btn btn-primary"><Plus/> Add room</Link></div>
  <div className="metrics-grid rooms-metrics"><BreakdownMetric label="Rooms" items={values("rooms")}/><BreakdownMetric label="Beds" items={values("beds")}/><BreakdownMetric label="Occupied" items={values("occupied")}/><BreakdownMetric label="Vacant" items={values("vacant")}/></div>
  <form action="/rooms" method="get" className="filters-row panel rooms-filters" style={{marginBottom:15}}>
   <div className="search-control"><Search aria-hidden="true"/><input className="input-control" name="q" defaultValue={params.q??""} placeholder="Search room or PG" aria-label="Search room or PG"/></div>
   <select className="select-control" name="property" defaultValue={propertyId} aria-label="Filter by PG"><option value="">All PGs</option>{properties.map((property,index)=><option key={property.id} value={property.id}>{property.name||"PG "+(index+1)}</option>)}</select>
   <select className="select-control" name="occupancy" defaultValue={occupancy} aria-label="Filter by room availability"><option value="ALL">All room status</option><option value="VACANCY">Has vacant bed</option><option value="FULL">Fully occupied</option></select>
   <button className="btn btn-secondary btn-small" type="submit">Apply filters</button><Link href="/rooms" className="text-link">Clear</Link>
  </form>
  {selectedRooms.length?<div className="grid-rooms">{selectedRooms.map(room=><RoomCard key={room.id} room={{id:room.id,roomNumber:room.roomNumber,propertyName:room.property.name,floor:room.floor,monthlyRent:room.monthlyRent,beds:room.beds.map(bed=>({id:bed.id,label:bed.label,residentName:bed.resident?.fullName??null}))}}/>)}</div>:allRooms.length?<div className="panel empty-state"><span className="empty-state-icon"><BedDouble/></span><h3>No rooms match these filters</h3><p>Try another room number, PG, or availability filter.</p><Link href="/rooms" className="btn btn-secondary">Clear filters</Link></div>:<div className="panel empty-state"><span className="empty-state-icon"><BedDouble/></span><h3>No rooms have been added</h3><p>Add a PG property first, then create its rooms. Every room gets two beds automatically.</p><Link href={properties.length?"/rooms/new":"/properties/new"} className="btn btn-primary"><Plus/> {properties.length?"Add first room":"Add a PG property"}</Link></div>}
 </main>;
}
function BreakdownMetric({label,items}:{label:string;items:{label:string;value:number}[]}){return <div className="metric-card"><div className="metric-top">{label}<span className="metric-icon"><BedDouble/></span></div><div className="metric-breakdown">{items.map(item=><div className="metric-breakdown-item" key={item.label}><div className="metric-breakdown-value">{item.value}</div><div className="metric-breakdown-label">{item.label}</div></div>)}</div></div>}
