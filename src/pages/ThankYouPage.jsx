import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Seo from '../components/Seo'
import InvoiceModal, { BANK_DETAILS } from '../components/InvoiceModal'
import { getLocaleFromPath, localizedPath } from '../config/locales'
import { STORE_WHATSAPP } from '../data/site'

function loadStoredConfirmation(targetId) {
  try {
    const raw = sessionStorage.getItem('tps_last_confirmation')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (!targetId || parsed.id === targetId || parsed.order?.number === targetId) {
        return parsed
      }
    }
  } catch (e) {}

  if (targetId) {
    try {
      const keys = ['tps_admin_data_v3', 'tps_admin_data_v2', 'tps_admin_data_v1']
      for (const k of keys) {
        const raw = localStorage.getItem(k)
        if (!raw) continue
        const parsed = JSON.parse(raw)
        const found = (parsed.orders || []).find(
          (o) => o.number === targetId || o.id === targetId
        )
        if (found) {
          return {
            type: 'order',
            id: found.number || found.id,
            name: found.customerName,
            email: found.email,
            order: found,
          }
        }
      }
    } catch (e) {}
  }

  return null
}

export default function ThankYouPage() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const activeLocale = getLocaleFromPath(location.pathname)
  const linkTo = (p) => localizedPath(activeLocale, p)

  const paramType = searchParams.get('type') || 'inquiry'
  const paramId = searchParams.get('id') || ''

  const [confirmation, setConfirmation] = useState(() => {
    if (location.state && (location.state.id || location.state.type)) {
      return location.state
    }
    return loadStoredConfirmation(paramId)
  })
  const [showInvoice, setShowInvoice] = useState(false)

  useEffect(() => {
    if (location.state && (location.state.id || location.state.type)) {
      setConfirmation(location.state)
      try {
        sessionStorage.setItem('tps_last_confirmation', JSON.stringify(location.state))
      } catch (e) {}
    } else {
      const loaded = loadStoredConfirmation(paramId)
      if (loaded) setConfirmation(loaded)
    }
  }, [location.state, paramId])

  const resolvedType = confirmation?.type || paramType
  const resolvedId = confirmation?.id || paramId
  const isOrder = resolvedType === 'order'
  const customerName = confirmation?.name || confirmation?.order?.customerName || 'Valued Client'
  const customerEmail = confirmation?.email || confirmation?.order?.email || ''
  const orderRecord = confirmation?.order || (isOrder && resolvedId
    ? {
        number: resolvedId,
        customerName,
        email: customerEmail,
        total: 'On Request',
        items: [{ productName: 'Bespoke Stationery Order', quantity: 1, lineTotal: 'On Request' }],
        createdAt: new Date().toISOString(),
      }
    : null)

  const whatsappReceiptMsg = isOrder
    ? `Hi The Paper Story! I just placed Order #${resolvedId || 'TPS'} (${customerName}) and would like to share my advance payment receipt / confirm details.`
    : `Hi The Paper Story! I just submitted an inquiry (${resolvedId ? `Ref #${resolvedId}` : customerName}) on the website.`

  return (
    <>
      <Seo
        title={isOrder ? 'Order Confirmed | The Paper Story' : 'Thank You | The Paper Story'}
        description="Thank you for reaching out to The Paper Story. View your confirmation reference and next steps."
        path={location.pathname || '/thank-you'}
        noindex={true}
        includeAlternates={false}
      />

      <section className="bg-paperstory-cream pt-32 pb-20 sm:pt-36 sm:pb-24">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-paperstory-maroon/15 bg-white p-7 text-center shadow-sm sm:p-10">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <h1 className="font-serif text-3xl font-semibold text-paperstory-ink sm:text-4xl">
              {isOrder ? 'Order Confirmed!' : 'Thank You for Reaching Out!'}
            </h1>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-paperstory-ink/75 sm:text-base">
              {isOrder ? (
                <>
                  Thank you <strong>{customerName}</strong> — your order has been recorded.
                  {customerEmail ? (
                    <>
                      {' '}Confirmation details have been noted for <strong>{customerEmail}</strong>.
                    </>
                  ) : null}
                </>
              ) : (
                <>
                  Thank you <strong>{customerName}</strong> — your message has been received by Fatima &amp; Huzaifa. We will reply shortly via WhatsApp or Email.
                </>
              )}
            </p>

            {resolvedId && (
              <p className="mt-3 inline-block rounded-full bg-paperstory-wash px-4 py-1 font-mono text-xs font-bold text-paperstory-maroon sm:text-sm">
                {isOrder ? `Order #${resolvedId}` : `Reference #${resolvedId}`}
              </p>
            )}

            {isOrder && orderRecord && (
              <>
                <div className="mt-6 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => setShowInvoice(true)}
                    className="cute-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs sm:text-sm cursor-pointer"
                  >
                    <span>🧾 View &amp; Download Official Invoice</span>
                  </button>
                </div>

                <div className="mt-6 rounded-2xl border border-paperstory-maroon/15 bg-[#FAF6F0] p-4 text-left text-xs sm:p-5">
                  <div className="mb-2 flex items-center justify-between border-b border-paperstory-maroon/15 pb-2">
                    <span className="text-[11px] font-bold tracking-wider text-paperstory-maroon uppercase">
                      HBL Bank Details (50% Advance)
                    </span>
                    <span className="text-[11px] font-medium text-neutral-500">Lahore, Pakistan</span>
                  </div>
                  <div className="space-y-1 text-neutral-800">
                    <div>
                      <span className="text-neutral-500">Account Title:</span>{' '}
                      <strong>{BANK_DETAILS.name}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-500">Account #:</span>{' '}
                      <strong className="font-mono text-neutral-900">{BANK_DETAILS.accountNumber}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-500">IBAN:</span>{' '}
                      <strong className="font-mono text-[11px] text-neutral-900">{BANK_DETAILS.iban}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-500">Bank:</span>{' '}
                      <strong>{BANK_DETAILS.bank}</strong>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] italic text-neutral-600">
                    Kindly share your advance payment receipt on WhatsApp to begin design proofing and production.
                  </p>
                </div>
              </>
            )}

            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href={`https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(whatsappReceiptMsg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="gradient-btn inline-flex items-center justify-center rounded-full px-6 py-3 text-xs font-semibold tracking-wider text-white uppercase sm:text-sm"
              >
                {isOrder ? 'Share Receipt on WhatsApp' : 'Chat Now on WhatsApp'}
              </a>
              <Link
                to={linkTo('/shop')}
                className="inline-flex items-center justify-center rounded-full border border-paperstory-maroon/25 bg-paperstory-cream/60 px-6 py-3 text-xs font-semibold tracking-wider text-paperstory-maroon uppercase transition hover:bg-paperstory-wash sm:text-sm"
              >
                Continue Browsing
              </Link>
            </div>
          </div>
        </div>
      </section>

      {showInvoice && orderRecord && (
        <InvoiceModal order={orderRecord} onClose={() => setShowInvoice(false)} />
      )}
    </>
  )
}
