import { useEffect, useState } from 'react'
import { ORDER_STATUSES, type OrderStatus } from './domain/status'

const DEFAULT_STATUS: OrderStatus = 'matching'

/** Состояние хранится в адресе, чтобы на любое можно было дать ссылку. */
export const statusHref = (status: OrderStatus) => `?state=${status}`

export function parseStatus(search: string): OrderStatus {
  const value = new URLSearchParams(search).get('state')
  return ORDER_STATUSES.find((status) => status === value) ?? DEFAULT_STATUS
}

export function useStatusFromUrl(): [OrderStatus, (status: OrderStatus) => void] {
  const [status, setStatus] = useState(() => parseStatus(window.location.search))

  useEffect(() => {
    const syncWithUrl = () => setStatus(parseStatus(window.location.search))
    window.addEventListener('popstate', syncWithUrl)
    return () => window.removeEventListener('popstate', syncWithUrl)
  }, [])

  const goTo = (next: OrderStatus) => {
    window.history.pushState(null, '', statusHref(next))
    setStatus(next)
  }
  return [status, goTo]
}
