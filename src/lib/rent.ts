import {db} from "@/lib/db";
const INDIA_OFFSET=330*60_000;
export function dueDate(year:number,monthIndex:number,day:number) {
 const clampedDay=Math.min(day,new Date(Date.UTC(year,monthIndex+1,0)).getUTCDate());
 return new Date(Date.UTC(year,monthIndex,clampedDay,12,0,0));
}
export function periodOf(date:Date) {
 return String(date.getUTCFullYear())+"-"+String(date.getUTCMonth()+1).padStart(2,"0");
}
export function periodInIndia(date=new Date()) {
 return periodOf(new Date(date.getTime()+INDIA_OFFSET));
}
export function indiaDayWindow(now=new Date(),daysAhead=4) {
 const local=new Date(now.getTime()+INDIA_OFFSET);
 const start=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())-INDIA_OFFSET);
 return {start,end:new Date(start.getTime()+(daysAhead+1)*86400_000)};
}
export async function ensureUpcomingRentCycles() {
 const now=new Date();
 const indiaNow=new Date(now.getTime()+INDIA_OFFSET);
 const currentPeriod=periodOf(indiaNow);
 const {start,end}=indiaDayWindow(now,4);
 const residents=await db.resident.findMany({where:{status:"ACTIVE"},select:{id:true,monthlyRent:true,moveInAt:true}});
 const rows=[];
 for(const resident of residents) {
  for(let offset=0;offset<2;offset++) {
   const month=new Date(Date.UTC(indiaNow.getUTCFullYear(),indiaNow.getUTCMonth()+offset,1));
   const due=dueDate(month.getUTCFullYear(),month.getUTCMonth(),resident.moveInAt.getUTCDate());
   if(due<resident.moveInAt)continue;
   if(offset===0||periodOf(due)===currentPeriod||due>=start&&due<end)rows.push({residentId:resident.id,period:periodOf(due),dueAt:due,amountDue:resident.monthlyRent});
  }
 }
 if(rows.length)await db.$transaction(rows.map(row=>db.rentPayment.upsert({where:{residentId_period:{residentId:row.residentId,period:row.period}},update:{dueAt:row.dueAt},create:row})));
}
