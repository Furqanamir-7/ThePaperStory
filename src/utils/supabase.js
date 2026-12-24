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

const ADMIN_REMEMBER_KEY = 'tps_admin_remember_me'

const adminAuthStorage = {
  getItem(key) {
    try {
      const remembered = typeof window !== 'undefined' && window.localStorage?.getItem(ADMIN_REMEMBER_KEY) === 'true'
      if (remembered) {
        return window.localStorage.getItem(key) ?? window.sessionStorage?.getItem(key) ?? null
      }
      return window.sessionStorage?.getItem(key) ?? window.localStorage?.getItem(key) ?? null
    } catch {
      return null
    }
  },
  setItem(key, value) {
    try {
      const remembered = typeof window !== 'undefined' && window.localStorage?.getItem(ADMIN_REMEMBER_KEY) === 'true'
      if (remembered) {
        window.localStorage.setItem(key, value)
        window.sessionStorage?.removeItem(key)
      } else {
        window.sessionStorage?.setItem(key, value)
        window.localStorage.removeItem(key)
      }
    } catch { }
  },
  removeItem(key) {
    try {
      window.localStorage?.removeItem(key)
      window.sessionStorage?.removeItem(key)
    } catch { }
  },
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storageKey: 'tps_sb_admin_auth',
    storage: adminAuthStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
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
    const { data: sess } = await supabaseAdmin.auth.getSession()
    const client = sess?.session ? supabaseAdmin : supabase
    const { error } = await client
      .from('store_catalog')
      .upsert(
        [
          {
            id: mediaId,
            data: { dataUrl },
            updated_at: now,
            updated_by: sess?.session?.user?.email || 'admin',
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

/** Sync live store catalog (products, categories, settings) to Supabase as authenticated admin */
export async function syncCatalogToSupabase(catalogData) {
  try {
    const { data: sessionData } = await supabaseAdmin.auth.getSession()
    if (!sessionData?.session) {
      return { success: false, error: 'Admin sign-in required to save changes.' }
    }

    const cleanCatalogRaw = await offloadCatalogMedia(catalogData)
    const { orders: _omitOrders, ...cleanCatalog } = cleanCatalogRaw || {}
    const now = new Date().toISOString()
    const updatedBy = sessionData.session.user?.email || 'admin'
    const payload = {
      id: 'live_store_catalog',
      data: cleanCatalog,
      updated_at: now,
      updated_by: updatedBy,
    }
    const metaPayload = {
      id: 'live_store_meta_images',
      data: { updatedAt: now, items: buildMetaIndex(cleanCatalog) },
      updated_at: now,
      updated_by: updatedBy,
    }
    // 1. Always upsert tiny (~18 KB) edge meta-image index independently so it succeeds in <100ms
    await supabaseAdmin
      .from('store_catalog')
      .upsert([metaPayload], { onConflict: 'id' })

    // 2. Upsert full live_store_catalog (now ~150 KB with zero base64 blobs and zero customer orders)
    const { error } = await supabaseAdmin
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

const ORDER_META_RE = /\n?\[Fulfillment:\s*([^\]]+)\]\s*$/i

function parseOrderNotesMeta(rawNotes = '') {
  const str = String(rawNotes || '')
  const match = str.match(ORDER_META_RE)
  if (!match) return { cleanNotes: str.trim(), meta: {} }
  const cleanNotes = str.replace(ORDER_META_RE, '').trim()
  const meta = {}
  match[1].split('|').forEach((part) => {
    const idx = part.indexOf('=')
    if (idx === -1) return
    const k = part.slice(0, idx).trim().toLowerCase()
    const v = part.slice(idx + 1).trim()
    if (v) meta[k] = v
  })
  return { cleanNotes, meta }
}

function formatOrderNotesWithMeta(cleanNotes = '', { courier = '', trackingNumber = '', discount = '' } = {}) {
  const base = String(cleanNotes || '').replace(ORDER_META_RE, '').trim()
  const parts = []
  if (courier && String(courier).trim()) parts.push(`courier=${String(courier).trim()}`)
  if (trackingNumber && String(trackingNumber).trim()) parts.push(`tracking=${String(trackingNumber).trim()}`)
  if (discount && String(discount).trim()) parts.push(`discount=${String(discount).trim()}`)
  const block = parts.length ? `[Fulfillment: ${parts.join(' | ')}]` : ''
  return trimLimit([base, block].filter(Boolean).join('\n'), 5000)
}

function normalizeAdminOrderStatus(rawStatus) {
  const s = String(rawStatus || '').trim().toLowerCase()
  if (!s || s === 'new' || s === 'pending') return 'Pending'
  if (s === 'confirmed') return 'Confirmed'
  if (s === 'processing') return 'Processing'
  if (s === 'shipped') return 'Shipped'
  if (s === 'delivered') return 'Delivered'
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled'
  return rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)
}

function formatPaymentLabel(rawMethod) {
  const m = String(rawMethod || '').trim().toLowerCase()
  if (!m || m === 'cod') return 'Cash on Delivery'
  if (m === 'advance') return 'Advance / Bank Transfer'
  return rawMethod
}

function formatPkrAmount(val) {
  if (val == null || val === '') return ''
  const n = toNumeric(val, null)
  if (n == null) return String(val)
  return `PKR ${Number(n).toLocaleString()}`
}

export function mapDbOrderRowToAdmin(row) {
  const { cleanNotes, meta } = parseOrderNotesMeta(row.notes)
  const rawAddr = String(row.delivery_address || '').trim()
  const city = String(row.city || '').trim()
  const fullAddr =
    rawAddr && city && !rawAddr.toLowerCase().includes(city.toLowerCase())
      ? `${rawAddr}, ${city}`
      : rawAddr || city

  const items = Array.isArray(row.items)
    ? row.items.map((it) => ({
      ...it,
      productName: it.productName || it.name || 'Bespoke Order',
      quantity: Number(it.quantity) || 1,
      lineTotal: it.lineTotal || (it.unitPrice != null ? formatPkrAmount(it.unitPrice) : ''),
    }))
    : []

  return {
    id: row.id,
    number: row.order_number,
    customerName: row.customer_name || 'Customer',
    email: row.customer_email || '',
    phone: row.customer_phone || '',
    city,
    deliveryAddress: rawAddr,
    shippingAddress: fullAddr,
    notes: cleanNotes,
    courier: meta.courier || '',
    trackingNumber: meta.tracking || '',
    discount: meta.discount || '',
    items,
    subtotal: row.subtotal != null ? formatPkrAmount(row.subtotal) : '',
    deliveryCharges: Number(row.shipping_fee) > 0 ? formatPkrAmount(row.shipping_fee) : '',
    delivery: Number(row.shipping_fee) > 0 ? formatPkrAmount(row.shipping_fee) : '',
    total: formatPkrAmount(row.total_amount ?? 0) || 'PKR 0',
    paymentMethod: formatPaymentLabel(row.payment_method),
    paymentStatus: row.payment_status || 'pending',
    status: normalizeAdminOrderStatus(row.order_status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function fetchOrdersFromSupabaseAdmin() {
  try {
    const { data: sess } = await supabaseAdmin.auth.getSession()
    if (!sess?.session) return { success: false, error: 'Not authenticated' }
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) {
      return { success: false, error: error.message }
    }
    return {
      success: true,
      orders: Array.isArray(data) ? data.map(mapDbOrderRowToAdmin) : [],
    }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

export async function createOrderInSupabaseAdmin(order) {
  try {
    const items = Array.isArray(order.items) ? order.items : []
    const fullNotes = formatOrderNotesWithMeta(order.notes || '', {
      courier: order.courier || '',
      trackingNumber: order.trackingNumber || '',
      discount: order.discount || '',
    })

    const record = {
      order_number: trimLimit(order.number || order.orderNumber || `TPS-${Date.now().toString().slice(-6)}`, 64),
      customer_name: trimLimit(order.customerName || order.name, 160),
      customer_email: trimLimit(order.email || '', 254),
      customer_phone: trimLimit(order.phone || 'Not provided', 40),
      city: trimLimit(order.city || '', 120),
      delivery_address: trimLimit(order.shippingAddress || order.deliveryAddress || order.address || '', 1000),
      notes: fullNotes,
      items,
      subtotal: toNumeric(order.subtotal, null),
      shipping_fee: toNumeric(order.deliveryCharges ?? order.delivery ?? order.shippingFee, 0) ?? 0,
      total_amount: toNumeric(order.total ?? order.totalAmount, 0) ?? 0,
      payment_method: trimLimit(order.paymentMethod || 'cod', 60),
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .insert([record])
      .select('*')
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    const targetStatus = order.status ? String(order.status).trim().toLowerCase() : 'new'
    const targetPayStatus = order.paymentStatus ? String(order.paymentStatus).trim() : 'pending'

    // reset_public_order trigger sets payment_status='pending' and order_status='new' on INSERT,
    // so immediately apply chosen admin statuses via UPDATE when specified.
    if (data?.id && (targetStatus !== 'new' || targetPayStatus !== 'pending')) {
      const { data: updated, error: updErr } = await supabaseAdmin
        .from('orders')
        .update({
          order_status: targetStatus,
          payment_status: targetPayStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', data.id)
        .select('*')
        .single()
      if (!updErr && updated) {
        return { success: true, order: mapDbOrderRowToAdmin(updated) }
      }
    }

    return { success: true, order: mapDbOrderRowToAdmin(data) }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

export async function updateOrderInSupabaseAdmin(id, updates = {}) {
  try {
    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from('orders')
      .select('notes')
      .eq('id', id)
      .single()

    if (fetchErr) {
      return { success: false, error: fetchErr.message }
    }

    const { cleanNotes, meta } = parseOrderNotesMeta(existing?.notes || '')
    const nextNotes = formatOrderNotesWithMeta(
      updates.notes !== undefined ? updates.notes : cleanNotes,
      {
        courier: updates.courier !== undefined ? updates.courier : meta.courier || '',
        trackingNumber: updates.trackingNumber !== undefined ? updates.trackingNumber : meta.tracking || '',
        discount: updates.discount !== undefined ? updates.discount : meta.discount || '',
      }
    )

    const patch = {
      notes: nextNotes,
      updated_at: new Date().toISOString(),
    }
    if (updates.status !== undefined) {
      patch.order_status = trimLimit(String(updates.status).toLowerCase(), 40)
    }
    if (updates.paymentStatus !== undefined) {
      patch.payment_status = trimLimit(updates.paymentStatus, 40)
    }

    const { data, error } = await supabaseAdmin
      .from('orders')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single()

    if (error) {
      return { success: false, error: error.message }
    }
    return { success: true, order: mapDbOrderRowToAdmin(data) }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

export async function deleteOrderInSupabaseAdmin(id) {
  try {
    const { error } = await supabaseAdmin.from('orders').delete().eq('id', id)
    if (error) {
      return { success: false, error: error.message }
    }
    return { success: true }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

export async function fetchInquiriesFromSupabaseAdmin() {
  try {
    const { data: sess } = await supabaseAdmin.auth.getSession()
    if (!sess?.session) return { success: false, error: 'Not authenticated' }
    const { data, error } = await supabaseAdmin
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300)
    if (error) {
      return { success: false, error: error.message }
    }
    return { success: true, inquiries: Array.isArray(data) ? data : [] }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

export async function updateInquiryStatusInSupabaseAdmin(id, inquiry_status) {
  try {
    const { data, error } = await supabaseAdmin
      .from('inquiries')
      .update({ inquiry_status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single()
    if (error) return { success: false, error: error.message }
    return { success: true, inquiry: data }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

export async function deleteInquiryInSupabaseAdmin(id) {
  try {
    const { error } = await supabaseAdmin.from('inquiries').delete().eq('id', id)
    if (error) return { success: false, error: error.message }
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
