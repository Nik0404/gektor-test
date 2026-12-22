import type { Payer } from '../domain/order'

export function PayerDetails({ payer }: { payer: Payer }) {
  const rows = [
    ['Название', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Почта', payer.email],
  ] as const

  return (
    <section className="payer" aria-labelledby="payer-title">
      <div>
        <h2 id="payer-title">Плательщик</h2>
        <p>Проверьте реквизиты до оплаты: на них выставлен счёт.</p>
      </div>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
