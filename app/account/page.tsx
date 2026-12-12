import type { Metadata } from 'next'
import { AccountView } from '@/app/components/account-view'

export const metadata: Metadata = {
  title: 'My Account',
  description:
    'Manage your Aarki Fashion profile and saved delivery addresses for faster checkout.',
}

export default function AccountPage() {
  return <AccountView />
}
