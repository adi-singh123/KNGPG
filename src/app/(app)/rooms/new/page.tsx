import Link from "next/link";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import { ArrowLeft, BedDouble } from "lucide-react";
import { db } from "@/lib/db";
import { createRoomAction } from "@/app/actions";
export const dynamic="force-dynamic";
export default async function NewRoomPage({searchParams}:{searchParams:Promise<{propertyId?:string}>}) {
 const {propertyId}=await searchParams; const properties=await db.property.findMany({orderBy:{name:"asc"}});
 return <main className="page-content"><div className="page-heading"><div><div className="eyebrow">BED INVENTORY</div><h1 className="page-title">Add a room</h1><p className="page-description">Each room includes two individually tracked beds.</p></div><Link href="/rooms" className="btn btn-secondary"><ArrowLeft/> Back</Link></div>
 {properties.length?<form action={createRoomAction} className="panel" style={{maxWidth:720,padding:22}}><div className="panel-title" style={{marginBottom:18}}>Room details</div><div className="form-grid">
  <div className="form-field"><label>PG property</label><select className="select-control" name="propertyId" required defaultValue={propertyId??""}><option value="" disabled>Select a PG</option>{properties.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></div>
  <div className="form-field"><label>Room number</label><input className="input-control" name="roomNumber" required maxLength={20} placeholder="e.g. 101"/></div>
  <div className="form-field"><label>Floor</label><input className="input-control" name="floor" type="number" min="0" max="100" placeholder="Ground floor = 0"/></div>
  <div className="form-field"><label>Monthly rent per bed (₹)</label><input className="input-control" name="monthlyRent" type="number" min="0" max="1000000" required placeholder="e.g. 6500"/></div>
 </div><div className="notice-box" style={{marginTop:18}}><BedDouble/>Two beds (Bed 1 and Bed 2) will be added to this room. Assign a resident to a vacant bed from the resident form.</div><div className="form-footer"><Link href="/rooms" className="btn btn-secondary">Cancel</Link><PendingSubmitButton pendingLabel="Creating room…">Create room</PendingSubmitButton></div></form>:<div className="panel empty-state"><h3>Add a property first</h3><p>You’ll need a PG location before adding a room.</p><Link href="/properties/new" className="btn btn-primary">Add PG property</Link></div>}</main>;
}
