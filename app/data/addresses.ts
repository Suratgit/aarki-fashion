export type SavedAddress = {
  id: string
  label: string
  recipientName: string
  phone: string
  addressLine: string
  city: string
  state: string
  pincode: string
  isDefault: boolean
  createdAt: string
}

export type AddressInput = {
  label: string
  recipientName: string
  phone: string
  addressLine: string
  city: string
  state: string
  pincode: string
  isDefault: boolean
}

export type AddressValidationResult =
  | { ok: true; data: AddressInput }
  | { ok: false; error: string }

/** Validates and normalizes user-submitted shipping address fields. */
export function validateAddressInput(raw: Partial<AddressInput>): AddressValidationResult {
  const label = (raw.label ?? 'Home').trim() || 'Home'
  const recipientName = (raw.recipientName ?? '').trim()
  const phone = (raw.phone ?? '').replace(/\D/g, '')
  const addressLine = (raw.addressLine ?? '').trim()
  const city = (raw.city ?? '').trim()
  const state = (raw.state ?? '').trim()
  const pincode = (raw.pincode ?? '').trim()
  const isDefault = Boolean(raw.isDefault)

  if (recipientName.length < 2) {
    return { ok: false, error: 'Recipient full name is required.' }
  }
  if (phone.length !== 10) {
    return { ok: false, error: 'Please enter a valid 10-digit mobile number.' }
  }
  if (addressLine.length < 6) {
    return {
      ok: false,
      error: 'Please enter flat/house no., building, and street address.',
    }
  }
  if (city.length < 2) {
    return { ok: false, error: 'City is required.' }
  }
  if (state.length < 2) {
    return { ok: false, error: 'State is required.' }
  }
  if (!/^\d{6}$/.test(pincode)) {
    return { ok: false, error: 'Please enter a valid 6-digit Indian pincode.' }
  }

  return {
    ok: true,
    data: {
      label: label.slice(0, 32),
      recipientName,
      phone,
      addressLine,
      city,
      state,
      pincode,
      isDefault,
    },
  }
}
