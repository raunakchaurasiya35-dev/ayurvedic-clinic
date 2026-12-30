export default function PageHead({ title, intro, children }: { title: string; intro?: string; children?: React.ReactNode }) {
  return <div className="wrap pb-7 pt-5"><h1 className="h-page max-w-4xl">{title}</h1>{intro && <p className="mt-3 max-w-2xl text-lg text-[#43342f]">{intro}</p>}{children}</div>;
}
