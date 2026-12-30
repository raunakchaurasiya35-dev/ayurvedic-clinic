"use client";
export default function AdminError({ reset }: { error: Error; reset: () => void }) { return <div className="py-16 text-center"><h1 className="text-2xl">This page didn&apos;t load</h1><p className="mt-2 text-soft">The database may not be responding. Nothing you saved is lost.</p><button className="btn btn-main mt-5" onClick={reset}>Try again</button></div>; }
