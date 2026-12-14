export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`.trim()}>
      <img
        src="/assets/brand/citrinemarbles-logo-concept-c-cm-icon.png"
        alt=""
        aria-hidden="true"
        className="h-8 w-8 rounded-full border border-[#B89B72]/35 object-cover bg-[#F8F5F0]"
        width={64}
        height={64}
        loading="eager"
      />
      <span className="flex flex-col leading-none text-left">
        <span className="font-display text-[1.25rem] sm:text-[1.45rem] font-medium tracking-[0.18em] text-[#222222] uppercase">
          Citrine Marbles
        </span>
        <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.28em] text-[#B89B72]">
          Udaipur · Atelier
        </span>
      </span>
    </span>
  );
}
