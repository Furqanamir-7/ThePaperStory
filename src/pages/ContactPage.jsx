import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import CountryBanner from '../components/CountryBanner'
import Seo from '../components/Seo'
import { useInView } from '../hooks/useInView'
import { INSTAGRAM_URL } from '../data/products'
import { STORE_EMAIL, STORE_LOCATION, STORE_PHONE, STORE_WHATSAPP } from '../data/site'
import { getCountrySeo, PAGE_SEO } from '../utils/seo'
import { getLocaleFromPath, localizedPath } from '../config/locales'
import { submitInquiry } from '../utils/submitInquiry'
import { trackStoreEvent } from '../utils/analytics'
import { buildInquiryWhatsAppFallbackMessage, buildWhatsAppUrl } from '../utils/whatsapp'

const WHATSAPP_URL = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(
  "Hi! I'd like to get in touch about The Paper Story."
)}`
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ContactPage() {
  const [ref, isVisible] = useInView()
  const location = useLocation()
  const navigate = useNavigate()
  const activeLocale = getLocaleFromPath(location.pathname)
  const countryInfo = activeLocale?.country ? getCountrySeo(activeLocale.country) : null
  const canonicalPath = '/contact'

  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const errors = {}
    if (!form.name.trim()) errors.name = 'Please enter your name.'
    if (!form.email.trim()) {
      errors.email = 'Please enter your email address.'
    } else if (!EMAIL_RE.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    if (form.phone.trim() && form.phone.trim().length < 5) {
      errors.phone = 'Please enter at least 5 characters for your phone number, or leave it blank.'
    }
    if (!form.message.trim() || form.message.trim().length < 5) {
      errors.message = 'Please enter a brief message about your order or inquiry.'
    }
    return errors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return

    const errors = validate()
    setFieldErrors(errors)
    setSubmitError('')
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    const inquiryNumber = `TPS-MSG-${Date.now().toString().slice(-6)}`

    try {
      const data = await submitInquiry({
        inquiryNumber,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || 'Not provided',
        productCategory: 'Contact Studio',
        productName: 'General Contact Message',
        details: form.message.trim(),
        consent: true,
      })

      const resolvedId = data?.inquiryNumber || inquiryNumber
      trackStoreEvent('generate_lead', { lead_source: 'contact_form' })

      const confirmationState = {
        type: 'contact',
        id: resolvedId,
        name: form.name.trim(),
        email: form.email.trim(),
      }
      try {
        sessionStorage.setItem('tps_last_confirmation', JSON.stringify(confirmationState))
      } catch (err) {}

      navigate(localizedPath(activeLocale, `/thank-you?type=contact&id=${encodeURIComponent(resolvedId)}`), {
        state: confirmationState,
      })
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to send your message right now. Please message us on WhatsApp or email us directly.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Seo
        title={countryInfo ? `Order & Contact Studio (${countryInfo.name}) | The Paper Story` : PAGE_SEO.contact.title}
        description={
          countryInfo
            ? `${PAGE_SEO.contact.description} Shipping to ${countryInfo.name} (${countryInfo.transitTime}).`
            : PAGE_SEO.contact.description
        }
        path={canonicalPath}
        includeAlternates={false}
      />
      <PageHeader title="Contact Us" subtitle="Reach out for orders, custom quotes, or any questions." breadcrumb="Home / Contact" />
      {countryInfo && <CountryBanner countryCode={activeLocale.country} />}
      <section className="bg-paperstory-cream py-16 sm:py-20">
        <div ref={ref} className={`mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8 fade-in-up ${isVisible ? 'visible' : ''}`}>
          <div>
            <h2 className="mb-6 font-serif text-3xl font-semibold text-paperstory-maroon">Get in Touch</h2>
            <div className="space-y-5">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-1.5 font-serif text-lg font-semibold">Studio Location</h3>
                <p className="text-sm font-medium text-paperstory-maroon">{STORE_LOCATION}</p>
                <p className="mt-1 text-xs text-gray-600">
                  Design &amp; printing studio · Worldwide express shipping via DHL Express &amp; domestic couriers.
                </p>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-1.5 font-serif text-lg font-semibold">WhatsApp</h3>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="text-paperstory-maroon hover:text-paperstory-berry">
                  {STORE_PHONE}
                </a>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-1.5 font-serif text-lg font-semibold">Email</h3>
                <a href={`mailto:${STORE_EMAIL}`} className="text-paperstory-maroon hover:text-paperstory-berry">
                  {STORE_EMAIL}
                </a>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-1.5 font-serif text-lg font-semibold">Instagram</h3>
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-paperstory-maroon hover:text-paperstory-berry">
                  @thepaperstory.co
                </a>
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h3 className="mb-1.5 font-serif text-lg font-semibold">Payments</h3>
                <p className="text-sm leading-relaxed text-gray-600">
                  Cash on Delivery (COD) is available on selected products within Pakistan, such as stationery items and cake boxes. Advance payment is required for all other products and international orders.
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8 self-start">
            <h2 className="mb-2 font-serif text-2xl font-semibold text-paperstory-maroon">Send a Message</h2>
            <p className="mb-6 text-xs text-gray-600 sm:text-sm">
              Share your event details, design preferences, or questions and we&apos;ll reply shortly.
            </p>
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              <div>
                <input
                  type="text"
                  placeholder="Your Name *"
                  aria-label="Your Name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value })
                    if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: '' })
                  }}
                  className={`w-full rounded-xl border bg-paperstory-cream/50 px-4 py-3 ${
                    fieldErrors.name ? 'border-red-500' : 'border-paperstory-blush'
                  }`}
                />
                {fieldErrors.name && (
                  <p role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <input
                  type="email"
                  placeholder="Email Address *"
                  aria-label="Email Address"
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value })
                    if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' })
                  }}
                  className={`w-full rounded-xl border bg-paperstory-cream/50 px-4 py-3 ${
                    fieldErrors.email ? 'border-red-500' : 'border-paperstory-blush'
                  }`}
                />
                {fieldErrors.email && (
                  <p role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <input
                  type="tel"
                  placeholder="WhatsApp / Phone Number (Optional)"
                  aria-label="WhatsApp or Phone Number"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  value={form.phone}
                  onChange={(e) => {
                    setForm({ ...form, phone: e.target.value })
                    if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: '' })
                  }}
                  className={`w-full rounded-xl border bg-paperstory-cream/50 px-4 py-3 ${
                    fieldErrors.phone ? 'border-red-500' : 'border-paperstory-blush'
                  }`}
                />
                {fieldErrors.phone && (
                  <p role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <textarea
                  rows={5}
                  placeholder="Message (design code, quantity, event date, or question) *"
                  aria-label="Message"
                  aria-invalid={Boolean(fieldErrors.message)}
                  value={form.message}
                  onChange={(e) => {
                    setForm({ ...form, message: e.target.value })
                    if (fieldErrors.message) setFieldErrors({ ...fieldErrors, message: '' })
                  }}
                  className={`w-full resize-none rounded-xl border bg-paperstory-cream/50 px-4 py-3 ${
                    fieldErrors.message ? 'border-red-500' : 'border-paperstory-blush'
                  }`}
                />
                {fieldErrors.message && (
                  <p role="alert" className="mt-1 text-xs text-red-700">{fieldErrors.message}</p>
                )}
              </div>

              {submitError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-2">
                  <p>{submitError}</p>
                  <a
                    href={buildWhatsAppUrl(
                      buildInquiryWhatsAppFallbackMessage({
                        name: form.name,
                        phone: form.phone,
                        email: form.email,
                        productName: 'General Contact Studio',
                        details: form.message,
                      })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-full bg-[#25D366] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition"
                  >
                    Send Message on WhatsApp →
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="gradient-btn w-full rounded-full py-3 text-sm font-semibold text-white uppercase disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Sending Message…' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  )
}
