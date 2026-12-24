import { saveOrderToSupabase } from './supabase.js'

export async function submitOrder(order) {
  // 1. Save directly to Supabase orders table — must succeed before showing confirmation
  const dbResult = await saveOrderToSupabase(order)
  if (!dbResult?.success) {
    throw new Error(
      dbResult?.error ||
        'We could not save your order online right now. Please send your order directly via WhatsApp below.'
    )
  }

  // 2. Best-effort backend notification (must not block an already-saved order)
  let response = null
  try {
    response = await fetch('/api/place-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    })
  } catch {
    response = null
  }

  if (!response) {
    return { success: true, orderNumber: order.orderNumber, offline: true }
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    console.warn('Backend notification notice:', data.error || response.status)
    return { success: true, orderNumber: order.orderNumber, notice: data.error }
  }

  return { ...data, success: true, orderNumber: data.orderNumber || order.orderNumber }
}
