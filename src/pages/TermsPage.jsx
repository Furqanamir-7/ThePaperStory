import { Link, useLocation } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Seo from '../components/Seo'
import { STORE_EMAIL, STORE_LOCATION, STORE_PHONE, STORE_WHATSAPP } from '../data/site'
import { getLocaleFromPath, localizedPath } from '../config/locales'
import { PAGE_SEO } from '../utils/seo'

export default function TermsPage() {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const linkTo = (p) => localizedPath(activeLocale, p)
  const canonicalPath = localizedPath(activeLocale, '/terms')

  return (
    <>
      <Seo
        title={PAGE_SEO.terms.title}
        description={PAGE_SEO.terms.description}
        path={canonicalPath}
      />
      <PageHeader
        title="Terms & Conditions"
        subtitle="Order process, production timelines, payments, and bespoke studio policies."
        breadcrumb="Home / Terms & Conditions"
      />

      <section className="bg-paperstory-cream py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-8 rounded-3xl border border-paperstory-maroon/10 bg-white p-6 shadow-sm sm:p-10 text-sm leading-relaxed text-paperstory-ink/85 sm:text-base">
            <div className="border-b border-paperstory-maroon/10 pb-4 text-xs text-paperstory-ink/60">
              The Paper Story Design Studio · {STORE_LOCATION} ·{' '}
              <a href={`mailto:${STORE_EMAIL}`} className="text-paperstory-maroon underline">
                {STORE_EMAIL}
              </a>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                1. Custom &amp; Bespoke Orders
              </h2>
              <p>
                Every wedding invitation suite, Nikkahnama certificate, and personalized stationery order is custom-designed for your celebration. Digital proofs are shared for your review prior to printing. Once a digital proof is approved by the client, production begins and changes cannot be made without additional reprinting charges.
              </p>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                2. Payments &amp; Non-Refundable Advance
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Custom &amp; International Orders:</strong> 50% advance payment is required before design and production begins, with the remaining 50% plus applicable delivery charges due upon completion before dispatch.
                </li>
                <li>
                  <strong>Cash on Delivery (COD):</strong> Available only on selected ready stationery items within Pakistan.
                </li>
                <li>
                  <strong>Non-Refundable Advance:</strong> Because every piece is bespoke and made to order, advance payments are non-refundable once design work or material procurement starts.
                </li>
              </ul>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                3. Production &amp; Shipping Timelines
              </h2>
              <p>
                Standard studio production for custom physical wedding invitation suites is typically 20–30 working days after proof approval (3–5 days for digital video e-invites). Production time is separate from courier transit time. All parcels are dispatched from {STORE_LOCATION} via tracked domestic couriers or DHL Express for worldwide orders. Any destination import duties or customs fees are the responsibility of the recipient.
              </p>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                4. Minimum Order Quantities &amp; Pricing
              </h2>
              <p>
                Physical custom wedding invitation designs carry a standard minimum order quantity of 25 pieces unless agreed otherwise in writing. Quoted prices exclude shipping/courier charges unless explicitly stated (e.g., free domestic delivery promotions on online stationery cart orders).
              </p>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                5. Intellectual Property &amp; Showcase Rights
              </h2>
              <p>
                All original artwork, layouts, calligraphy compositions, and suite photography created by The Paper Story remain our creative property. We reserve the right to photograph and display completed stationery designs across our website and social channels for portfolio and marketing purposes (we are happy to mask sensitive personal details upon request prior to dispatch).
              </p>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                6. Questions &amp; Support
              </h2>
              <p>
                For urgent timelines, custom quotes, or order clarifications, please contact us at{' '}
                <a href={`mailto:${STORE_EMAIL}`} className="font-medium text-paperstory-maroon underline">
                  {STORE_EMAIL}
                </a>{' '}
                or on WhatsApp at{' '}
                <a
                  href={`https://wa.me/${STORE_WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-paperstory-maroon underline"
                >
                  {STORE_PHONE}
                </a>
                .
              </p>
              <p className="mt-3 text-xs text-paperstory-ink/65">
                Related:{' '}
                <Link to={linkTo('/privacy-policy')} className="text-paperstory-maroon underline">
                  Privacy Policy
                </Link>{' '}
                ·{' '}
                <Link to={linkTo('/shipping')} className="text-paperstory-maroon underline">
                  Shipping Policy &amp; Transit Times
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
