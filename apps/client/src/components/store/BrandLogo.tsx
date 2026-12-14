export function BrandLogo({ className = "", compactMobile = false }: { className?: string; compactMobile?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 select-none max-w-full ${className}`.trim()}>
      <img
        src="/assets/brand/citrinemarbles-logo-concept-c-cm-icon.png"
        alt=""
        aria-hidden="true"
        className={`${compactMobile ? "h-6 w-6 sm:h-8 sm:w-8" : "h-8 w-8"} shrink-0 rounded-full border border-[#B89B72]/35 object-cover bg-[#F8F5F0]`}
        width={64}
        height={64}
        loading="eager"
      />
      <span className="flex flex-col leading-none text-left min-w-0">
        <span
          className={`font-display font-medium uppercase text-[#222222] whitespace-nowrap ${
            compactMobile
              ? "text-[0.95rem] tracking-[0.12em] sm:text-[1.45rem] sm:tracking-[0.18em]"
              : "text-[1.2rem] tracking-[0.16em] sm:text-[1.45rem] sm:tracking-[0.18em]"
          }`}
        >
          Citrine Marbles
        </span>
        <span
          className={`mt-0.5 sm:mt-1 font-medium uppercase text-[#B89B72] whitespace-nowrap ${
            compactMobile
              ? "text-[8px] tracking-[0.2em] sm:text-[9px] sm:tracking-[0.28em]"
              : "text-[9px] tracking-[0.28em]"
          }`}
        >
          Udaipur · Atelier
        </span>
      </span>
    </span>
  );
}
