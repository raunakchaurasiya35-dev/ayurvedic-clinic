"use client";
import { useActionState, useTransition } from "react";
import { addStaff, changePassword, login, removeStaff, type Result } from "@/app/admin/actions";
import { useToast } from "./ui";
const S: Result = { ok: false, message: "" };
const Msg = ({ s }: { s: Result }) => (s.message ? <p role={s.ok ? "status" : "alert"} className={`rounded-md px-4 py-3 ${s.ok ? "bg-leaf-soft text-leaf" : "bg-[#fbe9e7] text-alert"}`}>{s.message}</p> : null);
const In = ({ name, label, ...r }: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) => <div><label className="label" htmlFor={name}>{label}</label><input id={name} name={name} className="field" required {...r} /></div>;

export function LoginForm() {
  const [s, a, busy] = useActionState(login, S);
  return <form action={a} className="space-y-4"><In name="email" label="Email" type="email" autoComplete="username" autoFocus /><In name="password" label="Password" type="password" autoComplete="current-password" /><Msg s={s} /><button className="btn btn-main w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button></form>;
}
export function PasswordForm() {
  const [s, a, busy] = useActionState(changePassword, S);
  return <form action={a} className="space-y-4"><In name="current" label="Current password" type="password" autoComplete="current-password" /><In name="next" label="New password" type="password" autoComplete="new-password" minLength={12} /><In name="again" label="New password again" type="password" autoComplete="new-password" /><p className="text-sm text-soft">At least 12 characters, with letters and numbers.</p><Msg s={s} /><button className="btn btn-main" disabled={busy}>Change password</button></form>;
}
export function StaffForm() {
  const [s, a, busy] = useActionState(addStaff, S);
  return <form action={a} className="grid gap-4 sm:grid-cols-2"><In name="name" label="Name" /><In name="email" label="Email" type="email" autoComplete="off" /><In name="password" label="First password" type="password" autoComplete="new-password" minLength={12} /><div><label className="label" htmlFor="role">Access</label><select id="role" name="role" className="field"><option value="editor">Editor: orders and content</option><option value="owner">Owner: everything</option></select></div><div className="space-y-3 sm:col-span-2"><Msg s={s} /><button className="btn btn-main" disabled={busy}>Add person</button></div></form>;
}
export function RemoveStaff({ id, name }: { id: string; name: string }) {
  const [busy, run] = useTransition();
  const toast = useToast();
  return <button type="button" className="font-semibold text-alert underline underline-offset-4" disabled={busy} onClick={() => { if (window.confirm(`Remove ${name}? They will be signed out now.`)) run(async () => { const r = await removeStaff(id); toast(r.message, r.ok); }); }}>Remove</button>;
}
