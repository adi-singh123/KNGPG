"use client";

import {useActionState,useEffect,useState} from "react";
import {Check,DoorOpen,Pencil} from "lucide-react";
import {updateRoomNumberAction} from "@/app/actions";
import {PendingSubmitButton} from "@/components/pending-submit-button";
import {inr} from "@/lib/format";

type RoomCardData={id:string;roomNumber:string;propertyName:string;floor:number|null;monthlyRent:number;beds:{id:string;label:string;residentName:string|null}[]};
export function RoomCard({room}:{room:RoomCardData}) {
 const [editing,setEditing]=useState(false);
 const [state,action]=useActionState(updateRoomNumberAction,{});
 useEffect(()=>{if(state.success)setEditing(false)},[state.success]);
 return <section className="panel room-card">
  <div className="room-top"><div><div className="room-number">Room {room.roomNumber}</div><div className="room-meta">{room.propertyName} · {room.floor===null?"Floor not set":"Floor "+room.floor}</div>{state.success&&<div className="room-saved" role="status">Room number saved</div>}</div>
   {editing?<form action={action} className="room-number-form"><input type="hidden" name="roomId" value={room.id}/><input className="input-control" aria-label="Room number" name="roomNumber" defaultValue={room.roomNumber} required maxLength={20}/><PendingSubmitButton className="btn btn-primary btn-small" pendingLabel="Saving…"><Check/> Save</PendingSubmitButton><button type="button" className="btn btn-secondary btn-small" onClick={()=>setEditing(false)}>Cancel</button>{state.error&&<span className="field-error" role="alert">{state.error}</span>}</form>:<button type="button" className="property-glyph room-edit-button" aria-label={"Edit room "+room.roomNumber} title="Edit room number" onClick={()=>setEditing(true)}><Pencil/></button>}
  </div>
  <div className="room-bed-slots">{room.beds.map(bed=><div className="room-bed-slot" key={bed.id}><span className="room-bed-label"><span className={"bed-dot "+(bed.residentName?"occupied":"")}/>{bed.label}</span><strong className={bed.residentName?"room-bed-resident":"room-bed-vacant"}>{bed.residentName??"Vacant"}</strong></div>)}</div>
  <div className="room-meta room-rate">{inr(room.monthlyRent)} per bed / month</div>
 </section>;
}
