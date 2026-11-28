"use client";

import type { MouseEvent, ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function ConfirmSubmitButton({children,pendingLabel,className="btn btn-primary",style,confirmMessage}:{children:ReactNode;pendingLabel:string;className?:string;style?:React.CSSProperties;confirmMessage?:string}) {
 const {pending}=useFormStatus();
 function confirm(event:MouseEvent<HTMLButtonElement>){if(confirmMessage&&!window.confirm(confirmMessage))event.preventDefault();}
 return <button type="submit" className={className} style={style} disabled={pending} aria-busy={pending} onClick={confirm}>
  {pending&&<span className="button-spinner" aria-hidden="true"/>}
  {pending?<span>{pendingLabel}</span>:children}
 </button>;
}
