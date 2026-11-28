"use client";

import { useActionState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { loginAction } from "@/app/actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(loginAction, {});
  return <main className="login-page"><section className="login-card">
    <div className="login-brand"><span className="kng-mark">K</span><div><strong>KNG</strong><span>PG MANAGEMENT</span></div></div>
    <div className="login-heading"><div className="eyebrow">OWNER WORKSPACE</div><h1>Welcome back</h1><p>Sign in to manage your PGs, residents, and rent.</p></div>
    <form action={action} className="login-form">
      <label>Email address<input name="email" type="email" required autoComplete="username" placeholder="you@example.com"/></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password" placeholder="Your owner password"/></label>
      {state.error && <div className="login-error" role="alert">{state.error}</div>}
      <button className="btn btn-primary" disabled={pending}>{pending ? "Signing in…" : <><KeyRound/> Sign in securely</>}</button>
    </form>
    <div className="login-foot"><ShieldCheck/><span>Private owner access · Your records stay in your Turso database.</span></div>
  </section></main>;
}
