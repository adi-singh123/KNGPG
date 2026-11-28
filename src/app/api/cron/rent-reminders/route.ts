import {createHmac,timingSafeEqual} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {db} from "@/lib/db";
import {ensureUpcomingRentCycles} from "@/lib/rent";
export const runtime="nodejs";
export async function GET(request:NextRequest) { return handle(request); }
export async function POST(request:NextRequest) { return handle(request); }
async function handle(request:NextRequest) {
 const secret=process.env.CRON_SECRET;
 const supplied=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"")??"";
 if(!secret||!supplied||!timingSafeEqual(createHmac("sha256",secret).update(supplied).digest(),createHmac("sha256",secret).update(secret).digest())) return NextResponse.json({error:"Unauthorized"},{status:401});
 const apiKey=process.env.RESEND_API_KEY,from=process.env.REMINDER_FROM_EMAIL;
 if(!apiKey||!from)return NextResponse.json({error:"Rent reminder email is not configured."},{status:503});
 await ensureUpcomingRentCycles();
 const owner=await db.owner.findFirst({select:{email:true,displayName:true}});
 if(!owner)return NextResponse.json({error:"Owner account is not initialized."},{status:503});
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const part=(type:string)=>parts.find(p=>p.type===type)?.value??"";
 const today=part("year")+"-"+part("month")+"-"+part("day");
 const start=new Date(today+"T00:00:00.000Z"),end=new Date(today+"T23:59:59.999Z");
 const payments=await db.rentPayment.findMany({where:{paidAt:null,dueAt:{gte:start,lte:end}},include:{resident:{include:{property:true,bed:{include:{room:true}}}}}});
 let sent=0;
 for(const payment of payments) {
  const already=await db.rentReminder.findUnique({where:{residentId_period_channel:{residentId:payment.residentId,period:payment.period,channel:"EMAIL"}}});
  if(already?.sentAt)continue;
  const reminder=already??await db.rentReminder.create({data:{residentId:payment.residentId,period:payment.period,channel:"EMAIL",scheduledFor:new Date(),status:"PENDING"}});
  const room=payment.resident.bed?"Room "+payment.resident.bed.room.roomNumber+" · "+payment.resident.bed.label:"Bed unassigned";
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({
   from,to:[owner.email],subject:"KNG rent due today: "+payment.resident.fullName,
   html:"<p>Hello "+escapeHtml(owner.displayName)+",</p><p>Rent is due today for <strong>"+escapeHtml(payment.resident.fullName)+"</strong>.</p><p>"+escapeHtml(payment.resident.property.name)+" · "+escapeHtml(room)+"</p><p>Amount due: <strong>₹"+String(payment.amountDue-payment.amountPaid)+"</strong></p><p>Period: "+escapeHtml(payment.period)+"</p><p>Open your KNG rent ledger to record payment.</p>",
  })});
  if(response.ok){await db.rentReminder.update({where:{id:reminder.id},data:{status:"SENT",sentAt:new Date(),error:null}});sent++;}
  else{const detail=(await response.text()).slice(0,500);await db.rentReminder.update({where:{id:reminder.id},data:{status:"FAILED",error:detail}});}
 }
 return NextResponse.json({date:today,processed:payments.length,sent});
}
function escapeHtml(value:string){return value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));}

