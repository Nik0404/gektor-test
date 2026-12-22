import type { OrderStatus, PaymentStatus } from './status'

/** Позиция в том виде, в каком её отдаёт учётная система (src/data/order.json). */
interface RawItem {
  id: number
  clientName: string
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: string
}

export interface RawOrder {
  number: string
  paymentStatus: string
  payer: Payer
  invoice: { number: string; url: string }
  items: RawItem[]
}

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
}

export interface Invoice {
  number: string
  url: string
}

export interface Offer {
  name: string
  sku: string | null
  unitPriceKopecks: number
  lineTotalKopecks: number
  shippingEta: string | null
}

interface RequestedItem {
  id: number
  clientName: string
  quantity: number
  unit: string
}

export type OfferedItem = RequestedItem & { state: 'offered'; offer: Offer }

/**
 * Позиция без предложения. Поля с ценой у неё нет совсем, поэтому показать
 * «0 ₽» по ошибке нельзя: код с такой попыткой не пройдёт проверку типов.
 */
export type OpenItem = RequestedItem & { state: 'searching' | 'not_found' | 'excluded'; offer: null }

export type OrderItem = OfferedItem | OpenItem

export interface Order {
  number: string
  status: OrderStatus
  payment: PaymentStatus
  payer: Payer
  /** null, пока выставлять счёт не на что. */
  invoice: Invoice | null
  items: OrderItem[]
}

function toItem(raw: RawItem): OrderItem {
  const requested = { id: raw.id, clientName: raw.clientName, quantity: raw.quantity, unit: raw.unit }
  if (raw.status !== 'matched') return { ...requested, state: 'searching', offer: null }

  if (raw.supplierName === null || raw.unitPriceKopecks === null || raw.lineTotalKopecks === null) {
    throw new Error(`Позиция ${raw.id} отмечена как подобранная, но у неё нет товара или цены`)
  }
  return {
    ...requested,
    state: 'offered',
    offer: {
      name: raw.supplierName,
      sku: raw.supplierSku,
      unitPriceKopecks: raw.unitPriceKopecks,
      lineTotalKopecks: raw.lineTotalKopecks,
      shippingEta: raw.shippingEta,
    },
  }
}

/** Переводит данные учётной системы в модель кабинета. */
export function toOrder(raw: RawOrder): Order {
  return {
    number: raw.number,
    status: 'matching',
    payment: raw.paymentStatus === 'paid' ? 'paid' : 'unpaid',
    payer: raw.payer,
    invoice: { number: raw.invoice.number, url: raw.invoice.url },
    items: raw.items.map(toItem),
  }
}

export const isOffered = (item: OrderItem): item is OfferedItem => item.state === 'offered'
export const isOpen = (item: OrderItem): item is OpenItem => item.state !== 'offered'

/** Состав согласован: позиции и сумма больше не меняются. */
export const isFinal = (order: Order) => order.status === 'approved' || order.status === 'preparing'

/** Сумма только по позициям с ценой, в копейках. */
export function totalKopecks(order: Order): number {
  return order.items.filter(isOffered).reduce((sum, item) => sum + item.offer.lineTotalKopecks, 0)
}

/** Сроки отгрузки и число позиций с каждым из них. */
export function shippingGroups(order: Order): { eta: string; count: number }[] {
  const groups = new Map<string, number>()
  for (const { offer } of order.items.filter(isOffered)) {
    if (offer.shippingEta) groups.set(offer.shippingEta, (groups.get(offer.shippingEta) ?? 0) + 1)
  }
  return [...groups].map(([eta, count]) => ({ eta, count }))
}
