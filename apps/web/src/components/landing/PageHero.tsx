export function PageHero({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="text-center mb-16">
      <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
        {badge}
      </div>
      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
        {title}
      </h1>
      {subtitle && (
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-500 font-sans-body leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}
