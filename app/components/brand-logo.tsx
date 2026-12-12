import Image from 'next/image'

type BrandLogoProps = {
  variant?: 'light' | 'dark'
  className?: string
}

/** Brand wordmark image switching cleanly between light and dark storefront surfaces. */
export function BrandLogo({ variant = 'light', className }: BrandLogoProps) {
  const isDark = variant === 'dark'

  return (
    <span className="inline-flex shrink-0 items-center select-none">
  <Image
    src={
      isDark
        ? "/images/brand/aarki-logo-dark (1).webp"
        : "/images/brand/aarki-fashion-logo-final.webp"
    }
    alt="Aarki Fashion Imitation Jewellery"
    width={1000}
    height={400}
    preload={!isDark}
    className={`h-auto w-47.5 sm:w-57.5
      md:w-65 lg:w-65.5 xl:w-60
      object-contain ${className ?? ""}`}
  />
</span>
  )
}
