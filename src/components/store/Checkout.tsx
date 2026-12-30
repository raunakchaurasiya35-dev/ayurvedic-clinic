"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { placeOrder } from "@/app/(store)/actions";
import Pic from "@/components/Pic";
import { inr, STATES, telHref } from "@/lib/format";
import { EmptyCart, Totals } from "./CartPage";
import { Notices, useCart, useQuote } from "./cart";
import { Field, Trap } from "./forms";

type Props = { cod: { on: boolean; fee: number; max: number }; confirm: boolean; paused: string; estimate: string; phone: string };
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function Checkout({ cod, confirm, paused, estimate, phone }: Props) {
  const router = useRouter();
  const { lines, code, count, clear } = useCart();
  const { quote, error, busy, reload } = useQuote();
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [chosen, setPay] = useState("");
  const key = useRef("");
  const alertRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (msg) alertRef.current?.focus();
  }, [msg]);

  if (paused) return <p className="rounded-md bg-haldi-soft px-5 py-4 text-lg">{paused}</p>;
  if (done) return <p role="status" className="py-12 text-lg">Order placed. Opening your confirmation…</p>;
  if (error) return <div className="py-12 text-center"><p role="alert">{error}</p><button className="btn btn-line mt-4" onClick={reload}>Try again</button></div>;
  if (!quote) return count ? <p className="py-12 text-soft" role="status">Loading your order…</p> : <EmptyCart />;
  if (!quote.lines.length) return <EmptyCart />;

  const codOk = cod.on && (cod.max === 0 || quote.total <= cod.max);
  const pay = (chosen === "cod" && codOk) || (chosen === "confirm" && confirm) ? chosen : codOk ? "cod" : confirm ? "confirm" : "";
  const fee = pay === "cod" ? cod.fee : 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending || !quote) return;
    setSending(true);
    setMsg("");
    setErrs({});
    key.current ||= newKey();
    const form = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]));
    const { website = "", ...rest } = form;
    try {
      const r = await placeOrder({ form: { ...rest, paymentMethod: pay }, lines, code, expectedTotal: quote.total + fee, idemKey: key.current, website });
      if (r.ok) {
        setDone(true);
        clear();
        router.replace(r.url);
        return;
      }
      setErrs(r.errors ?? {});
      setMsg(r.message);
      if (r.refresh) reload();
    } catch {
      setMsg("We couldn't reach the server. Your order may not have gone through. Press the button again; you will not be charged or sent the order twice.");
    }
    setSending(false);
  }
  const st = { ok: false, message: "", errors: errs };
  const option = "flex cursor-pointer gap-3 rounded-md border-[1.5px] border-[#cbbdb5] p-4 has-checked:border-maroon has-checked:bg-[#fbf3f2]";
  return (
    <form onSubmit={submit} onChange={(e) => { const n = (e.target as unknown as HTMLInputElement).name; if (errs[n]) setErrs(({ [n]: _gone, ...rest }) => { void _gone; return rest; }); }} noValidate className="relative grid items-start gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
      <Trap />
      <div className="space-y-9">
        <fieldset>
          <legend className="mb-4 font-display text-2xl font-semibold">Where should we deliver?</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="name" label="Full name" state={st} autoComplete="name" />
            <Field name="phone" label="Mobile number" state={st} type="tel" inputMode="tel" autoComplete="tel-national" hint="The courier will call this number." />
            <Field name="address" label="House number, street and area" state={st} autoComplete="street-address" className="sm:col-span-2" />
            <Field name="landmark" label="Landmark" state={st} optional />
            <Field name="pincode" label="PIN code" state={st} inputMode="numeric" maxLength={6} autoComplete="postal-code" />
            <Field name="city" label="City or town" state={st} autoComplete="address-level2" />
            <Field name="state" label="State" state={st} autoComplete="address-level1" defaultValue=""><option value="">Choose a state</option>{STATES.map((x) => <option key={x}>{x}</option>)}</Field>
            <Field name="email" label="Email" state={st} type="email" autoComplete="email" optional className="sm:col-span-2" />
            <Field name="note" label="Note for us" state={st} optional className="sm:col-span-2" maxLength={400} />
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-4 font-display text-2xl font-semibold">How do you want to pay?</legend>
          <div className="space-y-3">
            {cod.on && <label className={`${option} ${codOk ? "" : "cursor-not-allowed opacity-55"}`}><input type="radio" name="pay" value="cod" checked={pay === "cod"} disabled={!codOk} onChange={() => setPay("cod")} className="mt-1 size-5 accent-maroon" /><span><strong className="font-semibold">Cash on delivery</strong><span className="block text-soft">{codOk ? (cod.fee ? `${inr(cod.fee)} handling charge. ` : "") + "Pay the courier when the parcel arrives." : `Available on orders up to ${inr(cod.max)}.`}</span></span></label>}
            {confirm && <label className={option}><input type="radio" name="pay" value="confirm" checked={pay === "confirm"} onChange={() => setPay("confirm")} className="mt-1 size-5 accent-maroon" /><span><strong className="font-semibold">Talk to us first</strong><span className="block text-soft">We call to confirm the order and agree how you will pay. Nothing is shipped before that.</span></span></label>}
            {errs.paymentMethod && <p className="err">{errs.paymentMethod}</p>}
          </div>
        </fieldset>
      </div>
      <aside aria-label="Order summary" className="space-y-5 rounded-card bg-wash p-6 lg:sticky lg:top-6">
        <Notices items={quote.notices} />
        <ul className="space-y-3">{quote.lines.map((l) => <li key={l.slug + l.variantId} className="flex items-center gap-3"><Pic src={l.image} alt="" width={56} height={56} className="size-14 rounded object-cover" /><span className="min-w-0 flex-1 leading-snug">{l.name}<span className="block text-sm text-soft">{l.label}, quantity {l.qty}</span></span><span className="font-semibold tabular-nums">{inr(l.price * l.qty)}</span></li>)}</ul>
        <Totals quote={quote} codFee={fee} />
        <p className="text-[.95rem] text-soft">Estimated delivery: {estimate}.</p>
        {msg && <p ref={alertRef} tabIndex={-1} role="alert" className="rounded-md bg-[#fbe9e7] px-4 py-3 text-alert">{msg}</p>}
        <button className="btn btn-main w-full text-lg" disabled={sending || busy || !pay}>{sending ? "Placing order…" : `Place order, ${inr(quote.total + fee)}`}</button>
        <p className="text-sm text-soft">By ordering you accept our <a className="underline" href="/terms" target="_blank">terms</a> and <a className="underline" href="/refund-policy" target="_blank">returns policy</a>. Need help? <a className="underline" href={telHref(phone)}>Call us</a>.</p>
      </aside>
      <div className="lg:col-start-1 lg:row-start-2"><details><summary className="link w-fit">Have a discount code?</summary><p className="mt-3 text-soft">Add it in <Link href="/cart" className="link">your cart</Link> before you order.</p></details></div>
    </form>
  );
}
