import rawOrder from '../data/order.json'
import { toOrder, type OpenItem, type Order, type OrderItem } from './order'
import type { OrderStatus } from './status'

/** Исходные данные задания: 9 позиций подобраны, одна в работе. */
export const baseOrder = toOrder(rawOrder)

const withoutOffer = (item: OrderItem, state: OpenItem['state']): OpenItem => ({
  id: item.id,
  clientName: item.clientName,
  quantity: item.quantity,
  unit: item.unit,
  state,
  offer: null,
})

const setOpenItems = (state: OpenItem['state']): OrderItem[] =>
  baseOrder.items.map((item) => (item.state === 'offered' ? item : withoutOffer(item, state)))

/**
 * Демо-состояния получаем из тех же данных. Цену для неподобранной позиции
 * не придумываем, поэтому итог во всех состояниях совпадает со счётом.
 */
export function orderIn(status: OrderStatus): Order {
  switch (status) {
    case 'received':
      return { ...baseOrder, status, invoice: null, items: baseOrder.items.map((i) => withoutOffer(i, 'searching')) }
    case 'matching':
      return { ...baseOrder, status }
    case 'decision':
      return { ...baseOrder, status, items: setOpenItems('not_found') }
    case 'approved':
      return { ...baseOrder, status, items: setOpenItems('excluded') }
    case 'preparing':
      return { ...baseOrder, status, payment: 'paid', items: setOpenItems('excluded') }
  }
}
