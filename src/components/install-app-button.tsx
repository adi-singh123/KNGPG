"use client";
import {useEffect,useState} from "react";
import {Check,Download,Share2,X} from "lucide-react";

type InstallPromptEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:"accepted"|"dismissed";platform:string}>};
export function InstallAppButton(){
 const [installPrompt,setInstallPrompt]=useState<InstallPromptEvent|null>(null);
 const [installed,setInstalled]=useState(false);
 const [guide,setGuide]=useState(false);
 const [ios,setIos]=useState(false);
 useEffect(()=>{
  setIos(/iPhone|iPad|iPod/i.test(navigator.userAgent));
  setInstalled(window.matchMedia("(display-mode: standalone)").matches||Boolean((navigator as Navigator&{standalone?:boolean}).standalone));
  const beforeInstall=(event:Event)=>{event.preventDefault();setInstallPrompt(event as InstallPromptEvent)};
  const appInstalled=()=>{setInstalled(true);setInstallPrompt(null)};
  window.addEventListener("beforeinstallprompt",beforeInstall);
  window.addEventListener("appinstalled",appInstalled);
  return()=>{window.removeEventListener("beforeinstallprompt",beforeInstall);window.removeEventListener("appinstalled",appInstalled)};
 },[]);
 async function install(){
  if(!installPrompt){setGuide(true);return}
  await installPrompt.prompt();
  const result=await installPrompt.userChoice;
  setInstallPrompt(null);
  if(result.outcome==="accepted")setInstalled(true);
 }
 return <>
  <button className="btn btn-secondary install-app-button" type="button" onClick={install} disabled={installed} aria-label={installed?"KNG is installed":"Install KNG app"}>
   {installed?<Check aria-hidden="true"/>:<Download aria-hidden="true"/>}<span className="install-label">{installed?"Installed":"Install app"}</span>
  </button>
  {guide&&<div className="install-guide-overlay" onClick={()=>setGuide(false)}><section className="install-guide panel" role="dialog" aria-modal="true" aria-labelledby="install-guide-title" onClick={event=>event.stopPropagation()}>
   <div className="panel-header"><div><div className="panel-title" id="install-guide-title">Install KNG</div><div className="panel-subtitle">Add KNG to your home screen for app-like access.</div></div><button className="top-icon" type="button" onClick={()=>setGuide(false)} aria-label="Close install instructions"><X/></button></div>
   <div className="panel-body install-guide-copy">{ios?<><p><Share2/> On iPhone or iPad, tap <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong>.</p><p>On other browsers, open the browser menu and choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.</p></>:<p>Open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. If that option is missing, open KNG over a secure HTTPS connection.</p>}</div>
  </section></div>}
 </>;
}
