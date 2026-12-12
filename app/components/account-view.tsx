'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'
import { logoutAction } from '@/app/actions'
import type { AddressInput, SavedAddress } from '@/app/data/addresses'
import { notifyAuthChanged, useAuthUser } from '@/app/hooks/use-auth-user'
import { useAddresses } from './addresses-provider'
import { useOrders } from './orders-provider'
import { StorefrontFooter } from './storefront-footer'
import { StorefrontHeader } from './storefront-header'
import { useWishlist } from './wishlist-provider'

const ADDRESS_LABELS = ['Home', 'Work', 'Other'] as const

const EMPTY_FORM: AddressInput = {
  label: 'Home',
  recipientName: '',
  phone: '',
  addressLine: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: false,
}

/** Boutique member account view featuring profile overview and saved shipping addresses. */
export function AccountView() {
  const router = useRouter()
  const { user, setUser } = useAuthUser()
  const {
    addresses,
    storageMode,
    isLoading,
    addAddress,
    updateAddress,
    setDefaultAddress,
    deleteAddress,
  } = useAddresses()
  const { orderCount } = useOrders()
  const { wishlistCount, openWishlist } = useWishlist()

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formState, setFormState] = useState<AddressInput>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [isLoggingOut, startLogout] = useTransition()

  const openCreateForm = () => {
    setEditingId(null)
    setFormState({
      ...EMPTY_FORM,
      recipientName: user?.fullName || user?.username || '',
      isDefault: addresses.length === 0,
    })
    setFormError(null)
    setStatusMessage(null)
    setIsFormOpen(true)
  }

  const openEditForm = (addr: SavedAddress) => {
    setEditingId(addr.id)
    setFormState({
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      addressLine: addr.addressLine,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    })
    setFormError(null)
    setStatusMessage(null)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditingId(null)
    setFormError(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setStatusMessage(null)
    setIsSaving(true)

    const result = editingId
      ? await updateAddress(editingId, formState)
      : await addAddress(formState)

    setIsSaving(false)

    if (!result.ok) {
      setFormError(result.error)
      return
    }

    setStatusMessage(
      editingId
        ? 'Address updated successfully.'
        : 'New address saved to your account.'
    )
    closeForm()
  }

  const handleSetDefault = async (id: string) => {
    setBusyId(id)
    setStatusMessage(null)
    const result = await setDefaultAddress(id)
    setBusyId(null)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    setStatusMessage('Default shipping address updated.')
  }

  const handleDelete = async (id: string) => {
    setBusyId(id)
    setStatusMessage(null)
    const result = await deleteAddress(id)
    setBusyId(null)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    if (editingId === id) {
      closeForm()
    }
    setStatusMessage('Address removed.')
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#FAF7F2] text-[#1C1917]">
      <StorefrontHeader activeRoute="login" />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-[#EFEAE2] bg-white">
          <nav
            aria-label="Breadcrumb"
            className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 text-xs text-[#78716C] sm:px-6"
          >
            <Link href="/" className="hover:text-[#8B1E2B]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#1C1917]">My Account</span>
          </nav>
        </div>

        {/* Hero Banner */}
        <section className="relative overflow-hidden bg-linear-to-r from-[#2D081D] via-[#681242] to-[#3B0B24] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-[#C59B4F]/25 sm:inset-5"
          />

          <div className="relative mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-10 sm:flex-row sm:items-end sm:px-6 sm:py-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E5C687]/40 bg-white/10 px-3.5 py-1 text-[10px] font-semibold tracking-[0.22em] text-[#F5DFA9] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5C687]" />
                {user ? `Member · ${user.username}` : 'Guest Account'}
              </span>
              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
                My Account &amp; Saved Addresses
              </h1>
              <p className="mt-1.5 text-xs text-white/80 sm:text-sm">
                Manage your delivery addresses for faster checkout across
                Aarki Fashion.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/orders"
                className="rounded-lg border border-white/35 bg-white/10 px-4 py-2 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-white/20"
              >
                Placed Orders ({orderCount})
              </Link>
              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-lg bg-[#E5C687] px-4 py-2 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase transition hover:bg-[#F1D8A4]"
              >
                + Add Address
              </button>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="grid items-start gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            {/* Left: Profile Overview */}
            <aside className="space-y-5">
              {user ? (
                <div className="rounded-2xl border border-[#E8DFD3] bg-white p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
                        Profile Details
                      </p>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
                        {user.fullName || user.username}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#57534E]">
                        @{user.username}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        storageMode === 'database'
                          ? 'bg-[#ECFDF3] text-[#166534] ring-1 ring-[#BBF7D0]'
                          : 'bg-[#FAF7F2] text-[#57534E] ring-1 ring-[#E8DFD3]'
                      }`}
                    >
                      {storageMode === 'database' ? 'Cloud Synced' : 'Saved Locally'}
                    </span>
                  </div>

                  {user.email && (
                    <p className="mt-3 rounded-lg border border-[#EFEAE2] bg-[#FAF7F2] px-3.5 py-2 text-xs text-[#44403C]">
                      <span className="font-semibold text-[#1C1917]">Email: </span>
                      {user.email}
                    </p>
                  )}

                  <div className="mt-5 space-y-2 border-t border-[#EFEAE2] pt-4 text-xs">
                    <Link
                      href="/orders"
                      className="flex items-center justify-between rounded-lg px-3 py-2 font-medium text-[#292524] transition hover:bg-[#FAF7F2] hover:text-[#8B1E2B]"
                    >
                      <span>Placed Orders</span>
                      <span className="font-semibold text-[#8B1E2B]">
                        {orderCount} →
                      </span>
                    </Link>

                    <button
                      type="button"
                      onClick={openWishlist}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left font-medium text-[#292524] transition hover:bg-[#FAF7F2] hover:text-[#8B1E2B]"
                    >
                      <span>Saved Wishlist</span>
                      <span className="font-semibold text-[#8B1E2B]">
                        {wishlistCount} →
                      </span>
                    </button>

                    <Link
                      href="/collections/all?sort_by=created-descending"
                      className="flex items-center justify-between rounded-lg px-3 py-2 font-medium text-[#292524] transition hover:bg-[#FAF7F2] hover:text-[#8B1E2B]"
                    >
                      <span>Browse Jewellery</span>
                      <span>→</span>
                    </Link>
                  </div>

                  <button
                    type="button"
                    disabled={isLoggingOut}
                    onClick={() => {
                      startLogout(async () => {
                        await logoutAction()
                        setUser(null)
                        notifyAuthChanged(null)
                        router.refresh()
                      })
                    }}
                    className="mt-5 w-full rounded-lg border border-[#DDD3C5] bg-white px-4 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#8B1E2B] uppercase transition hover:border-[#8B1E2B] hover:bg-[#FDF3F4] disabled:opacity-60"
                  >
                    {isLoggingOut ? 'Signing out...' : 'Sign Out'}
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E8DFD3] bg-white p-6">
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-[#8B1E2B] uppercase">
                    Member Sync
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
                    Sign In for Account Sync
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                    Addresses saved right now are stored on this browser. Sign
                    in or register to save addresses directly to your Aarki
                    Fashion account.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Link
                      href="/login"
                      className="rounded-lg bg-[#8B1E2B] px-4 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-[#6E1520]"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      className="rounded-lg border border-[#DDD3C5] bg-[#FAF7F2] px-4 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#1C1917] uppercase transition hover:border-[#8B1E2B] hover:text-[#8B1E2B]"
                    >
                      Register
                    </Link>
                  </div>
                </div>
              )}
            </aside>

            {/* Right: Address Book & Form */}
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8B1E2B] uppercase">
                    Shipping Book
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                    Saved Delivery Addresses ({addresses.length})
                  </h2>
                </div>

                {!isFormOpen && (
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="rounded-lg border border-[#8B1E2B] bg-white px-4 py-2 text-xs font-semibold tracking-[0.12em] text-[#8B1E2B] uppercase transition hover:bg-[#8B1E2B] hover:text-white"
                  >
                    + Add New Address
                  </button>
                )}
              </div>

              {statusMessage && (
                <p
                  role="status"
                  className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] px-4 py-3 text-xs font-medium text-[#166534]"
                >
                  {statusMessage}
                </p>
              )}

              {formError && !isFormOpen && (
                <p className="rounded-xl border border-[#FECACA] bg-[#FDF3F4] px-4 py-3 text-xs font-medium text-[#8B1E2B]">
                  {formError}
                </p>
              )}

              {/* Add / Edit Address Form */}
              {isFormOpen && (
                <form
                  onSubmit={handleSubmit}
                  className="rounded-2xl border border-[#C59B4F] bg-white p-6 shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-[#EFEAE2] pb-3.5">
                    <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                      {editingId ? 'Edit Saved Address' : 'Add New Address'}
                    </h3>
                    <button
                      type="button"
                      onClick={closeForm}
                      className="text-xs font-medium text-[#78716C] hover:text-[#8B1E2B]"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="mt-4 space-y-4">
                    {/* Label selector */}
                    <div>
                      <span className="mb-1.5 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase">
                        Address Type
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {ADDRESS_LABELS.map((option) => {
                          const active = formState.label === option
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() =>
                                setFormState((prev) => ({
                                  ...prev,
                                  label: option,
                                }))
                              }
                              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                                active
                                  ? 'bg-[#8B1E2B] text-white'
                                  : 'border border-[#DDD3C5] bg-[#FAF7F2] text-[#44403C] hover:border-[#8B1E2B]'
                              }`}
                            >
                              {option}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="addr-recipient"
                          className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                        >
                          Recipient Name
                        </label>
                        <input
                          id="addr-recipient"
                          type="text"
                          required
                          value={formState.recipientName}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              recipientName: e.target.value,
                            }))
                          }
                          placeholder="e.g. Ananya Sharma"
                          className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="addr-phone"
                          className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                        >
                          Mobile Number
                        </label>
                        <input
                          id="addr-phone"
                          type="tel"
                          required
                          maxLength={10}
                          value={formState.phone}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              phone: e.target.value,
                            }))
                          }
                          placeholder="10-digit mobile number"
                          className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="addr-line"
                        className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                      >
                        Flat / House No., Building &amp; Street
                      </label>
                      <textarea
                        id="addr-line"
                        rows={2}
                        required
                        value={formState.addressLine}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            addressLine: e.target.value,
                          }))
                        }
                        placeholder="e.g. E-302, Shreepad Antillia, Near Raj Corner, L.P. Savani Road"
                        className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="addr-city"
                          className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                        >
                          City
                        </label>
                        <input
                          id="addr-city"
                          type="text"
                          required
                          value={formState.city}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              city: e.target.value,
                            }))
                          }
                          placeholder="Surat"
                          className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="addr-state"
                          className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                        >
                          State
                        </label>
                        <input
                          id="addr-state"
                          type="text"
                          required
                          value={formState.state}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              state: e.target.value,
                            }))
                          }
                          placeholder="Gujarat"
                          className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="addr-pincode"
                          className="mb-1 block text-[11px] font-semibold tracking-[0.12em] text-[#44403C] uppercase"
                        >
                          Pincode
                        </label>
                        <input
                          id="addr-pincode"
                          type="text"
                          inputMode="numeric"
                          required
                          maxLength={6}
                          value={formState.pincode}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              pincode: e.target.value,
                            }))
                          }
                          placeholder="395009"
                          className="w-full rounded-lg border border-[#DDD3C5] bg-[#FAF9F7] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#8B1E2B] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#44403C]">
                      <input
                        type="checkbox"
                        checked={formState.isDefault}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            isDefault: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-[#D6CCBF] accent-[#8B1E2B]"
                      />
                      <span>Make this my default shipping address</span>
                    </label>

                    {formError && (
                      <p className="rounded-lg bg-[#FDF3F4] px-3.5 py-2 text-xs font-medium text-[#8B1E2B]">
                        {formError}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="rounded-lg bg-[#8B1E2B] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-[#6E1520] disabled:opacity-60"
                      >
                        {isSaving
                          ? 'Saving...'
                          : editingId
                            ? 'Update Address'
                            : 'Save Address'}
                      </button>
                      <button
                        type="button"
                        onClick={closeForm}
                        className="rounded-lg border border-[#DDD3C5] bg-white px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#44403C] uppercase transition hover:border-[#8B1E2B]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Saved Address Cards */}
              {isLoading ? (
                <div className="rounded-2xl border border-[#E8DFD3] bg-white p-8 text-center text-xs text-[#78716C]">
                  Loading your saved addresses...
                </div>
              ) : addresses.length === 0 && !isFormOpen ? (
                <div className="rounded-2xl border border-[#E8DFD3] bg-white px-6 py-12 text-center">
                  <p className="font-serif text-2xl font-semibold text-[#1C1917]">
                    No saved addresses yet
                  </p>
                  <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#78716C]">
                    Save your home or office delivery address once and pre-fill
                    checkout in one click.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="mt-5 rounded-lg bg-[#8B1E2B] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase transition hover:bg-[#6E1520]"
                  >
                    + Add Your First Address
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {addresses.map((addr) => {
                    const isBusy = busyId === addr.id
                    return (
                      <article
                        key={addr.id}
                        className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition ${
                          addr.isDefault
                            ? 'border-[#C59B4F] shadow-xs'
                            : 'border-[#E8DFD3] hover:border-[#C59B4F]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full border border-[#E8DFD3] bg-[#FAF7F2] px-3 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#57534E] uppercase">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="rounded-full bg-[#FDF3F4] px-2.5 py-0.5 text-[10px] font-semibold text-[#8B1E2B]">
                                Default
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 font-serif text-lg font-semibold text-[#1C1917]">
                            {addr.recipientName}
                          </h3>
                          <p className="text-xs font-medium text-[#57534E]">
                            +91 {addr.phone}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-[#44403C]">
                            {addr.addressLine}
                            <br />
                            {addr.city}, {addr.state} — {addr.pincode}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#F0EAE2] pt-3 text-xs">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditForm(addr)}
                            className="font-semibold text-[#1C1917] hover:text-[#8B1E2B] disabled:opacity-50"
                          >
                            Edit
                          </button>

                          {!addr.isDefault && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSetDefault(addr.id)}
                              className="font-semibold text-[#8B1E2B] hover:underline disabled:opacity-50"
                            >
                              Set Default
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(addr.id)}
                            className="ml-auto font-medium text-[#78716C] hover:text-[#8B1E2B] disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <StorefrontFooter />
    </div>
  )
}
