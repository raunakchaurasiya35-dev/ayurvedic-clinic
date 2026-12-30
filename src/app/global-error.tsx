"use client";
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return <html lang="en-IN"><body style={{ fontFamily: "system-ui, sans-serif", padding: "4rem 1.5rem", color: "#231815" }}><h1>The site is not available right now</h1><p>Please try again in a minute.</p><button onClick={reset} style={{ padding: ".7rem 1.2rem", background: "#7b1e22", color: "#fff", border: 0, borderRadius: 6 }}>Try again</button></body></html>;
}
