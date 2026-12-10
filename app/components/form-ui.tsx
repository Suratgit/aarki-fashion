/** Shared styling tokens and status banners for boutique auth forms. */

export const authInputClassName =
  'w-full rounded-lg border border-[#DDD3C5] bg-[#FCFBF9] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition focus:border-[#8B1E2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8B1E2B]/15'

export const primaryButtonClassName =
  'flex w-full items-center justify-center rounded-lg bg-[#8B1E2B] px-5 py-3 text-xs font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-[#6E1520] disabled:cursor-not-allowed disabled:opacity-60'

export const secondaryButtonClassName =
  'flex w-full items-center justify-center rounded-lg border border-[#D6CCBF] bg-white px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]'

export function FormErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-[#F0C8CC] bg-[#FDF3F4] px-3.5 py-2.5 text-xs font-medium text-[#8B1E2B]"
    >
      {message}
    </div>
  )
}
