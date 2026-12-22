import { formatEta, formatMoney, positions } from '../domain/format'
import { isFinal, isOffered, isOpen, shippingGroups, totalKopecks, type Order } from '../domain/order'
import { describePayment } from '../domain/status'

/** Ссылка из данных начинается с «/», а сайт может лежать в подпапке. */
const publicUrl = (url: string) => import.meta.env.BASE_URL + url.replace(/^\//, '')

function TotalNote({ order }: { order: Order }) {
  const open = order.items.filter(isOpen)
  const [first] = open
  if (!first) return null

  const name = open.length === 1 ? `Позиция ${first.id} «${first.clientName}»` : positions(open.length)
  if (isFinal(order)) {
    return <p>Сумма окончательная. {name} в заказ не входит.</p>
  }
  return (
    <p>
      <b>Сумма предварительная.</b> {name} ещё без цены и в итог не входит. Если товар найдётся, сумма вырастет.
    </p>
  )
}

function InvoiceBlock({ order }: { order: Order }) {
  const { invoice } = order
  if (!invoice) {
    return (
      <>
        <p className="summary__value summary__value--muted">Ещё не готов</p>
        <p>Счёт появится здесь, когда подберём товары и узнаем цены.</p>
      </>
    )
  }
  return (
    <>
      <p className="summary__value">№ {invoice.number}</p>
      <p>
        На {formatMoney(totalKopecks(order))}, {positions(order.items.filter(isOffered).length)}.
        Счёт учебный.
      </p>
      <a
        className={order.status === 'approved' ? 'button button--dark' : 'button button--outline'}
        href={publicUrl(invoice.url)}
        download={`Счёт ${invoice.number}.pdf`}
      >
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path d="M10 3v9m-4-4 4 4 4-4M4 16.5h12" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        Скачать счёт, PDF
      </a>
    </>
  )
}

export function Summary({ order }: { order: Order }) {
  const offered = order.items.filter(isOffered).length
  const payment = describePayment(order)
  const shipping = shippingGroups(order)

  return (
    <div className="summary">
      <section>
        <h2>{isFinal(order) || offered === 0 ? 'Сумма заказа' : `Итого по ${offered} из ${order.items.length} позиций`}</h2>
        {offered === 0 ? (
          <>
            <p className="summary__value summary__value--muted">Пока не известна</p>
            <p>Посчитаем, когда у позиций появятся цены.</p>
          </>
        ) : (
          <>
            <p className="summary__value summary__value--total">{formatMoney(totalKopecks(order))}</p>
            <TotalNote order={order} />
          </>
        )}
      </section>

      <section>
        <h2>Счёт</h2>
        <InvoiceBlock order={order} />
      </section>

      <section>
        <h2>Оплата</h2>
        <p className={`summary__value summary__value--${payment.tone}`}>{payment.label}</p>
        <p>{payment.text}</p>
        {shipping.length > 0 && (
          <dl className="summary__shipping">
            <dt>Срок отгрузки</dt>
            {shipping.map(({ eta, count }) => (
              <dd key={eta}>
                {positions(count)}: {formatEta(eta)}
              </dd>
            ))}
          </dl>
        )}
      </section>
    </div>
  )
}
