import type { CSSProperties, Ref } from 'react'
import type { Order } from '../domain/order'
import { describeStatus, describeSteps, type OrderStatus } from '../domain/status'

interface Props {
  order: Order
  headingRef?: Ref<HTMLHeadingElement>
  onDecision: (next: OrderStatus) => void
}

export function StatusPanel({ order, headingRef, onDecision }: Props) {
  const { title, lead, next, action } = describeStatus(order)

  return (
    <section className="status" aria-labelledby="status-title">
      <div className="status__body">
        <h2 id="status-title" ref={headingRef} tabIndex={-1}>
          {title}
        </h2>
        <p className="status__lead">{lead}</p>

        <ol className="pipe" aria-label="Этапы обработки заявки">
          {describeSteps(order).map((step) => (
            <li
              key={step.label}
              className={`pipe__step pipe__step--${step.state}`}
              style={{ '--fill': step.fill } as CSSProperties}
              aria-current={step.state === 'current' ? 'step' : undefined}
            >
              <span className="pipe__segment" aria-hidden="true" />
              <span className="pipe__label">{step.label}</span>
              <span className="pipe__hint">{step.hint}</span>
            </li>
          ))}
        </ol>

        <p className="status__next">
          <b>Что дальше.</b> {next}
        </p>
      </div>

      <div className={action.needed ? 'action action--needed' : 'action'}>
        <div>
          <p className="action__title">{action.title}</p>
          {action.text && <p className="action__text">{action.text}</p>}
        </div>
        {order.status === 'decision' && (
          <div className="action__buttons">
            <button type="button" className="button button--light" onClick={() => onDecision('approved')}>
              Продолжить без неё
            </button>
            <button type="button" className="button button--ghost" onClick={() => onDecision('matching')}>
              Поискать ещё
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
