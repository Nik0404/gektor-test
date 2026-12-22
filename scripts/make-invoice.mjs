// Собирает учебный PDF-счёт из src/data/order.json.
// Запуск: npm run invoice
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const pdfmake = require('pdfmake')
pdfmake.addFonts(require('pdfmake/fonts/Roboto.js'))

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))
const order = JSON.parse(await readFile(path('../src/data/order.json'), 'utf8'))

const money = (kopecks) =>
  new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 }).format(kopecks / 100)
const right = (text, extra = {}) => ({ text, alignment: 'right', noWrap: true, ...extra })

const priced = order.items.filter((item) => item.status === 'matched')
const open = order.items.filter((item) => item.status !== 'matched')
const total = priced.reduce((sum, item) => sum + item.lineTotalKopecks, 0)
if (total !== order.totalKopecks) throw new Error(`Итог не сходится: ${total} и ${order.totalKopecks}`)

const ink = '#18222b'
const muted = '#55636f'
const line = '#d3dadf'

await pdfmake
  .createPdf({
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 48],
    info: { title: `Счёт № ${order.invoice.number}`, subject: 'Учебный счёт. Не для оплаты' },
    defaultStyle: { font: 'Roboto', fontSize: 9.5, color: ink, lineHeight: 1.2 },
    content: [
      {
        table: {
          widths: ['*'],
          body: [[{ text: 'Учебный счёт. Не для оплаты', bold: true, color: '#8a3f16', margin: [8, 6, 8, 5] }]],
        },
        layout: { hLineWidth: () => 0, vLineWidth: () => 0, fillColor: () => '#f9ece3' },
        margin: [0, 0, 0, 22],
      },
      { text: `Счёт № ${order.invoice.number}`, fontSize: 20, bold: true },
      { text: `по заявке № ${order.number}`, color: muted, fontSize: 11, margin: [0, 2, 0, 18] },
      {
        table: {
          widths: [70, '*'],
          body: [
            ['Плательщик', { text: order.payer.name, bold: true }],
            ['ИНН / КПП', `${order.payer.inn} / ${order.payer.kpp}`],
            ['Адрес', order.payer.address],
            ['Почта', order.payer.email],
          ].map(([label, value]) => [{ text: label, color: muted }, value]),
        },
        layout: 'noBorders',
        margin: [0, 0, 0, 18],
      },
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [16, '*', 38, 62, 66],
          body: [
            ['№', 'Товар', right('Кол-во'), right('Цена, ₽'), right('Сумма, ₽')].map((cell) =>
              typeof cell === 'string' ? { text: cell, color: muted } : { ...cell, color: muted },
            ),
            ...priced.map((item) => [
              { text: item.id, color: muted },
              {
                stack: [
                  item.supplierName,
                  { text: `В заявке: ${item.clientName}. Арт.\u00a0${item.supplierSku}`, color: muted, fontSize: 8 },
                ],
              },
              right(`${item.quantity} ${item.unit}`),
              right(money(item.unitPriceKopecks)),
              right(money(item.lineTotalKopecks)),
            ]),
          ],
        },
        layout: {
          hLineWidth: (i) => (i === 0 ? 0 : 0.7),
          vLineWidth: () => 0,
          hLineColor: () => line,
          paddingLeft: (i) => (i === 0 ? 0 : 6),
          paddingRight: (i, node) => (i === node.table.widths.length - 1 ? 0 : 6),
          paddingTop: () => 5,
          paddingBottom: () => 4,
        },
      },
      {
        text: `Итого: ${money(total)} ₽`,
        alignment: 'right',
        fontSize: 14,
        bold: true,
        margin: [0, 14, 0, 14],
      },
      ...open.map((item) => ({
        text: `Позиция ${item.id} «${item.clientName}», ${item.quantity} ${item.unit}, в счёт не входит: на неё пока нет предложения.`,
        margin: [0, 0, 0, 4],
      })),
      { text: 'Данных о продавце, дате и НДС в учебной заявке нет, поэтому в счёте они не указаны.', color: muted },
    ],
    footer: {
      text: 'Все реквизиты вымышлены. Счёт не предназначен для реальных платежей.',
      color: muted,
      fontSize: 8,
      margin: [40, 12, 40, 0],
    },
  })
  .write(path('../public/materials/invoice-demo.pdf'))

console.log(`Счёт ${order.invoice.number}: ${priced.length} позиций, ${money(total)} ₽`)
