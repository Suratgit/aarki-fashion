/** Decorative 22K gold diamond-faceted filigree emblem used across storefront loading states. */
function JewelleryEmblem({ compact = false }: { compact?: boolean }) {
  const sizeClass = compact ? 'h-14 w-14' : 'h-24 w-24 sm:h-28 sm:w-28'

  return (
    <div
      aria-hidden="true"
      className={`relative flex shrink-0 items-center justify-center ${sizeClass}`}
    >
      {/* Slowly rotating dotted gold filigree aura */}
      <svg
        viewBox="0 0 120 120"
        fill="none"
        className="aarki-filigree-orbit absolute inset-0 h-full w-full"
      >
        <circle
          cx="60"
          cy="60"
          r="54"
          stroke="#E5C687"
          strokeWidth="1"
          strokeDasharray="3 6"
          strokeOpacity="0.65"
        />
        <circle
          cx="60"
          cy="6"
          r="2.5"
          fill="#F5DFA9"
        />
        <circle
          cx="114"
          cy="60"
          r="2"
          fill="#E5C687"
        />
        <circle
          cx="60"
          cy="114"
          r="2.5"
          fill="#F5DFA9"
        />
        <circle
          cx="6"
          cy="60"
          r="2"
          fill="#E5C687"
        />
      </svg>

      {/* Inner royal ring & hanging Kundan / diamond drop necklace silhouette */}
      <svg
        viewBox="0 0 96 96"
        fill="none"
        className="relative h-[78%] w-[78%] drop-shadow-sm"
      >
        <circle
          cx="48"
          cy="48"
          r="42"
          fill="#3A0A22"
          fillOpacity="0.6"
          stroke="#C59B4F"
          strokeWidth="1.25"
        />

        {/* Delicate collar necklace arc */}
        <path
          d="M23 30C28.5 47 38 55 48 55C58 55 67.5 47 73 30"
          stroke="#F5DFA9"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M28 33C32.5 45.5 40 51.5 48 51.5C56 51.5 63.5 45.5 68 33"
          stroke="#C59B4F"
          strokeWidth="1"
          strokeDasharray="1.5 3.5"
          strokeLinecap="round"
        />

        {/* Pearls along necklace */}
        <circle cx="33" cy="44" r="1.8" fill="#FFF7E2" />
        <circle cx="40" cy="51.5" r="2" fill="#FFF7E2" />
        <circle cx="56" cy="51.5" r="2" fill="#FFF7E2" />
        <circle cx="63" cy="44" r="1.8" fill="#FFF7E2" />

        {/* Central Kundan diamond pendant drop */}
        <path
          d="M48 55L55 64.5L48 76L41 64.5L48 55Z"
          fill="#8B1E2B"
          stroke="#F5DFA9"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M48 59.5L51.8 64.5L48 71L44.2 64.5L48 59.5Z"
          fill="#F5DFA9"
          fillOpacity="0.85"
        />

        {/* Twinkling star sparkles */}
        <path
          d="M48 16L49.3 20.7L54 22L49.3 23.3L48 28L46.7 23.3L42 22L46.7 20.7L48 16Z"
          fill="#FFF3D1"
          className="aarki-gem-sparkle"
        />
        <circle
          cx="26"
          cy="64"
          r="1.4"
          fill="#E5C687"
          className="aarki-gem-sparkle"
        />
        <circle
          cx="70"
          cy="64"
          r="1.4"
          fill="#E5C687"
          className="aarki-gem-sparkle"
        />
      </svg>
    </div>
  )
}

/** Slim animated 22K gold shimmer progress track with diamond end-caps. */
export function JewelleryProgressBar({
  label,
  tone = 'dark',
}: {
  label?: string
  tone?: 'dark' | 'light'
}) {
  const trackBg =
    tone === 'dark'
      ? 'bg-white/15 border-[#E5C687]/35'
      : 'bg-[#EFEAE2] border-[#E5C687]/60'
  const textColor = tone === 'dark' ? 'text-[#F5DFA9]' : 'text-[#8B1E2B]'

  return (
    <div className="w-full max-w-sm">
      {label && (
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-[0.18em] uppercase">
          <span className={textColor}>◆ {label}</span>
          <span className={tone === 'dark' ? 'text-white/75' : 'text-[#78716C]'}>
            Handcrafted Edit
          </span>
        </div>
      )}
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2 w-2 rotate-45 bg-[#E5C687]"
        />
        <div
          className={`relative h-1.5 flex-1 overflow-hidden rounded-full border ${trackBg}`}
        >
          <div
            className="aarki-progress-shimmer absolute inset-y-0 left-0 w-2/5 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #C59B4F 25%, #FFF3D1 55%, #E5C687 80%, transparent 100%)',
            }}
          />
        </div>
        <span
          aria-hidden="true"
          className="h-2 w-2 rotate-45 bg-[#E5C687]"
        />
      </div>
    </div>
  )
}

type JewelleryLoaderProps = {
  variant?: 'hero' | 'section' | 'fullscreen'
  eyebrow?: string
  title?: string
  subtitle?: string
  progressLabel?: string
}

const JEWELLERY_TAGS = [
  'Antique Kemp',
  'Bridal Kundan',
  'Sparkling Zircon',
  '92.5 Silver',
]

/** Luxury jewellery-themed loading banner and progress indicator replacing blank placeholders. */
export function JewelleryLoader({
  variant = 'hero',
  eyebrow = 'Aarki Fashion Atelier',
  title = 'Unveiling Handcrafted Jewellery',
  subtitle = 'Preparing our Antique Kemp, Kundan, Zircon, and 92.5 Hallmarked Silver collections for you.',
  progressLabel = 'Polishing Gold & Gems',
}: JewelleryLoaderProps) {
  if (variant === 'section') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={title}
        className="flex flex-col items-center justify-center rounded-2xl border border-[#E8DFD3] bg-white px-6 py-12 text-center shadow-xs"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-linear-to-br from-[#4D1032] to-[#8B1E2B] shadow-md">
          <JewelleryEmblem compact />
        </div>
        <p className="mt-4 text-[10px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
          {eyebrow}
        </p>
        <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
          {title}
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#57534E] sm:text-sm">
          {subtitle}
        </p>
        <div className="mt-5 flex w-full justify-center">
          <JewelleryProgressBar label={progressLabel} tone="light" />
        </div>
      </div>
    )
  }

  const containerHeight =
    variant === 'fullscreen'
      ? 'min-h-screen'
      : 'min-h-96 sm:min-h-115 lg:min-h-135'

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={title}
      className={`relative flex w-full items-center overflow-hidden bg-linear-to-r from-[#260618] via-[#621139] to-[#2D081D] px-6 py-14 text-white sm:px-10 ${containerHeight}`}
    >
      {/* Subtle gold filigree framing border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-2xl border border-[#E5C687]/25 sm:inset-6"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#E5C687]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-[#8B1E2B]/40 blur-3xl"
      />

      {/* Top edge slim gold progress streak */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-white/10"
      >
        <div
          className="aarki-progress-shimmer h-full w-2/5"
          style={{
            background:
              'linear-gradient(90deg, transparent, #C59B4F, #FFF3D1, #E5C687, transparent)',
          }}
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-8 md:flex-row">
        <div className="max-w-xl text-center md:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/40 bg-white/10 px-3.5 py-1 text-[10px] font-semibold tracking-[0.22em] text-[#F5DFA9] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
            {eyebrow}
          </span>

          <h2 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            {title}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
            {subtitle}
          </p>

          <div className="mt-6 flex justify-center md:justify-start">
            <JewelleryProgressBar label={progressLabel} tone="dark" />
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2 md:justify-start">
            {JEWELLERY_TAGS.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#E5C687]/25 bg-black/20 px-3 py-1 text-[11px] font-medium tracking-wide text-[#F5DFA9]"
              >
                ✦ {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          <JewelleryEmblem />
          <span className="text-[10px] font-semibold tracking-[0.26em] text-[#E5C687] uppercase">
            Curating Showcase
          </span>
        </div>
      </div>
    </div>
  )
}
