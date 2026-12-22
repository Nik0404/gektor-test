import type { Ref } from 'react'
import type { Order } from '../domain/order'
import type { OrderStatus } from '../domain/status'
import { ItemsTable } from './ItemsTable'
import { PayerDetails } from './PayerDetails'
import { StatusPanel } from './StatusPanel'
import { Summary } from './Summary'

interface Props {
  order: Order
  statusHeadingRef?: Ref<HTMLHeadingElement>
  onDecision: (next: OrderStatus) => void
}

export function OrderPage({ order, statusHeadingRef, onDecision }: Props) {
  return (
    <div className="page">
      <header className="page__header">
        <h1>Заявка № {order.number}</h1>
        <p>{order.payer.name}</p>
      </header>
      <main>
        <StatusPanel order={order} headingRef={statusHeadingRef} onDecision={onDecision} />
        <Summary order={order} />
        <ItemsTable order={order} />
        <PayerDetails payer={order.payer} />
      </main>
      <footer className="page__footer">
        Учебный прототип. Реквизиты и счёт вымышлены, оплачивать их нельзя.
      </footer>
    </div>
  )
}
