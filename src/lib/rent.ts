import { db } from "@/lib/db";
export function dueDate(year:number,monthIndex:number,day:number) {
  const clampedDay=Math.min(day,new Date(Date.UTC(year,monthIndex+1,0)).getUTCDate());
  return new Date(Date.UTC(year,monthIndex,clampedDay,12,0,0));
}
export function periodOf(date:Date) {
  return String(date.getUTCFullYear())+"-"+String(date.getUTCMonth()+1).padStart(2,"0");
}
export async function ensureUpcomingRentCycles() {
  const now=new Date();
  const residents=await db.resident.findMany({where:{status:"ACTIVE"},select:{id:true,rentDueDay:true,monthlyRent:true,moveInAt:true}});
  const rows=[];
  for(const resident of residents) {
    for(let offset=0;offset<3;offset++) {
      const month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+offset,1));
      const due=dueDate(month.getUTCFullYear(),month.getUTCMonth(),resident.rentDueDay);
      if(due>=resident.moveInAt) rows.push({residentId:resident.id,period:periodOf(due),dueAt:due,amountDue:resident.monthlyRent});
    }
  }
  for(const row of rows) await db.rentPayment.upsert({where:{residentId_period:{residentId:row.residentId,period:row.period}},update:{},create:row});
}

