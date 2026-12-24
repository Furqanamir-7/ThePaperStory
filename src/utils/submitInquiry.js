import { saveInquiryToSupabase } from './supabase.js'

export async function submitInquiry(inquiry) {
  // 1. Save directly to Supabase inquiries table — must succeed before showing confirmation
  const dbResult = await saveInquiryToSupabase(inquiry)
  if (!dbResult?.success) {
    throw new Error(
      dbResult?.error ||
        'We could not save your inquiry online right now. Please send it directly via WhatsApp below.'
    )
  }

  // 2. Best-effort backend notification (must not block an already-saved inquiry)
  let response = null
  let apiData = {}
  try {
    response = await fetch('/api/submit-inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiry),
    })
    apiData = await response.json().catch(() => ({}))
  } catch {
    response = null
  }

  if (response?.ok) {
    return { ...apiData, success: true, inquiryNumber: apiData.inquiryNumber || inquiry.inquiryNumber }
  }

  return {
    success: true,
    inquiryNumber: inquiry.inquiryNumber,
    offline: !response,
    notice: apiData?.error,
  }
}
