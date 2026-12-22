import { formatEta, formatMoney, formatName, positions, positionsDative } from '../domain/format'
import { isFinal, isOffered, isOpen, totalKopecks, type Offer, type OpenItem, type Order } from '../domain/order'

function OfferCells({ offer }: { offer: Offer }) {
  return (
    <>
      <td role="cell" className="items__offer">
        {formatName(offer.name)}
        {offer.sku && <span className="items__sku">Артикул {offer.sku}</span>}
      </td>
      <td role="cell" className="items__price" data-label="Цена">
        {formatMoney(offer.unitPriceKopecks)}
      </td>
      <td role="cell" className="items__sum" data-label="Сумма">
        {formatMoney(offer.lineTotalKopecks)}
      </td>
      <td role="cell" className="items__eta" data-label="Отгрузка">
        {offer.shippingEta ? formatEta(offer.shippingEta) : 'Срок уточняем'}
      </td>
    </>
  )
}

const OPEN_TEXT: Record<OpenItem['state'], { title: string; text: string }> = {
  searching: { title: 'Подбираем товар', text: 'Цена и срок появятся здесь. В итог позиция пока не входит.' },
  not_found: { title: 'Поставщика пока не нашли', text: 'Решите, продолжать ли заказ без этой позиции. В итог она не входит.' },
  excluded: { title: 'Не входит в заказ', text: 'Вы решили продолжить без этой позиции.' },
}

function OpenCell({ item, notStarted }: { item: OpenItem; notStarted: boolean }) {
  if (notStarted) {
    return (
      <td role="cell" colSpan={4} className="items__open items__open--queued">
        Ждёт подбора
      </td>
    )
  }
  const { title, text } = OPEN_TEXT[item.state]
  return (
    <td role="cell" colSpan={4} className={`items__open items__open--${item.state}`}>
      <div>
        <b>{title}</b>
        <span>{text}</span>
      </div>
    </td>
  )
}

export function ItemsTable({ order }: { order: Order }) {
  const offered = order.items.filter(isOffered).length
  const open = order.items.filter(isOpen).length

  // Явные role нужны, потому что на телефоне строки становятся карточками
  // и браузер перестаёт считать их таблицей.
  return (
    <section className="items" aria-labelledby="items-title">
      <h2 id="items-title">Товары</h2>
      <table role="table">
        <thead role="rowgroup">
          <tr role="row" className="items__sides">
            <th role="columnheader" scope="colgroup" colSpan={3}>
              Вы просили
            </th>
            <th role="columnheader" scope="colgroup" colSpan={4}>
              Мы предлагаем
            </th>
          </tr>
          <tr role="row">
            <th role="columnheader" scope="col">№</th>
            <th role="columnheader" scope="col">Товар в заявке</th>
            <th role="columnheader" scope="col" className="is-number">Кол-во</th>
            <th role="columnheader" scope="col">Товар поставщика</th>
            <th role="columnheader" scope="col" className="is-number">Цена</th>
            <th role="columnheader" scope="col" className="is-number">Сумма</th>
            <th role="columnheader" scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {order.items.map((item) => (
            <tr role="row" key={item.id} className={`items__row items__row--${item.state}`}>
              <td role="cell" className="items__id">{item.id}</td>
              <th role="rowheader" scope="row" className="items__client">{formatName(item.clientName)}</th>
              <td role="cell" className="items__quantity">
                {item.quantity} {item.unit}
              </td>
              {item.state === 'offered' ? (
                <OfferCells offer={item.offer} />
              ) : (
                <OpenCell item={item} notStarted={order.status === 'received'} />
              )}
            </tr>
          ))}
        </tbody>
        {offered > 0 && (
          <tfoot role="rowgroup">
            <tr role="row">
              <th role="rowheader" scope="row" colSpan={5}>
                Итого по {positionsDative(offered)}
                {open > 0 && (
                  <span>
                    {isFinal(order) ? 'Не входит в заказ' : 'Пока без цены и не входит в итог'}: {positions(open)}
                  </span>
                )}
              </th>
              <td role="cell" className="items__total">{formatMoney(totalKopecks(order))}</td>
              <td role="cell" className="items__spacer" />
            </tr>
          </tfoot>
        )}
      </table>
    </section>
  )
}
