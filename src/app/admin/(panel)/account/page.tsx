import { PasswordForm, RemoveStaff, StaffForm } from "@/components/admin/account";
import { Head } from "@/components/admin/Shell";
import { requireAdmin } from "@/lib/auth";
import { col } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
export default async function Account() {
  const me = await requireAdmin();
  const owner = me.role === "owner";
  const [team, log] = owner ? await Promise.all([(await col("admins")).find({}).toArray(), (await col("audit")).find({}).sort({ createdAt: -1 }).limit(40).toArray()]) : [[], []];
  const card = "rounded-lg bg-white p-5 shadow-[0_1px_3px_rgb(35_24_21/.12)] lg:p-6";
  return (
    <div className="grid gap-5 pb-10 lg:grid-cols-2"><div className="-mb-5 lg:col-span-2"><Head title="Team and password" /></div>
      <section className={`${card} h-fit`}><h2 className="mb-4 text-lg">Change your password</h2><PasswordForm /></section>
      {owner && <><section className={card}><h2 className="mb-2 text-lg">People with access</h2><ul className="mb-6 divide-y divide-line">{team.map((a) => <li key={a._id} className="flex items-center gap-3 py-2.5"><span className="min-w-0 flex-1"><strong>{String(a.name)}</strong>, {a.role === "owner" ? "owner" : "editor"}<span className="block truncate text-sm text-soft">{String(a.email)}</span></span>{a._id !== me.id && <RemoveStaff id={a._id} name={String(a.name)} />}</li>)}</ul><h3 className="mb-3">Add a person</h3><StaffForm /></section>
      <section className={`${card} lg:col-span-2`}><h2 className="text-lg">Recent activity</h2><ul className="mt-3 divide-y divide-line">{log.map((l) => <li key={l._id} className="flex flex-wrap justify-between gap-x-6 py-2"><span>{String(l.admin)}: {String(l.action)}{l.detail ? `, ${l.detail}` : ""}</span><span className="text-soft">{fmtDateTime(String(l.createdAt))}</span></li>)}</ul></section></>}
    </div>
  );
}
