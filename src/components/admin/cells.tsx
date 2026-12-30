"use client";
import { useOptimistic, useTransition } from "react";
import { quickSet } from "@/app/admin/actions";
import { Switch, useToast } from "./ui";
export function ToggleCell({ rkey, id, name, value, label }: { rkey: string; id: string; name: string; value: boolean; label: string }) {
  const [v, setV] = useOptimistic(value);
  const [busy, run] = useTransition();
  const toast = useToast();
  return <Switch on={v} disabled={busy} label={label} onChange={(b) => run(async () => { setV(b); const r = await quickSet(rkey, id, name, b).catch(() => ({ ok: false, message: "Could not reach the server." })); toast(r.message, r.ok); })} />;
}
export function StatusCell({ rkey, id, name, value, options, label }: { rkey: string; id: string; name: string; value: string; options: [string, string][]; label: string }) {
  const [v, setV] = useOptimistic(value);
  const [busy, run] = useTransition();
  const toast = useToast();
  return <select aria-label={label} disabled={busy} value={v} className="field !min-h-9 !w-auto !py-1 text-[.95rem]" onChange={(e) => { const n = e.target.value; run(async () => { setV(n); const r = await quickSet(rkey, id, name, n).catch(() => ({ ok: false, message: "Could not reach the server." })); toast(r.message, r.ok); }); }}>{options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;
}
