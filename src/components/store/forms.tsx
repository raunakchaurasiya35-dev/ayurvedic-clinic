"use client";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { sendEnquiry, sendReview, subscribe, trackOrder, type FormState } from "@/app/(store)/actions";

const START: FormState = { ok: false, message: "" };

export function Field({ name, label, state, type = "text", hint, textarea, optional, children, ...rest }: { name: string; label: string; state?: FormState; type?: string; hint?: string; textarea?: boolean; optional?: boolean; children?: React.ReactNode } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">) {
  const id = useId();
  const err = state?.errors?.[name];
  const p = { id, name, defaultValue: state?.values?.[name] ?? (rest.defaultValue as string | undefined), "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${id}-e` : hint ? `${id}-h` : undefined, className: "field" } as const;
  const { defaultValue: _d, className, ...other } = rest;
  void _d;
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}{optional && <span className="font-normal text-soft"> (optional)</span>}</label>
      {children ? <select key={state?.values?.[name]} {...p}>{children}</select> : textarea ? <textarea {...p} rows={5} maxLength={2000} /> : <input type={type} {...other} {...p} />}
      {hint && !err && <p id={`${id}-h`} className="mt-1 text-sm text-soft">{hint}</p>}
      {err && <p id={`${id}-e`} className="err">{err}</p>}
    </div>
  );
}
/** Hidden from people; automated form-fillers complete it and are ignored. */
export const Trap = () => <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>;

function Message({ state }: { state: FormState }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.message && !state.ok) ref.current?.focus();
  }, [state]);
  if (!state.message) return null;
  return <p ref={ref} tabIndex={-1} role={state.ok ? "status" : "alert"} className={`rounded-md px-4 py-3 ${state.ok ? "bg-leaf-soft text-leaf" : "bg-[#fbe9e7] text-alert"}`}>{state.message}</p>;
}

export function EnquiryForm({ type, topics }: { type: "contact" | "consult"; topics: string[] }) {
  const [state, action, busy] = useActionState(sendEnquiry, START);
  if (state.ok) return <Message state={state} />;
  return (
    <form action={action} className="relative grid gap-4 sm:grid-cols-2" noValidate>
      <Trap />
      <input type="hidden" name="type" value={type} />
      <Field name="name" label="Your name" state={state} autoComplete="name" />
      <Field name="phone" label="Mobile number" state={state} type="tel" inputMode="tel" autoComplete="tel-national" />
      <Field name="email" label="Email" state={state} type="email" autoComplete="email" optional />
      <Field name="topic" label={type === "consult" ? "What do you need help with?" : "What is this about?"} state={state}>
        {topics.map((t) => <option key={t}>{t}</option>)}
      </Field>
      <Field name="message" label={type === "consult" ? "Describe the problem" : "Message"} state={state} textarea className="sm:col-span-2" hint={type === "consult" ? "Your age, how long it has been going on, and any medicines you take." : undefined} />
      <div className="space-y-3 sm:col-span-2">
        <Message state={state} />
        <button className="btn btn-main w-full sm:w-auto" disabled={busy}>{busy ? "Sending…" : type === "consult" ? "Ask for a call back" : "Send message"}</button>
      </div>
    </form>
  );
}

export function NewsletterForm() {
  const [state, action, busy] = useActionState(subscribe, START);
  const id = useId();
  if (state.ok) return <p role="status" className="font-semibold text-haldi">{state.message}</p>;
  return (
    <form action={action} className="relative" noValidate>
      <Trap />
      <label htmlFor={id} className="mb-2 block">Seasonal offers and new guides, about twice a month.</label>
      <div className="flex gap-2">
        <input id={id} name="email" type="email" autoComplete="email" placeholder="Your email" defaultValue={state.values?.email} className="field min-w-0 flex-1" aria-invalid={state.message ? true : undefined} />
        <button className="btn btn-gold" disabled={busy}>Subscribe</button>
      </div>
      {state.message && <p role="alert" className="mt-2 text-haldi">{state.message}</p>}
    </form>
  );
}

export function ReviewForm({ product, name }: { product: string; name: string }) {
  const [state, action, busy] = useActionState(sendReview, START);
  const [rating, setRating] = useState(0);
  if (state.ok) return <Message state={state} />;
  return (
    <form action={action} className="relative grid gap-4 sm:grid-cols-2" noValidate>
      <Trap />
      <input type="hidden" name="product" value={product} />
      <fieldset className="sm:col-span-2">
        <legend className="label">Your rating of {name}</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-1.5 has-focus-visible:outline-3 has-focus-visible:outline-haldi">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
              <span className="sr-only">{n} star{n > 1 && "s"}</span>
              <Star size={28} aria-hidden className={n <= rating ? "fill-haldi text-[#c98a00]" : "text-[#cbbdb5]"} />
            </label>
          ))}
        </div>
        {state.errors?.rating && <p className="err">{state.errors.rating}</p>}
      </fieldset>
      <Field name="name" label="Your name" state={state} autoComplete="name" />
      <Field name="city" label="City" state={state} optional />
      <Field name="phone" label="Mobile number used to order" state={state} type="tel" optional hint="Never shown. It lets us mark your review as a verified purchase." />
      <Field name="title" label="Headline" state={state} optional />
      <Field name="text" label="Your review" state={state} textarea className="sm:col-span-2" />
      <div className="space-y-3 sm:col-span-2"><Message state={state} /><button className="btn btn-main" disabled={busy}>{busy ? "Sending…" : "Submit review"}</button></div>
    </form>
  );
}

export function TrackForm() {
  const router = useRouter();
  const [state, action, busy] = useActionState(trackOrder, START as FormState & { url?: string });
  useEffect(() => {
    if (state.url) startTransition(() => router.push(state.url!));
  }, [state.url, router]);
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field name="number" label="Order number" state={state} placeholder="SB2612291234" autoCapitalize="characters" autoComplete="off" />
      <Field name="phone" label="Mobile number used to order" state={state} type="tel" inputMode="tel" autoComplete="tel-national" />
      <Message state={state} />
      <button className="btn btn-main w-full" disabled={busy || !!state.url}>{busy || state.url ? "Looking…" : "Track order"}</button>
    </form>
  );
}
