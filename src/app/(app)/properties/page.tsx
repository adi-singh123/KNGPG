import Link from "next/link";
import { Plus, Building2, MapPin, Phone, ArrowUpRight } from "lucide-react";
import { db } from "@/lib/db";
export const dynamic="force-dynamic";
export default async function PropertiesPage() {
  const properties=await db.property.findMany({orderBy:{name:"asc"},include:{rooms:{include:{beds:{include:{resident:{select:{id:true,status:true}}}}}}}});
  return <main className="page-content">
    <div className="page-heading"><div><div className="eyebrow">PROPERTY MANAGEMENT</div><h1 className="page-title">PG properties</h1><p className="page-description">Manage both KNG PG locations and keep addresses and occupancy in one place.</p></div><Link href="/properties/new" className="btn btn-primary"><Plus/> Add property</Link></div>
    {properties.length?<div className="property-strip">{properties.map(p=>{const beds=p.rooms.reduce((n,r)=>n+r.beds.length,0);const occupied=p.rooms.reduce((n,r)=>n+r.beds.filter(b=>b.resident?.status==="ACTIVE").length,0);return <Link href={"/properties/"+p.id} className="panel property-card" key={p.id}><div className="property-name"><span className="property-glyph"><Building2/></span>{p.name}</div><div className="property-meta">{p.code}</div><div className="detail-list" style={{marginTop:16}}><div className="detail-row"><span><MapPin style={{width:14,verticalAlign:"middle",marginRight:5}}/>Address</span><strong>{p.address||"Not added yet"}</strong></div><div className="detail-row"><span>Contact</span><strong>{p.contactPhone||"Not added yet"}</strong></div></div><div className="property-stats"><span><strong>{p.rooms.length}</strong> rooms</span><span><strong>{occupied}/{beds}</strong> beds occupied</span><span><strong>{beds-occupied}</strong> vacant</span><span className="text-link">Open <ArrowUpRight style={{width:13,height:13,verticalAlign:"middle"}}/></span></div></Link>})}</div>:<div className="panel empty-state"><span className="empty-state-icon"><Building2/></span><h3>Add your first PG property</h3><p>Create a record for each location. You can add rooms and two beds per room after that.</p><Link href="/properties/new" className="btn btn-primary"><Plus/> Add first property</Link></div>}
  </main>;
}
