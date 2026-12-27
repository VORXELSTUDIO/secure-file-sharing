export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect x="1" y="1" width="30" height="30" rx="9" className="fill-primary/15 stroke-primary/40" strokeWidth="1" />
        <path d="M16 6.5 24 9.6v6.1c0 4.9-3.3 8.6-8 9.9-4.7-1.3-8-5-8-9.9V9.6l8-3.1Z" className="fill-none stroke-primary" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="16" cy="15" r="2.4" className="fill-accent-foreground" />
        <path d="M16 17.4v3.4" className="stroke-accent-foreground" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className="text-[15px] font-extrabold tracking-tight">
        Cipher<span className="text-primary">Vault</span>
      </span>
    </div>
  );
}
