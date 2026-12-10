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
            ? '/images/brand/aarki-logo-dark.webp'
            : '/images/brand/aarki-logo-cropped.webp'
        }
        alt="Aarki Fashion Imitation Jewellery"
        width={1200}
        height={292}
        unoptimized
        preload={!isDark}
        className={`h-10 w-auto object-contain sm:h-13 md:h-14 lg:h-16 xl:h-17.5 ${className ?? ''}`}
      />
    </span>
  )
}
