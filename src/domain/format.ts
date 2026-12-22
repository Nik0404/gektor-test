const whole = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })
const withKopecks = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })

/** 13178600 → «131 786 ₽». Копейки показываем, только если они есть. */
export function formatMoney(kopecks: number): string {
  return (kopecks % 100 === 0 ? whole : withKopecks).format(kopecks / 100)
}

const pluralRules = new Intl.PluralRules('ru-RU')

/** plural(9, 'позиция', 'позиции', 'позиций') → «9 позиций» */
export function plural(count: number, one: string, few: string, many: string): string {
  const rule = pluralRules.select(count)
  return `${count}\u00a0${rule === 'one' ? one : rule === 'few' ? few : many}`
}

export const positions = (count: number) => plural(count, 'позиция', 'позиции', 'позиций')
/** Для оборота «по 9 позициям». */
export const positionsDative = (count: number) => plural(count, 'позиции', 'позициям', 'позициям')

/** Не даёт перенести «мм» и «м» на новую строку отдельно от числа. */
export const formatName = (name: string) => name.replace(/(\d) (мм|м)(?![а-яё])/gi, '$1\u00a0$2')

/** «2-3 рабочих дня» → «2–3 рабочих дня» */
export const formatEta = (eta: string) => eta.replace(/(\d)-(\d)/g, '$1–$2')
