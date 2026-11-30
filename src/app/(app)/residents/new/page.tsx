import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {db} from "@/lib/db";
import {ResidentCreateForm} from "@/components/resident-create-form";
export const dynamic="force-dynamic";
export default async function NewResidentPage() {
 const properties=await db.property.findMany({orderBy:{name:"asc"},include:{rooms:{orderBy:{roomNumber:"asc"},include:{beds:{include:{resident:{where:{status:"ACTIVE"},select:{id:true}}}}}}}});
 const beds=properties.flatMap(property=>property.rooms.flatMap(room=>room.beds.filter(bed=>!bed.resident).map(bed=>({id:bed.id,label:property.name+" · Room "+room.roomNumber+" · "+bed.label,propertyId:property.id}))));
 const propertyOptions=properties.map(({id,name})=>({id,name}));
 return <main className="page-content"><div className="page-heading"><div><div className="eyebrow">RESIDENT INTAKE</div><h1 className="page-title">Add a resident</h1><p className="page-description">Create their KGN record, assign a bed, and set their personal rent date.</p></div><Link href="/residents" className="btn btn-secondary"><ArrowLeft/> Back</Link></div>
  {properties.length?<ResidentCreateForm properties={propertyOptions} beds={beds}/>:<div className="panel empty-state"><h3>Set up a PG first</h3><p>Create the property and its rooms before adding residents.</p><Link href="/properties/new" className="btn btn-primary">Add PG property</Link></div>}
 </main>;
}
