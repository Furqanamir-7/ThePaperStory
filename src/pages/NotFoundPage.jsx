import { Link, useLocation } from 'react-router-dom'
import Seo from '../components/Seo'
import { getLocaleFromPath, localizedPath } from '../config/locales'
import { STORE_WHATSAPP } from '../data/site'

export default function NotFoundPage() {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const linkTo = (p) => localizedPath(activeLocale, p)

  return (
    <>
      <Seo
        title="Page Not Found (404) | The Paper Story"
        description="The page you are looking for could not be found. Explore our bespoke wedding invitations, Nikkahnama certificates, digital invites, and custom stationery."
        path={location.pathname || '/404'}
        noindex={true}
        includeAlternates={false}
      />

      <section className="bg-paperstory-cream pt-32 pb-20 sm:pt-36 sm:pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="rounded-3xl border border-paperstory-maroon/15 bg-white p-8 shadow-sm sm:p-12">
            <span className="inline-block rounded-full bg-paperstory-wash px-4 py-1 text-xs font-semibold tracking-widest text-paperstory-maroon uppercase">
              Error 404
            </span>
            <h1 className="mt-4 font-serif text-3xl font-semibold text-paperstory-ink sm:text-5xl">
              Page Not Found
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-paperstory-ink/75 sm:text-base">
              The page or design link you visited may have been moved or mistyped. Explore our curated stationery collections below or reach out to us directly.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={linkTo('/shop')}
                className="gradient-btn inline-flex items-center justify-center rounded-full px-7 py-3 text-sm font-semibold tracking-wide text-white uppercase"
              >
                Browse All Designs
              </Link>
              <Link
                to={linkTo('/')}
                className="inline-flex items-center justify-center rounded-full border border-paperstory-maroon/25 bg-paperstory-cream/60 px-7 py-3 text-sm font-semibold tracking-wide text-paperstory-maroon uppercase transition hover:bg-paperstory-wash"
              >
                Back to Home
              </Link>
            </div>

            <div className="mt-10 border-t border-paperstory-maroon/10 pt-6">
              <p className="mb-3 text-xs font-semibold tracking-wider text-paperstory-ink/60 uppercase">
                Popular Collections
              </p>
              <div className="flex flex-wrap justify-center gap-2 text-xs sm:text-sm">
                <Link
                  to={linkTo('/shop/wedding-invitations')}
                  className="rounded-full bg-paperstory-wash px-4 py-1.5 font-medium text-paperstory-maroon transition hover:bg-paperstory-maroon hover:text-white"
                >
                  Wedding Invitations
                </Link>
                <Link
                  to={linkTo('/shop/nikkahnama')}
                  className="rounded-full bg-paperstory-wash px-4 py-1.5 font-medium text-paperstory-maroon transition hover:bg-paperstory-maroon hover:text-white"
                >
                  Nikkahnama Certificates
                </Link>
                <Link
                  to={linkTo('/shop/digital-invitations')}
                  className="rounded-full bg-paperstory-wash px-4 py-1.5 font-medium text-paperstory-maroon transition hover:bg-paperstory-maroon hover:text-white"
                >
                  Digital Video Invites
                </Link>
                <Link
                  to={linkTo('/contact')}
                  className="rounded-full bg-paperstory-wash px-4 py-1.5 font-medium text-paperstory-maroon transition hover:bg-paperstory-maroon hover:text-white"
                >
                  Contact Studio
                </Link>
                <a
                  href={`https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent('Hi! I could not find a design page on The Paper Story website and need help.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-paperstory-wash px-4 py-1.5 font-medium text-paperstory-maroon transition hover:bg-paperstory-maroon hover:text-white"
                >
                  WhatsApp Us
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
