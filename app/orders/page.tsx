import type { Metadata } from 'next'
import { OrdersView } from '@/app/components/orders-view'

export const metadata: Metadata = {
  title: 'Placed Orders',
  description:
    'View your Aarki Fashion placed orders, delivery details, and reorder favourite jewellery pieces.',
}

export default function OrdersPage() {
  return <OrdersView />
}
