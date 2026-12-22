import { existsSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OrderPage } from './components/OrderPage'
import rawOrder from './data/order.json'
import { formatEta, formatMoney, formatName, positions } from './domain/format'
import { isOffered, isOpen, toOrder, totalKopecks } from './domain/order'
import { orderIn } from './domain/scenarios'
import { describePayment, describeStatus, describeSteps, ORDER_STATUSES, type OrderStatus } from './domain/status'
import { parseStatus } from './useStatusFromUrl'

/** Текст страницы без разметки, неразрывные пробелы заменены обычными. */
const pageText = (status: OrderStatus) =>
  renderToStaticMarkup(<OrderPage order={orderIn(status)} onDecision={() => {}} />)
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\s\u00a0\u202f]+/g, ' ')

describe('учебные данные', () => {
  it('сумма каждой строки равна цене, умноженной на количество', () => {
    for (const item of orderIn('matching').items.filter(isOffered)) {
      expect(item.offer.lineTotalKopecks, `позиция ${item.id}`).toBe(item.quantity * item.offer.unitPriceKopecks)
    }
  })

  it('итог и счётчики совпадают с учётной системой', () => {
    const order = orderIn('matching')
    expect(totalKopecks(order)).toBe(rawOrder.totalKopecks)
    expect(totalKopecks(order)).toBe(13_178_600)
    expect(order.items.filter(isOffered)).toHaveLength(rawOrder.processedCount)
    expect(order.items).toHaveLength(rawOrder.totalCount)
  })

  it('не принимает подобранную позицию без цены', () => {
    const [first] = rawOrder.items
    const broken = { ...rawOrder, items: [{ ...first!, unitPriceKopecks: null }] }
    expect(() => toOrder(broken)).toThrow('Позиция 1')
  })

  it('файл счёта лежит там, куда ведёт ссылка', () => {
    expect(existsSync(`public${rawOrder.invoice.url}`)).toBe(true)
  })
})

describe('состояния', () => {
  it.each(ORDER_STATUSES)('%s: позиция без цены не выглядит бесплатной', (status) => {
    expect(pageText(status)).not.toMatch(/(^|[^\d ]) ?0 ₽|null|undefined|NaN/)
  })

  it.each(['matching', 'decision', 'approved', 'preparing'] as const)('%s: сумма 131 786 ₽ и счёт доступны', (status) => {
    const text = pageText(status)
    expect(text).toContain('131 786 ₽')
    expect(text).toContain('Скачать счёт')
  })

  it('до подбора нет ни суммы, ни счёта', () => {
    expect(orderIn('received').items.every(isOpen)).toBe(true)
    expect(pageText('received')).not.toContain('₽')
    expect(pageText('received')).not.toContain('Скачать счёт')
  })

  it('пока идёт подбор, итог назван предварительным', () => {
    expect(pageText('matching')).toContain('Итого по 9 из 10 позиций')
    expect(pageText('matching')).toContain('Сумма предварительная')
    expect(pageText('approved')).toContain('Сумма окончательная')
  })

  it('действие нужно только при решении и оплате', () => {
    const needed = ORDER_STATUSES.filter((status) => describeStatus(orderIn(status)).action.needed)
    expect(needed).toEqual(['decision', 'approved'])
  })

  it('оплата не смешана с обработкой', () => {
    expect(ORDER_STATUSES.map((status) => describePayment(orderIn(status)).label)).toEqual([
      'Пока не нужна',
      'Пока не нужна',
      'Пока не нужна',
      'Ждём оплату',
      'Оплачено',
    ])
    const labels = describeSteps(orderIn('approved')).map((step) => step.label)
    expect(labels.join()).not.toMatch(/оплат/i)
  })

  it('в ожидании оплаты текущего этапа обработки нет', () => {
    expect(describeSteps(orderIn('approved')).map((step) => step.state)).toEqual(['done', 'done', 'done', 'next'])
    expect(describeSteps(orderIn('matching'))[1]).toMatchObject({ state: 'current', fill: 0.9 })
  })
})

describe('формат и адрес', () => {
  it('деньги, сроки и склонения', () => {
    expect(formatMoney(13_178_600).replace(/\s/g, ' ')).toBe('131 786 ₽')
    expect(formatMoney(12_345).replace(/\s/g, ' ')).toBe('123,45 ₽')
    expect(formatEta('2-3 рабочих дня после оплаты')).toBe('2–3 рабочих дня после оплаты')
    expect(formatName('Труба DN160 SN4, 3000 мм')).toBe('Труба DN160 SN4, 3000\u00a0мм')
    expect(formatName('Муфта 5 моделей')).toBe('Муфта 5 моделей')
    expect([1, 2, 9, 21].map((n) => positions(n).replace(/\s/g, ' '))).toEqual([
      '1 позиция',
      '2 позиции',
      '9 позиций',
      '21 позиция',
    ])
  })

  it('состояние читается из адреса, неизвестное заменяется исходным', () => {
    expect(parseStatus('?state=approved')).toBe('approved')
    expect(parseStatus('?state=wrong')).toBe('matching')
    expect(parseStatus('')).toBe('matching')
  })
})
