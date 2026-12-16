import Image from "next/image";

export default function BrandLogo({ onNavy = false }: { onNavy?: boolean }) {
  return (
    <Image
      className={onNavy ? "brand-logo brand-logo-on-navy" : "brand-logo"}
      src={
        onNavy
          ? "/brand/btt-logo-horizontal-dark.svg"
          : "/brand/btt-logo-horizontal.svg"
      }
      alt="Build The Twin, Digital Banking System"
      width={467}
      height={172}
      unoptimized
    />
  );
}
