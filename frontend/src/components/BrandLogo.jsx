export default function BrandLogo({ showText = true, light = false, logoUrl = '' }) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src={logoUrl || '/logo.jpg'}
        alt="LibraFlow"
        className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-indigo-950/15"
      />
      {showText && (
        <span
          className={`text-base font-bold tracking-tight ${
            light ? 'text-white' : 'text-brand-950'
          }`}
        >
          Libra<span className="text-amber-500">Flow</span>
        </span>
      )}
    </div>
  );
}
