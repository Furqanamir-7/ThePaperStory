import { Link } from 'react-router-dom'
import {
  WEDDING_INVITE_STARTING_PRICES,
  formatStartingCardCurrency,
  getWeddingInviteStartingPrice,
} from '../config/locales'

export default function WeddingPricingBanner({ countryCode = null, compact = false }) {
  const activePricing = getWeddingInviteStartingPrice(countryCode)

  const cards = WEDDING_INVITE_STARTING_PRICES.map((entry) => ({
    ...entry,
    converted: formatStartingCardCurrency(entry.pkr, entry.currency),
    pkrLabel: `PKR ${entry.pkr.toLocaleString('en-PK')}`,
    isActive: activePricing?.countryCode === entry.countryCode,
  }))

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4">
      <div className="overflow-hidden rounded-2xl border border-paperstory-maroon/15 bg-white shadow-xs">
        {/* Header Bar */}
        <div className="flex flex-col gap-2 border-b border-paperstory-maroon/10 bg-paperstory-wash/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <span className="inline-block text-[10px] font-bold tracking-widest text-paperstory-maroon uppercase">
              Transparent Per-Card Rates
            </span>
            <h2 className="font-serif text-lg font-semibold text-paperstory-charcoal sm:text-xl">
              {activePricing
                ? `${activePricing.flag} ${activePricing.name} Wedding Invitations — Starting at ${activePricing.converted} / card`
                : 'Wedding Invitations — Starting Prices Per Card'}
            </h2>
          </div>
          {activePricing && activePricing.currency !== 'PKR' && (
            <span className="inline-flex w-fit items-center rounded-full border border-paperstory-maroon/20 bg-white px-3 py-1 font-mono text-xs font-semibold text-paperstory-maroon">
              Base Studio Rate: {activePricing.pkrLabel} / card
            </span>
          )}
        </div>

        {/* Regional Cards */}
        <div className={`p-4 sm:p-5 ${compact ? 'space-y-3' : 'space-y-3.5'}`}>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
            {cards.map((item) => (
              <Link
                key={item.countryCode}
                to={`${item.prefix}/shop/wedding-invitations`}
                className={`group flex flex-col justify-between rounded-xl border p-3 transition hover:-translate-y-0.5 hover:shadow-sm ${
                  item.isActive
                    ? 'border-paperstory-maroon bg-paperstory-maroon text-white shadow-xs'
                    : 'border-paperstory-maroon/15 bg-paperstory-cream/55 text-paperstory-charcoal hover:border-paperstory-maroon/40 hover:bg-paperstory-wash/70'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-base sm:text-lg" aria-hidden="true">
                    {item.flag}
                  </span>
                  <span
                    className={`text-[10px] font-semibold tracking-wider uppercase ${
                      item.isActive ? 'text-white/85' : 'text-paperstory-maroon/75'
                    }`}
                  >
                    {item.shortName}
                  </span>
                </div>

                <div className="mt-2">
                  <div
                    className={`font-sans text-sm font-bold sm:text-base ${
                      item.isActive ? 'text-white' : 'text-paperstory-maroon'
                    }`}
                  >
                    {item.converted}
                    <span
                      className={`ml-1 text-[11px] font-medium ${
                        item.isActive ? 'text-white/80' : 'text-paperstory-charcoal/65'
                      }`}
                    >
                      / card
                    </span>
                  </div>
                  {item.currency !== 'PKR' ? (
                    <div
                      className={`mt-0.5 font-mono text-[10px] ${
                        item.isActive ? 'text-white/80' : 'text-paperstory-charcoal/60'
                      }`}
                    >
                      ({item.pkrLabel} / card)
                    </div>
                  ) : (
                    <div
                      className={`mt-0.5 text-[10px] ${
                        item.isActive ? 'text-white/80' : 'text-paperstory-charcoal/60'
                      }`}
                    >
                      Domestic Studio Rate
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>

          <p className="text-center text-[11px] leading-relaxed text-paperstory-charcoal/65 sm:text-xs">
            Starting per-card prices apply to custom wedding invitations (min. 25 cards). Converted currency figures are approximate; final quote varies by quantity, cardstock GSM, foil finishes &amp; wax seal add-ons.
          </p>
        </div>
      </div>
    </div>
  )
}
