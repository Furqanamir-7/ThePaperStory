import { Link, useLocation } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Seo from '../components/Seo'
import { STORE_EMAIL, STORE_LOCATION, STORE_PHONE, STORE_WHATSAPP } from '../data/site'
import { getLocaleFromPath, localizedPath } from '../config/locales'
import { PAGE_SEO } from '../utils/seo'

export default function PrivacyPolicyPage() {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const linkTo = (p) => localizedPath(activeLocale, p)
  const canonicalPath = localizedPath(activeLocale, '/privacy-policy')

  return (
    <>
      <Seo
        title={PAGE_SEO.privacy.title}
        description={PAGE_SEO.privacy.description}
        path={canonicalPath}
      />
      <PageHeader
        title="Privacy Policy"
        subtitle="How The Paper Story collects, protects, and uses your personal and order details."
        breadcrumb="Home / Privacy Policy"
      />

      <section className="bg-paperstory-cream py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-8 rounded-3xl border border-paperstory-maroon/10 bg-white p-6 shadow-sm sm:p-10 text-sm leading-relaxed text-paperstory-ink/85 sm:text-base">
            <div className="border-b border-paperstory-maroon/10 pb-4 text-xs text-paperstory-ink/60">
              Effective Date: January 1, 2026 · Studio Location: {STORE_LOCATION} · Contact:{' '}
              <a href={`mailto:${STORE_EMAIL}`} className="text-paperstory-maroon underline">
                {STORE_EMAIL}
              </a>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                1. Information We Collect
              </h2>
              <p>
                When you place an order, request a custom stationery quote, submit our contact form, or subscribe to our newsletter, we collect the information you voluntarily provide:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Your full name, email address, and WhatsApp / phone number.</li>
                <li>Delivery address, city, postal code, and destination country for shipping orders.</li>
                <li>Custom stationery specifications (couple names, event dates, wording preferences, quantities, and notes).</li>
              </ul>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                2. How We Use Your Information
              </h2>
              <ul className="list-disc space-y-1 pl-5">
                <li>To prepare digital design proofs, customize your stationery, and print/pack your order accurately.</li>
                <li>To send order confirmations, invoices, proof approvals, and courier tracking updates via WhatsApp and email.</li>
                <li>To arrange domestic delivery (Pakistan) and international express shipping (such as DHL Express).</li>
                <li>To send occasional collection updates or offers only when you explicitly opt in (newsletter or marketing consent checkbox).</li>
              </ul>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                3. Data Sharing &amp; Storage
              </h2>
              <p>
                We never sell, rent, or trade your personal information to third parties. Order and inquiry records are stored securely in our order management database (Supabase) and shared strictly with essential service partners required to fulfill your order—such as courier companies (e.g., DHL Express or domestic couriers) for delivery.
              </p>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                4. Cookies, Location &amp; Analytics
              </h2>
              <p>
                We use essential browser storage (`localStorage` / `sessionStorage`) to keep your shopping cart items and invoice summary working properly. When you allow location &amp; cookie access, we remember your region cookie (`tps_country`) and use on-device region/coordinate detection strictly to show prices in your local currency and relevant shipping estimates — exact GPS coordinates are never stored or shared. When analytics tools (Google Analytics or Meta Pixel) are enabled, anonymized statistics help us improve our collections. You can update preferences anytime below.
              </p>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('tps-open-cookie-settings'))}
                className="mt-3 inline-flex items-center rounded-full border border-paperstory-maroon/25 bg-paperstory-wash px-4 py-1.5 text-xs font-semibold text-paperstory-maroon transition hover:bg-paperstory-maroon hover:text-white cursor-pointer"
              >
                Manage Location &amp; Cookie Preferences
              </button>
            </div>

            <div>
              <h2 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon sm:text-2xl">
                5. Your Rights &amp; Contact
              </h2>
              <p>
                You may request access to, correction of, or deletion of your personal details at any time by emailing{' '}
                <a href={`mailto:${STORE_EMAIL}`} className="font-medium text-paperstory-maroon underline">
                  {STORE_EMAIL}
                </a>{' '}
                or messaging us on WhatsApp at{' '}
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
                <Link to={linkTo('/terms')} className="text-paperstory-maroon underline">
                  Terms &amp; Conditions
                </Link>{' '}
                ·{' '}
                <Link to={linkTo('/shipping')} className="text-paperstory-maroon underline">
                  Worldwide Shipping Policy
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
