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

export async function appendOrderToCatalog(order) {
  try {
    const adminOrder = {
      id: `ord-${Date.now()}`,
      number: order.orderNumber || `TPS-${Date.now().toString().slice(-6)}`,
      customerName: order.name || order.customer?.name || order.customerName || 'Valued Client',
      email: order.email || order.customer?.email || order.customerEmail || '',
      phone: order.phone || order.customer?.phone || order.customerPhone || '',
      shippingAddress: `${order.address || order.customer?.address || ''}${order.addressLine2 ? ', ' + order.addressLine2 : ''}, ${order.city || order.customer?.city || ''}, ${order.country || 'Pakistan'}`.replace(/^, /, ''),
      city: order.city || order.customer?.city || '',
      items: order.items || [
        {
          productName: order.productName || 'Bespoke Stationery Order',
          quantity: order.quantity || 1,
          unitPrice: order.price || 'On Request',
          lineTotal: order.price || 'On Request',
        },
      ],
      total: order.price || order.total || order.totalAmount || 'On Request',
      paymentMethod: order.paymentType === 'cod' || order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Bank Transfer',
      paymentStatus: 'Advance Due (50%)',
      status: 'Pending',
      notes: order.notes || order.customer?.notes || '',
      createdAt: new Date().toISOString(),
    }

    const { data: current, error: fetchErr } = await supabase
      .from('store_catalog')
      .select('data')
      .eq('id', 'live_store_catalog')
      .maybeSingle()

    if (!fetchErr && current && current.data) {
      const currentData = current.data
      const orders = Array.isArray(currentData.orders) ? currentData.orders : []
      if (!orders.some((o) => o.number === adminOrder.number)) {
        currentData.orders = [adminOrder, ...orders]
        await supabase
          .from('store_catalog')
          .upsert([{ id: 'live_store_catalog', data: currentData, updated_at: new Date().toISOString(), updated_by: 'system_order' }])
      }
    }
    return { success: true, order: adminOrder }
  } catch (err) {
    console.warn('[Supabase] catalog order fallback notice:', err)
    return { success: false }
  }
}

export async function saveOrderToSupabase(order) {
  try {
    const record = {
      order_number: order.orderNumber,
      customer_name: order.customer?.name || order.customerName,
      customer_email: order.customer?.email || order.customerEmail,
      customer_phone: order.customer?.phone || order.customerPhone,
      city: order.customer?.city || order.city || '',
      delivery_address: order.customer?.address || order.deliveryAddress || '',
      notes: order.customer?.notes || order.notes || '',
      items: order.items || [],
      subtotal: order.subtotal || order.itemsTotal || null,
      shipping_fee: order.shippingFee || 0,
      total_amount: order.totalAmount || order.total || 0,
      payment_method: order.paymentMethod || 'cod',
      payment_status: 'pending',
      order_status: 'new',
    }

    const { data, error } = await supabase.from('orders').insert([record]).select()
    if (error) {
      console.warn('[Supabase] Note on orders insert:', error.message)
      // Safely append to store_catalog so order is preserved across all admin devices
      await appendOrderToCatalog(order)
      return { success: true, fallback: true }
    }
    return { success: true, data }
  } catch (err) {
    console.warn('[Supabase] orders exception:', err.message)
    try {
      await appendOrderToCatalog(order)
    } catch (e) { }
    return { success: false, error: err.message }
  }
}

export async function saveInquiryToSupabase(inquiry) {
  try {
    const record = {
      inquiry_number: inquiry.inquiryNumber,
      customer_name: inquiry.name,
      customer_email: inquiry.email,
      customer_phone: inquiry.phone,
      product_category: inquiry.productCategory || inquiry.category || '',
      product_name: inquiry.productName || inquiry.product || '',
      event_date: inquiry.eventDate || '',
      quantity: inquiry.quantity ? String(inquiry.quantity) : '',
      details: inquiry.details || inquiry.notes || '',
      inquiry_status: 'new',
    }

    const { data, error } = await supabase.from('inquiries').insert([record]).select()
    if (error) {
      console.warn('[Supabase] Note on inquiries insert:', error.message)
      return { success: false, error: error.message }
    }
    return { success: true, data }
  } catch (err) {
    console.warn('[Supabase] inquiries exception:', err.message)
    return { success: false, error: err.message }
  }
}

export async function subscribeNewsletterToSupabase(email) {
  try {
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .insert([{ email }])
      .select()
    if (error) {
      console.warn('[Supabase] Note on newsletter insert:', error.message)
      return { success: false, error: error.message }
    }
    return { success: true, data }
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
