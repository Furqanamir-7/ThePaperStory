import {
  getWeddingInviteStartingPrice,
  getPotliStartingPrice,
  getAnimatedInvitePricing,
  getStaticDigitalInvitePricing,
  getNikkahnamaPricing,
} from '../config/locales'

export const WHATSAPP_PHONE = '923144392928'

const REGION_LABEL_MAP = {
  PK: 'Pakistan (PKR)',
  US: 'United States (USD)',
  GB: 'United Kingdom (GBP)',
  AE: 'UAE (AED)',
  CA: 'Canada (CAD)',
  AU: 'Australia (AUD)',
  EU: 'Europe (EUR)',
}

function getShownPriceSummary(product, countryCode) {
  if (!product || !countryCode) return null
  const code = String(product.code || product.sku || '').toUpperCase()
  const cat = product.categorySlug
  const sub = product.subcategorySlug
  if (cat === 'wedding-invitations') {
    const p = getWeddingInviteStartingPrice(countryCode)
    return p ? `Starting ${p.compactLabel}` : null
  }
  if (code === 'TPS-F-01' || (cat === 'favours' && sub === 'potli')) {
    const p = getPotliStartingPrice(countryCode)
    return p ? `Starting ${p.converted}` : null
  }
  if (cat === 'digital-invitations' && sub === 'animated-invitation') {
    const p = getAnimatedInvitePricing(countryCode)
    return p ? `Starting ${p.converted}` : null
  }
  if (cat === 'digital-invitations' && sub === 'image-invitation') {
    const p = getStaticDigitalInvitePricing(countryCode)
    return p ? `Our Design ${p.ourConverted} / Custom ${p.customConverted}` : null
  }
  if (cat === 'nikkahnama') {
    const p = getNikkahnamaPricing(countryCode)
    return p ? `${p.converted} (Without frame)` : null
  }
  return null
}

export function buildWhatsAppUrl(message) {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`
}

/**
 * Generates direct link to a design so that the client and admin can view it immediately.
 * Prefers the canonical domain https://www.thepaperstory.store/product/{code}.
 */
export function getProductDirectUrl(product) {
  if (!product) return 'https://www.thepaperstory.store/shop'
  const code = product.code || product.sku
  if (code) {
    return `https://www.thepaperstory.store/product/${encodeURIComponent(code)}`
  }
  if (product.id) {
    return `https://www.thepaperstory.store/product/${encodeURIComponent(product.id)}`
  }
  const cat = product.categorySlug || 'wedding-invitations'
  const sub = product.subcategorySlug ? `/${product.subcategorySlug}` : ''
  return `https://www.thepaperstory.store/shop/${cat}${sub}`
}

export function buildProductWhatsAppMessage(product, options = {}) {
  const code = product?.code || product?.sku
  const codeStr = code ? ` [Code: ${code}]` : ''
  const label = product?.whatsappLabel || product?.category || 'Wedding Invitation'
  const design = product?.name || 'Design'
  const directUrl = getProductDirectUrl(product)

  const upperCountry = options?.countryCode ? String(options.countryCode).toUpperCase() : null
  const regionLabel = upperCountry ? (REGION_LABEL_MAP[upperCountry] || upperCountry) : null
  const shownPrice = options?.displayedPrice || getShownPriceSummary(product, upperCountry)
  const regionLines = [
    regionLabel ? `Region: ${regionLabel}` : null,
    shownPrice ? `Shown Price: ${shownPrice}` : null,
  ].filter(Boolean)
  const regionBlock = regionLines.length > 0 ? `\n${regionLines.join('\n')}` : ''

  if (product?.whatsappMode === 'more') {
    return `Hey! Please tell me more about ${label}${codeStr}: ${design}${regionBlock}\n\nView Design: ${directUrl}`
  }
  return `Hey! Please tell me the price and details for ${label}${codeStr}: ${design}${regionBlock}\n\nView Design: ${directUrl}`
}

export function buildOrderWhatsAppFallbackMessage({
  orderNumber,
  name,
  phone,
  email,
  address,
  city,
  country,
  productName,
  items,
  total,
  notes,
}) {
  const lines = [
    `Hi The Paper Story! I'd like to place my order directly via WhatsApp${orderNumber ? ` (${orderNumber})` : ''}:`,
    name ? `Name: ${name}` : null,
    phone ? `Phone: ${phone}` : null,
    email ? `Email: ${email}` : null,
    Array.isArray(items) && items.length > 0
      ? `Items: ${items.map((it) => `${it.productName || it.name} x${it.quantity || 1}`).join(', ')}`
      : productName
        ? `Item: ${productName}`
        : null,
    total ? `Total: ${total}` : null,
    address || city || country
      ? `Delivery: ${[address, city, country].filter(Boolean).join(', ')}`
      : null,
    notes ? `Notes: ${notes}` : null,
  ].filter(Boolean)
  return lines.join('\n')
}

export function buildInquiryWhatsAppFallbackMessage({
  inquiryNumber,
  name,
  phone,
  email,
  productName,
  city,
  country,
  details,
}) {
  const lines = [
    `Hi The Paper Story! I'd like to submit a custom inquiry${inquiryNumber ? ` (${inquiryNumber})` : ''}:`,
    name ? `Name: ${name}` : null,
    phone ? `Phone: ${phone}` : null,
    email ? `Email: ${email}` : null,
    productName ? `Product: ${productName}` : null,
    city || country ? `Location: ${[city, country].filter(Boolean).join(', ')}` : null,
    details ? `Details: ${details}` : null,
  ].filter(Boolean)
  return lines.join('\n')
}
