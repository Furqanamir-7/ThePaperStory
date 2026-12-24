import { createClient } from '@supabase/supabase-js'

const supabaseUrl =
  import.meta.env?.VITE_SUPABASE_URL || 'https://cldmkkbrovisonhgugvl.supabase.co'
const supabaseAnonKey =
  import.meta.env?.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsZG1ra2Jyb3Zpc29uaGd1Z3ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzODQwODUsImV4cCI6MjEwODk2MDA4NX0.Bk6Xk5MC-X6fmxbrDepYdfIbCDcZKtM_cL2ieeu-6bg'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
})

function trimLimit(val, maxLen) {
  const str = String(val ?? '').trim()
  return str.length > maxLen ? str.slice(0, maxLen) : str
}

function toNumeric(val, fallback = null) {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  if (val == null || val === '') return fallback
  const match = String(val).replace(/,/g, '').match(/(\d+(?:\.\d+)?)/)
  if (!match) return fallback
  const n = Number(match[1])
  return Number.isFinite(n) ? n : fallback
}

export async function saveOrderToSupabase(order) {
  try {
    const items = Array.isArray(order.items) ? order.items : []
    const addressParts = [
      order.customer?.address || order.deliveryAddress || order.address,
      order.addressLine2,
      order.postalCode,
      order.country,
    ].filter((v) => v && String(v).trim())

    const record = {
      order_number: trimLimit(order.orderNumber || `TPS-${Date.now().toString().slice(-6)}`, 64),
      customer_name: trimLimit(order.customer?.name || order.customerName || order.name, 160),
      customer_email: trimLimit(order.customer?.email || order.customerEmail || order.email || '', 254),
      customer_phone: trimLimit(order.customer?.phone || order.customerPhone || order.phone, 40),
      city: trimLimit(order.customer?.city || order.city || '', 120),
      delivery_address: trimLimit(addressParts.join(', '), 1000),
      notes: trimLimit(order.customer?.notes || order.notes || '', 5000),
      items,
      subtotal: toNumeric(order.subtotal ?? order.itemsTotal, null),
      shipping_fee: toNumeric(order.shippingFee, 0) ?? 0,
      total_amount: toNumeric(order.totalAmount ?? order.total ?? order.price, 0) ?? 0,
      payment_method: trimLimit(
        order.paymentMethod || (order.paymentType === 'cod' ? 'cod' : 'advance'),
        60
      ),
      payment_status: 'pending',
      order_status: 'new',
    }

    const { error } = await supabase.from('orders').insert([record])
    if (error) {
      console.warn('[Supabase] orders insert failed:', error.message)
      return { success: false, error: error.message }
    }
    return { success: true }
  } catch (err) {
    console.warn('[Supabase] orders exception:', err.message)
    return { success: false, error: err.message }
  }
}

export async function saveInquiryToSupabase(inquiry) {
  try {
    const detailParts = [
      inquiry.details || inquiry.notes || '',
      [inquiry.address, inquiry.addressLine2, inquiry.city, inquiry.postalCode, inquiry.country]
        .filter((v) => v && String(v).trim())
        .join(', '),
    ].filter((v) => v && String(v).trim())

    const record = {
      inquiry_number: trimLimit(inquiry.inquiryNumber || `TPS-INQ-${Date.now().toString().slice(-6)}`, 64),
      customer_name: trimLimit(inquiry.name, 160),
      customer_email: trimLimit(inquiry.email || '', 254),
      customer_phone: trimLimit(inquiry.phone || 'Not provided', 40),
      product_category: trimLimit(inquiry.productCategory || inquiry.category || '', 160),
      product_name: trimLimit(inquiry.productName || inquiry.product || '', 240),
      event_date: trimLimit(inquiry.eventDate || '', 80),
      quantity: trimLimit(inquiry.quantity ? String(inquiry.quantity) : '', 80),
      details: trimLimit(detailParts.join('\nDelivery: '), 5000),
      inquiry_status: 'new',
    }

    const { error } = await supabase.from('inquiries').insert([record])
    if (error) {
      console.warn('[Supabase] inquiries insert failed:', error.message)
      return { success: false, error: error.message }
    }
    return { success: true }
  } catch (err) {
    console.warn('[Supabase] inquiries exception:', err.message)
    return { success: false, error: err.message }
  }
}

export async function subscribeNewsletterToSupabase(email) {
  try {
    const cleanEmail = trimLimit(String(email || '').trim().toLowerCase(), 254)
    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert([{ email: cleanEmail }])
    if (error) {
      console.warn('[Supabase] newsletter insert failed:', error.message)
      return { success: false, error: error.message }
    }
    return { success: true }
  } catch (err) {
    console.warn('[Supabase] newsletter exception:', err.message)
    return { success: false, error: err.message }
  }
}

export async function checkSupabaseHealth() {
  try {
    const res = await supabase.from('store_catalog').select('id').limit(1)
    if (res.error && res.error.code !== 'PGRST116') {
      const ordersRes = await supabase.from('orders').select('id').limit(1)
      return {
        connected: !ordersRes.error,
        tablesExist: !ordersRes.error,
        details: ordersRes.error?.message || 'Healthy',
      }
    }
    return {
      connected: true,
      tablesExist: true,
      details: 'Healthy',
    }
  } catch (e) {
    return { connected: false, error: e.message }
  }
}

function hashDataUrl(str) {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 ^= ch
    h1 = Math.imul(h1, 0x01000193)
    h2 ^= ch + i
    h2 = Math.imul(h2, 0x85ebca6b)
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`
}

/** Upload a single base64 image dataUrl to its own store_catalog row and return /api/media?id=... */
export async function uploadDataUrlMediaToSupabase(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return dataUrl
  }
  try {
    const mediaId = `media_${hashDataUrl(dataUrl)}_${dataUrl.length}`
    const now = new Date().toISOString()
    const { error } = await supabase
      .from('store_catalog')
      .upsert(
        [
          {
            id: mediaId,
            data: { dataUrl },
            updated_at: now,
            updated_by: 'admin',
          },
        ],
        { onConflict: 'id' }
      )
    if (error) {
      console.warn('[Supabase] media upload fallback:', error.message)
      return dataUrl
    }
    return `/api/media?id=${mediaId}`
  } catch (err) {
    console.warn('[Supabase] media upload exception:', err.message)
    return dataUrl
  }
}

/** Offload any inline base64 data:image blobs in catalogData to /api/media?id=... rows */
export async function offloadCatalogMedia(catalogData) {
  if (!catalogData || typeof catalogData !== 'object') return catalogData
  const uploadedCache = new Map()

  const resolveMediaUrl = async (val) => {
    if (typeof val !== 'string' || !val.startsWith('data:image/')) return val
    if (uploadedCache.has(val)) return uploadedCache.get(val)
    const resolved = await uploadDataUrlMediaToSupabase(val)
    uploadedCache.set(val, resolved)
    return resolved
  }

  const products = Array.isArray(catalogData.products)
    ? await Promise.all(
      catalogData.products.map(async (p) => {
        if (!p || typeof p !== 'object') return p
        const nextImages = Array.isArray(p.images)
          ? await Promise.all(p.images.map(resolveMediaUrl))
          : p.images
        const nextPrimary = Array.isArray(nextImages) && nextImages.length > 0
          ? nextImages[0]
          : await resolveMediaUrl(p.image)
        return {
          ...p,
          images: nextImages,
          image: nextPrimary || '',
        }
      })
    )
    : catalogData.products

  return {
    ...catalogData,
    products,
  }
}

function buildMetaIndex(catalogData) {
  const products = Array.isArray(catalogData?.products) ? catalogData.products : []
  const deletedSet = new Set(
    (Array.isArray(catalogData?.deletedProductIds) ? catalogData.deletedProductIds : []).map((x) =>
      String(x).toUpperCase()
    )
  )
  return products
    .filter((p) => {
      if (!p || !(p.code || p.sku || p.id)) return false
      const pId = String(p.id || '').toUpperCase()
      const pCode = String(p.code || '').toUpperCase()
      const pSku = String(p.sku || '').toUpperCase()
      if (deletedSet.has(pId) || (pCode && deletedSet.has(pCode)) || (pSku && deletedSet.has(pSku))) {
        return false
      }
      if (p.hidden === true || p.isHidden === true) return false
      if (p.status && /^(draft|hidden|archived|inactive)$/i.test(String(p.status).trim())) {
        return false
      }
      return true
    })
    .map((p) => {
      const firstImg = (Array.isArray(p.images) && p.images[0]) || p.image || ''
      const cleanImg = typeof firstImg === 'string' && firstImg.startsWith('data:image/') ? '__data__' : firstImg
      return {
        id: p.id || '',
        code: p.code || '',
        sku: p.sku || '',
        slug: p.slug || '',
        name: p.name || '',
        category: p.category || '',
        updatedAt: p.updatedAt || '',
        image: cleanImg,
      }
    })
}

/** Sync live store catalog (products, categories, settings) to Supabase */
export async function syncCatalogToSupabase(catalogData) {
  try {
    const cleanCatalog = await offloadCatalogMedia(catalogData)
    const now = new Date().toISOString()
    const payload = {
      id: 'live_store_catalog',
      data: cleanCatalog,
      updated_at: now,
      updated_by: 'admin',
    }
    const metaPayload = {
      id: 'live_store_meta_images',
      data: { updatedAt: now, items: buildMetaIndex(cleanCatalog) },
      updated_at: now,
      updated_by: 'admin',
    }
    // 1. Always upsert tiny (~18 KB) edge meta-image index independently so it succeeds in <100ms
    await supabase
      .from('store_catalog')
      .upsert([metaPayload], { onConflict: 'id' })

    // 2. Upsert full live_store_catalog (now ~150 KB with zero base64 blobs)
    const { error } = await supabase
      .from('store_catalog')
      .upsert([payload], { onConflict: 'id' })
    if (error) {
      console.warn('[Supabase] catalog upsert note:', error.message)
      return { success: false, error: error.message }
    }
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/** Pull live store catalog from Supabase */
export async function fetchCatalogFromSupabase() {
  try {
    const { data, error } = await supabase
      .from('store_catalog')
      .select('data, updated_at')
      .eq('id', 'live_store_catalog')
      .maybeSingle()
    if (error) {
      return { success: false, error: error.message }
    }
    if (data && data.data) {
      return { success: true, data: data.data, updatedAt: data.updated_at }
    }
    return { success: true, data: null }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

/**
 * Lightweight heartbeat keepalive ping to Supabase.
 * Touching the database on site & admin visits keeps free-tier projects active
 * and prevents 7-day inactivity pausing.
 */
export async function pingSupabaseKeepAlive() {
  try {
    const { data, error } = await supabase
      .from('store_catalog')
      .select('id, updated_at')
      .eq('id', 'live_store_catalog')
      .maybeSingle()
    if (error) {
      return { success: false, error: error.message }
    }
    return { success: true, updatedAt: data?.updated_at }
  } catch (err) {
    return { success: false, error: err.message }
  }
}
