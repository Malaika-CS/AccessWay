export function BrandLogo({ size = 36, showWordmark = true, subtitle = '', tone = 'dark' }) {
  const light = tone === 'light';
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="AccessWay brand mark" className="shrink-0">
        <rect width="48" height="48" rx="14" fill="#123B67" />
        <path d="M12 34C15.5 23.5 21 15 24 11C27 15 32.5 23.5 36 34" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16.5 29.5C20.8 25.5 27.2 25.5 31.5 29.5" stroke="#167D8D" strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="24" cy="18.5" r="3.2" fill="#167D8D" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
      {showWordmark && (
        <div className="flex flex-col leading-tight">
          <span className={`text-lg font-display font-extrabold tracking-tight ${light ? 'text-brand-side-ink' : 'text-brand-navy'}`}>
            Access<span className={light ? '' : 'text-brand-teal'}>Way</span>
          </span>
          {subtitle ? <span className={`text-[11px] font-medium ${light ? 'text-brand-side-muted' : 'text-brand-muted'}`}>{subtitle}</span> : null}
        </div>
      )}
    </div>
  );
}
