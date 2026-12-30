"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { updateOrder } from "@/app/admin/actions";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";
import { Confirm, Switch, useToast } from "./ui";

export default function OrderForm({ o }: { o: Order }) {
  const [d, setD] = useState({ status: o.status, paid: o.paid, courier: o.courier, trackingNo: o.trackingNo, trackingUrl: o.trackingUrl, adminNote: o.adminNote });
  const [ask, setAsk] = useState(false);
  const [busy, run] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const ends = (d.status === "cancelled" || d.status === "returned") && d.status !== o.status;
  const save = () => run(async () => {
    try {
      const r = await updateOrder(o.id, d);
      toast(r.message, r.ok);
      setAsk(false);
      if (r.ok) router.refresh();
    } catch {
      toast("Could not reach the server. Try again.", false);
    }
  });
  const text = (k: "courier" | "trackingNo" | "trackingUrl", label: string) => <div><label className="label" htmlFor={k}>{label}</label><input id={k} className="field" value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></div>;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (ends) setAsk(true); else save(); }}>
      <div><label className="label" htmlFor="status">Status</label><select id="status" className="field" value={d.status} onChange={(e) => setD({ ...d, status: e.target.value as Order["status"] })}>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></div>
      <div className="flex items-center justify-between"><span className="font-semibold">Payment received</span><Switch on={d.paid} label="Payment received" onChange={(paid) => setD({ ...d, paid })} /></div>
      {text("courier", "Courier")}{text("trackingNo", "Tracking number")}{text("trackingUrl", "Tracking link")}
      <div><label className="label" htmlFor="note">Your notes</label><textarea id="note" rows={3} className="field" value={d.adminNote} onChange={(e) => setD({ ...d, adminNote: e.target.value })} /><p className="mt-1 text-sm text-soft">Only your team sees this.</p></div>
      <div className="flex flex-wrap gap-3"><button className="btn btn-main" disabled={busy}>{busy ? "Saving…" : "Save"}</button><button type="button" className="btn btn-line" onClick={() => window.print()}><Printer size={17} aria-hidden />Print slip</button></div>
      {ask && <Confirm title={d.status === "cancelled" ? "Cancel this order?" : "Mark as returned?"} text="The items go back into stock. You can't reopen the order afterwards." yes={d.status === "cancelled" ? "Cancel order" : "Mark returned"} busy={busy} onClose={() => setAsk(false)} onYes={save} />}
    </form>
  );
}
