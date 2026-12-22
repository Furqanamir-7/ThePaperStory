import { saveInquiryToSupabase } from './supabase.js'

export async function submitInquiry(inquiry) {
  let dbResult = { success: false }
  try {
    dbResult = await saveInquiryToSupabase(inquiry)
  } catch (err) {
    console.warn('Supabase direct inquiry sync error:', err)
  }

  let response = null
  let apiData = {}
  let apiOk = false
  try {
    response = await fetch('/api/submit-inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiry),
    })
    apiData = await response.json().catch(() => ({}))
    apiOk = Boolean(response.ok)
  } catch (err) {
    response = null
  }

  if (apiOk) {
    return { ...apiData, success: true, inquiryNumber: apiData.inquiryNumber || inquiry.inquiryNumber }
  }

  if (dbResult?.success) {
    return {
      success: true,
      inquiryNumber: inquiry.inquiryNumber,
      offline: !response,
      notice: apiData?.error,
    }
  }

  throw new Error(
    apiData?.error ||
      dbResult?.error ||
      'Unable to send your message right now. Please reach out on WhatsApp or email us directly.'
  )
}
