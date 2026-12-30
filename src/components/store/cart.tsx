"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
import Pic from "@/components/Pic";
import { inr } from "@/lib/format";
import type { CartLine, Quote } from "@/lib/pricing";
import { quoteCart } from "@/app/(store)/actions";

const KEY = "sba-cart-v1";
type State = { lines: CartLine[]; code: string };
const EMPTY: State = { lines: [], code: "" };
let state: State = EMPTY;
let loaded = false;
const subs = new Set<() => void>();

function read(): State {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || "null");
    if (d && Array.isArray(d.lines))
      return { lines: d.lines.filter((l: CartLine) => typeof l?.slug === "string" && typeof l?.variantId === "string" && l.qty > 0).slice(0, 40), code: typeof d.code === "string" ? d.code : "" };
  } catch {}
  return EMPTY;
}
function write(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  subs.forEach((f) => f());
}
const snapshot = () => {
  if (!loaded) {
    loaded = true;
    state = read();
  }
  return state;
};
const subscribe = (f: () => void) => {
  subs.add(f);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = read();
      subs.forEach((x) => x());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    subs.delete(f);
    window.removeEventListener("storage", onStorage);
  };
};

type Ctx = State & { count: number; add: (l: CartLine) => void; setQty: (l: CartLine, qty: number) => void; setCode: (c: string) => void; clear: () => void; open: boolean; setOpen: (b: boolean) => void };
const CartCtx = createContext<Ctx | null>(null);
export const useCart = () => {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const s = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const [open, setOpen] = useState(false);
  const value = useMemo<Ctx>(() => {
    const same = (a: CartLine, b: CartLine) => a.slug === b.slug && a.variantId === b.variantId;
    return {
      ...s,
      count: s.lines.reduce((n, l) => n + l.qty, 0),
      open,
      setOpen,
      add: (l) => {
        const cur = snapshot();
        const hit = cur.lines.find((x) => same(x, l));
        write({ ...cur, lines: hit ? cur.lines.map((x) => (same(x, l) ? { ...x, qty: Math.min(x.qty + l.qty, 10) } : x)) : [...cur.lines, l] });
        setOpen(true);
      },
      setQty: (l, qty) => {
        const cur = snapshot();
        write({ ...cur, lines: qty < 1 ? cur.lines.filter((x) => !same(x, l)) : cur.lines.map((x) => (same(x, l) ? { ...x, qty: Math.min(qty, 10) } : x)) });
      },
      setCode: (code) => write({ ...snapshot(), code }),
      clear: () => write(EMPTY),
    };
  }, [s, open]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

/** Asks the server for live prices, stock and offers whenever the cart changes. */
export function useQuote(active = true) {
  const { lines, code } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const turn = useRef(0);
  const carry = useRef<string[]>([]);
  const [retry, setRetry] = useState(0);
  const key = JSON.stringify([lines, code]);
  useEffect(() => {
    if (!active) return;
    const t = ++turn.current;
    const [l, c] = JSON.parse(key) as [CartLine[], string];
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const q = await quoteCart(l, c);
        if (t !== turn.current) return;
        setQuote({ ...q, notices: [...carry.current, ...q.notices] });
        carry.current = [];
        setError("");
        // Keep the saved cart in step with what can really be ordered, and keep telling the customer why it changed.
        if (q.notices.length) {
          carry.current = q.notices;
          write({ ...snapshot(), lines: q.lines.map(({ slug, variantId, qty }) => ({ slug, variantId, qty })) });
        }
      } catch {
        if (t === turn.current) setError("We couldn't load your cart. Check your connection and try again.");
      } finally {
        if (t === turn.current) setBusy(false);
      }
    }, 120);
    return () => clearTimeout(id);
  }, [key, active, retry]);
  return { quote, error, busy, reload: useCallback(() => setRetry((n) => n + 1), []) };
}

export function QtyBox({ value, onChange, max = 10, label }: { value: number; onChange: (n: number) => void; max?: number; label: string }) {
  return (
    <div className="inline-flex items-center rounded-md border-[1.5px] border-[#cbbdb5]" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" className="grid size-10 place-items-center disabled:opacity-35" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity"><Minus size={16} /></button>
      <span className="min-w-7 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="grid size-10 place-items-center disabled:opacity-35" onClick={() => onChange(value + 1)} disabled={value >= Math.min(max, 10)} aria-label="Increase quantity"><Plus size={16} /></button>
    </div>
  );
}

export function CartLines({ quote, onNavigate }: { quote: Quote; onNavigate?: () => void }) {
  const { lines, setQty } = useCart();
  // Show what was just tapped at once; the server's answer follows a moment later.
  const shown = quote.lines.map((l) => ({ ...l, qty: lines.find((x) => x.slug === l.slug && x.variantId === l.variantId)?.qty ?? 0 })).filter((l) => l.qty > 0);
  return (
    <ul className="divide-y divide-line">
      {shown.map((l) => (
        <li key={l.slug + l.variantId} className="flex gap-4 py-4">
          <Link href={`/product/${l.slug}`} onClick={onNavigate} className="shrink-0" tabIndex={-1} aria-hidden>
            <Pic src={l.image} alt="" width={96} height={96} className="size-22 rounded-md object-cover" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-3">
              <Link href={`/product/${l.slug}`} onClick={onNavigate} className="font-semibold leading-snug hover:text-maroon">{l.name}</Link>
              <p className="shrink-0 font-semibold tabular-nums">{inr(l.price * l.qty)}</p>
            </div>
            <p className="text-sm text-soft">{l.label}{l.qty > 1 && ` · ${inr(l.price)} each`}</p>
            <div className="mt-2 flex items-center justify-between">
              <QtyBox value={l.qty} max={l.stock} label={l.name} onChange={(n) => setQty(l, n)} />
              <button type="button" onClick={() => setQty(l, 0)} className="p-2 text-sm font-semibold text-soft underline underline-offset-4 hover:text-alert">Remove<span className="sr-only"> {l.name}</span></button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Notices({ items }: { items: string[] }) {
  if (!items.length) return null;
  return <ul role="status" className="space-y-1 rounded-md bg-haldi-soft px-4 py-3 text-[.95rem]">{items.map((n) => <li key={n}>{n}</li>)}</ul>;
}

export function FreeShipping({ quote }: { quote: Quote }) {
  if (!quote.lines.length) return null;
  if (quote.shipping === 0) return <p className="font-semibold text-leaf">You get free delivery on this order.</p>;
  if (quote.freeShippingGap <= 0) return null;
  const pct = Math.min(100, Math.round(((quote.subtotal - quote.discount) / (quote.subtotal - quote.discount + quote.freeShippingGap)) * 100));
  return (
    <div>
      <p>Add <strong>{inr(quote.freeShippingGap)}</strong> more for free delivery.</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-leaf transition-[width]" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function CartDrawer() {
  const { open, setOpen, count } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const skip = path === "/cart" || path === "/checkout";
  const { quote, error, reload } = useQuote(open && !skip);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !skip && !d.open) d.showModal();
    if ((!open || skip) && d.open) d.close();
  }, [open, skip]);
  const close = () => setOpen(false);
  return (
    <dialog ref={ref} onClose={close} onClick={(e) => e.target === ref.current && close()} aria-label="Your cart" className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-white p-0 text-ink backdrop:bg-black/50">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-xl">Your cart{count > 0 && ` (${count})`}</h2>
          <button type="button" onClick={close} className="-mr-2 grid size-11 place-items-center" aria-label="Close cart"><X /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {error ? (
            <div className="py-10 text-center"><p>{error}</p><button className="btn btn-line mt-4" onClick={reload}>Try again</button></div>
          ) : !quote && count > 0 ? (
            <p className="py-10 text-center text-soft">Loading your cart…</p>
          ) : !quote?.lines.length ? (
            <div className="py-14 text-center">
              <p className="font-display text-xl font-semibold">Your cart is empty</p>
              <Link href="/bestsellers" onClick={close} className="btn btn-main mt-5">See bestsellers</Link>
            </div>
          ) : (
            <><Notices items={quote.notices} /><CartLines quote={quote} onNavigate={close} /></>
          )}
        </div>
        {!!quote?.lines.length && !error && (
          <div className="space-y-3 border-t border-line px-5 py-4">
            <FreeShipping quote={quote} />
            {quote.discount > 0 && <p className="flex justify-between text-leaf"><span>{quote.couponLabel}</span><span>−{inr(quote.discount)}</span></p>}
            <p className="flex justify-between text-lg font-semibold"><span>Subtotal</span><span className="tabular-nums">{inr(quote.subtotal - quote.discount)}</span></p>
            <Link href="/checkout" onClick={close} className="btn btn-main w-full">Go to checkout</Link>
            <Link href="/cart" onClick={close} className="btn w-full text-maroon hover:underline">View cart and add a code</Link>
          </div>
        )}
      </div>
    </dialog>
  );
}
