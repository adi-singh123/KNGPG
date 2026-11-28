"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

export function PendingSubmitButton({children,pendingLabel,className="btn btn-primary",style}:{children:ReactNode;pendingLabel:string;className?:string;style?:React.CSSProperties}) {
 const {pending}=useFormStatus();
 return <button type="submit" className={className} style={style} disabled={pending} aria-busy={pending}>
  {pending&&<span className="button-spinner" aria-hidden="true"/>}
  {pending?<span>{pendingLabel}</span>:children}
 </button>;
}
