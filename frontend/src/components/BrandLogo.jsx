export default function BrandLogo({ darkText = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo.jpg"
        alt="LibraFlow"
        className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-emerald-950/15"
      />
      <span
        className={`text-base font-bold tracking-tight ${
          darkText ? 'text-brand-950' : 'text-white'
        }`}
      >
        Libra<span className="text-amber-500">Flow</span>
      </span>
    </div>
  );
}
