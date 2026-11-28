"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {Bell,LayoutDashboard,Building2,BedDouble,UsersRound,IndianRupee,FileText,Menu,X,LogOut} from "lucide-react";
import {useState} from "react";
import {logoutAction} from "@/app/actions";
import {InstallAppButton} from "@/components/install-app-button";

const items=[
 {href:"/dashboard",label:"Overview",icon:LayoutDashboard},
 {href:"/properties",label:"PG properties",icon:Building2},
 {href:"/rooms",label:"Rooms & beds",icon:BedDouble},
 {href:"/residents",label:"Residents",icon:UsersRound},
 {href:"/rent",label:"Rent & dues",icon:IndianRupee},
 {href:"/documents",label:"Documents",icon:FileText},
];
const mobile=[items[0],items[3],items[2],items[4]];
export function AppShell({children}:{children:React.ReactNode}) {
 const path=usePathname();const [open,setOpen]=useState(false);
 if(path==="/login"||path.startsWith("/apply/"))return children;
 const current=items.find(item=>path.startsWith(item.href))?.label??"Overview";
 const nav=(isMobile=false)=><nav className={isMobile?"mobile-nav":"kng-nav"}>{(isMobile?mobile:items).map(({href,label,icon:Icon})=><Link key={href} href={href} className={path===href||path.startsWith(href+"/")?"active":""}><Icon aria-hidden="true"/><span>{label}</span></Link>)}{isMobile&&<button type="button" onClick={()=>setOpen(true)}><Menu aria-hidden="true"/><span>More</span></button>}</nav>;
 return <div className="kng-shell">
  <aside className="kng-sidebar"><Link href="/dashboard" className="kng-brand" aria-label="KGN home"><span className="kng-mark">K</span><span className="kng-brand-name">KGN</span></Link>
   <div className="nav-label">WORKSPACE</div>{nav()}
   <div className="sidebar-bottom"><div className="owner-card"><div className="owner-avatar">K</div><div><div className="owner-label">PG Owner</div><div className="owner-caption">KGN workspace</div></div></div></div>
  </aside>
  <main className="kng-main"><header className="kng-topbar"><div className="top-crumb"><strong>KGN</strong><span className="crumb-separator">/</span><b>{current}</b></div><div className="top-right"><InstallAppButton/><span className="today-label">{new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short",timeZone:"Asia/Kolkata"}).format(new Date())}</span><Link href="/rent" className="top-icon" aria-label="Rent due reminders"><Bell/></Link></div></header>{children}{nav(true)}
   {open&&<div className="mobile-overlay" onClick={()=>setOpen(false)}><div className="mobile-drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><span className="kng-brand-name">KGN menu</span><button className="top-icon" type="button" onClick={()=>setOpen(false)} aria-label="Close menu"><X/></button></div>{items.filter(item=>!mobile.includes(item)).map(({href,label,icon:Icon})=><Link key={href} href={href} onClick={()=>setOpen(false)}><Icon/>{label}</Link>)}<form action={logoutAction}><button><LogOut/>Sign out</button></form></div></div>}
  </main></div>;
}
