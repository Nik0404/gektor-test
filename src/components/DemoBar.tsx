import type { MouseEvent } from 'react'
import { ORDER_STATUSES, type OrderStatus } from '../domain/status'
import { statusHref } from '../useStatusFromUrl'

const LABELS: Record<OrderStatus, string> = {
  received: 'Получена',
  matching: 'Идёт подбор',
  decision: 'Нужно решение',
  approved: 'Ждём оплату',
  preparing: 'Готовим к отгрузке',
}

interface Props {
  current: OrderStatus
  onSelect: (status: OrderStatus) => void
}

/** Панель проверяющего. Настоящий покупатель её не увидит. */
export function DemoBar({ current, onSelect }: Props) {
  const select = (event: MouseEvent, status: OrderStatus) => {
    // Ctrl, Cmd, Shift и средняя кнопка открывают ссылку как обычно.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    onSelect(status)
  }

  return (
    <nav className="demo" aria-label="Демонстрация состояний заявки">
      <div className="demo__inner">
        <p className="demo__title">Демо: выберите состояние заявки</p>
        <ul className="demo__list">
          {ORDER_STATUSES.map((status) => (
            <li key={status}>
              <a
                href={statusHref(status)}
                aria-current={status === current ? 'true' : undefined}
                onClick={(event) => select(event, status)}
              >
                {LABELS[status]}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
