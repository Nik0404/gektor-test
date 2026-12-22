import { useEffect, useRef } from 'react'
import { DemoBar } from './components/DemoBar'
import { OrderPage } from './components/OrderPage'
import { orderIn } from './domain/scenarios'
import { describeStatus, type OrderStatus } from './domain/status'
import { useStatusFromUrl } from './useStatusFromUrl'

export function App() {
  const [status, goTo] = useStatusFromUrl()
  const statusHeading = useRef<HTMLHeadingElement>(null)
  const order = orderIn(status)
  const { title } = describeStatus(order)

  useEffect(() => {
    document.title = `Заявка № ${order.number}: ${title}`
  }, [order.number, title])

  // После решения покупателя переводим его к новому статусу: он выше кнопок.
  const decide = (next: OrderStatus) => {
    goTo(next)
    requestAnimationFrame(() => {
      statusHeading.current?.focus({ preventScroll: true })
      statusHeading.current?.scrollIntoView({ block: 'center' })
    })
  }

  return (
    <>
      <DemoBar current={status} onSelect={goTo} />
      <OrderPage order={order} statusHeadingRef={statusHeading} onDecision={decide} />
    </>
  )
}
