export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <img
      data-image-slot="brand.logo.horizontal"
      src="/assets/brand/citrinemarbles-logo-concept-c-cm-horizontal.png"
      alt="Citrinemarbles logo with Udaipur arch and CM monogram"
      className={`brand-logo ${className}`.trim()}
      width={3456}
      height={1280}
      loading="eager"
    />
  );
}
