"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type Toast = { id: number; text: string; ok: boolean };
const Ctx = createContext<(text: string, ok?: boolean) => void>(() => {});
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const n = useRef(0);
  const push = useCallback((text: string, ok = true) => {
    const id = ++n.current;
    setList((l) => [...l.slice(-2), { id, text, ok }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), ok ? 3500 : 8000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-5 right-5 z-[60] space-y-2" aria-live="polite">{list.map((t) => <p key={t.id} className={`max-w-sm rounded-md px-4 py-3 font-medium text-white shadow-lg ${t.ok ? "bg-leaf" : "bg-alert"}`}>{t.text}</p>)}</div>
    </Ctx.Provider>
  );
}
const TONE: Record<string, string> = { active: "bg-leaf-soft text-leaf", published: "bg-leaf-soft text-leaf", approved: "bg-leaf-soft text-leaf", delivered: "bg-leaf-soft text-leaf", new: "bg-haldi text-ink", pending: "bg-haldi text-ink", confirmed: "bg-[#e3ecf7] text-[#1d4576]", packed: "bg-[#e3ecf7] text-[#1d4576]", shipped: "bg-[#e3ecf7] text-[#1d4576]", contacted: "bg-[#e3ecf7] text-[#1d4576]", cancelled: "bg-[#fbe9e7] text-alert", returned: "bg-[#fbe9e7] text-alert", rejected: "bg-[#fbe9e7] text-alert" };
export const Badge = ({ v, label }: { v: string; label?: string }) => <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold capitalize ${TONE[v] ?? "bg-line text-ink"}`}>{label ?? v}</span>;

export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (b: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? "bg-leaf" : "bg-[#bdaea6]"}`}><span className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} /></button>;
}
export function Confirm({ title, text, yes, onYes, onClose, busy }: { title: string; text: string; yes: string; onYes: () => void; onClose: () => void; busy?: boolean }) {
  return (
    <dialog ref={(d) => { if (d && !d.open) d.showModal(); }} onClose={onClose} className="m-auto w-[min(92vw,26rem)] rounded-lg bg-white p-6 text-ink backdrop:bg-black/50">
      <h2 className="text-xl">{title}</h2><p className="mt-2">{text}</p>
      <div className="mt-6 flex justify-end gap-3"><button type="button" className="btn" onClick={onClose}>Cancel</button><button type="button" className="btn bg-alert text-white" disabled={busy} onClick={onYes}>{yes}</button></div>
    </dialog>
  );
}
