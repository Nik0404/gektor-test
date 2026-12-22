import { formatMoney, positions, positionsDative } from './format'
import { isOffered, isOpen, totalKopecks, type Order } from './order'

/** Обработка заявки. Оплата живёт отдельно, в PaymentStatus. */
export const ORDER_STATUSES = ['received', 'matching', 'decision', 'approved', 'preparing'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export type PaymentStatus = 'unpaid' | 'paid'

export interface StatusView {
  title: string
  lead: string
  next: string
  /** Что нужно от покупателя прямо сейчас. */
  action: { needed: boolean; title: string; text?: string }
}

/** «позиция 10 „Тройник…“» для одной позиции или «3 позиции» для нескольких. */
function openItemsLabel(order: Order): string {
  const open = order.items.filter(isOpen)
  const [first] = open
  return first && open.length === 1 ? `позиция ${first.id} «${first.clientName}»` : positions(open.length)
}

export function describeStatus(order: Order): StatusView {
  const offered = order.items.filter(isOffered).length
  const total = order.items.length
  const sum = formatMoney(totalKopecks(order))
  const open = openItemsLabel(order)

  switch (order.status) {
    case 'received':
      return {
        title: 'Заявка получена',
        lead: `В ней ${positions(total)}. Скоро начнём подбирать товары у поставщиков.`,
        next: 'По каждой позиции появятся товар, цена и срок отгрузки.',
        action: { needed: false, title: 'От вас сейчас ничего не нужно' },
      }
    case 'matching':
      return {
        title: `Подбираем товары: готово ${offered} из ${total}`,
        lead: `Цены и сроки по ${positionsDative(offered)} уже известны. Ещё в работе ${open}.`,
        next: 'Закончим подбор и попросим вас подтвердить состав заказа.',
        action: {
          needed: false,
          title: 'От вас сейчас ничего не нужно',
          text: 'Платить пока рано: состав заказа и сумма ещё могут измениться.',
        },
      }
    case 'decision':
      return {
        title: 'Нужно ваше решение',
        lead: `Пока не нашли поставщика: ${open}. Остальные ${positions(offered)} готовы.`,
        next: 'После вашего ответа закрепим состав заказа и сумму или продолжим поиск.',
        action: {
          needed: true,
          title: 'Продолжить заказ без этой позиции?',
          text: `Сумма заказа останется ${sum}. Если товар вам необходим, мы поищем ещё.`,
        },
      }
    case 'approved':
      return {
        title: 'Состав согласован, ждём оплату',
        lead: `В заказе ${positions(offered)}, сумма ${sum} больше не изменится. Не вошла ${open}.`,
        next: 'Когда оплата поступит, начнём готовить товары к отгрузке.',
        action: {
          needed: true,
          title: `Оплатите счёт на ${sum}`,
          text: 'Скачайте его ниже. Срок отгрузки считаем со дня оплаты.',
        },
      }
    case 'preparing':
      return {
        title: 'Готовим заказ к отгрузке',
        lead: `Оплата ${sum} получена. Собираем ${positions(offered)}.`,
        next: 'Отгрузим товары в сроки, указанные у каждой позиции.',
        action: { needed: false, title: 'От вас сейчас ничего не нужно' },
      }
  }
}

export interface PaymentView {
  label: string
  text: string
  tone: 'calm' | 'due' | 'paid'
}

/** Одна и та же отметка «не оплачено» значит разное до и после согласования состава. */
export function describePayment(order: Order): PaymentView {
  if (order.payment === 'paid') {
    return { label: 'Оплачено', text: 'Деньги получены, доплачивать не нужно.', tone: 'paid' }
  }
  if (order.status === 'approved') {
    return { label: 'Ждём оплату', text: 'Счёт ещё не оплачен. Состав и сумма окончательные.', tone: 'due' }
  }
  const text = order.invoice
    ? 'Счёт не оплачен, и это нормально: сначала согласуем состав.'
    : 'Попросим оплатить, когда согласуем состав и сумму.'
  return { label: 'Пока не нужна', text, tone: 'calm' }
}

export interface Step {
  label: string
  state: 'done' | 'current' | 'next'
  hint: string
  /** Заполнение участка от 0 до 1. */
  fill: number
}

const STEP_LABELS = ['Получили заявку', 'Подбираем товары', 'Согласуем состав', 'Готовим к отгрузке']

export function describeSteps(order: Order): Step[] {
  const offeredShare = order.items.filter(isOffered).length / order.items.length
  const current: Record<OrderStatus, { index: number; hint: string; fill: number }> = {
    received: { index: 0, hint: 'Сейчас', fill: 0.5 },
    matching: { index: 1, hint: 'Сейчас', fill: offeredShare },
    decision: { index: 2, hint: 'Ждём ваш ответ', fill: 0.5 },
    // Обработка стоит и ждёт оплату: текущего этапа нет, последний ещё не начат.
    approved: { index: 3, hint: 'Начнём после оплаты', fill: 0 },
    preparing: { index: 3, hint: 'Сейчас', fill: 0.5 },
  }
  const now = current[order.status]

  return STEP_LABELS.map((label, index) => {
    if (index < now.index) return { label, state: 'done', hint: 'Готово', fill: 1 }
    if (index > now.index) return { label, state: 'next', hint: 'Дальше', fill: 0 }
    return { label, state: order.status === 'approved' ? 'next' : 'current', hint: now.hint, fill: now.fill }
  })
}
