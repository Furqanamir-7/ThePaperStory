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

  // When a visitor's location/country is active (e.g. Pakistan, UK, USA, Australia, Europe),
  // show ONLY that location's currency cleanly without cluttering with other countries' rates.
  if (activePricing) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-paperstory-maroon/15 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="block text-[10px] font-bold tracking-widest text-paperstory-maroon uppercase">
              {activePricing.flag} {activePricing.name} Wedding Invitations
            </span>
            <p className="mt-0.5 font-serif text-lg font-semibold text-paperstory-charcoal sm:text-xl">
              Starting from <span className="text-paperstory-maroon">{activePricing.converted}</span>{' '}
              <span className="font-sans text-xs font-normal text-paperstory-charcoal/65 sm:text-sm">
                / Per Set (min. 25 sets)
              </span>
            </p>
          </div>
          {activePricing.currency !== 'PKR' ? (
            <span className="inline-flex w-fit items-center rounded-full border border-paperstory-maroon/20 bg-paperstory-wash px-3.5 py-1 font-mono text-xs font-semibold text-paperstory-maroon">
              Studio Base: {activePricing.pkrLabel} / Per Set
            </span>
          ) : (
            <span className="inline-flex w-fit items-center rounded-full border border-paperstory-maroon/20 bg-paperstory-wash px-3.5 py-1 text-xs font-semibold text-paperstory-maroon">
              Domestic Studio Rate (PKR)
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4">
      <div className="overflow-hidden rounded-2xl border border-paperstory-maroon/15 bg-white shadow-xs">
        <div className="border-b border-paperstory-maroon/10 bg-paperstory-wash/60 px-4 py-3.5 sm:px-6">
          <span className="inline-block text-[10px] font-bold tracking-widest text-paperstory-maroon uppercase">
            Transparent Per-Set Rates
          </span>
          <h2 className="font-serif text-lg font-semibold text-paperstory-charcoal sm:text-xl">
            Wedding Invitations — Starting Prices Per Set
          </h2>
        </div>

        <div className={`p-4 sm:p-5 ${compact ? 'space-y-3' : 'space-y-3.5'}`}>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
            {cards.map((item) => (
              <Link
                key={item.countryCode}
                to={`${item.prefix}/shop/wedding-invitations`}
                className="group flex flex-col justify-between rounded-xl border border-paperstory-maroon/15 bg-paperstory-cream/55 p-3 text-paperstory-charcoal transition hover:-translate-y-0.5 hover:border-paperstory-maroon/40 hover:bg-paperstory-wash/70 hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-base sm:text-lg" aria-hidden="true">
                    {item.flag}
                  </span>
                  <span className="text-[10px] font-semibold tracking-wider text-paperstory-maroon/75 uppercase">
                    {item.shortName}
                  </span>
                </div>

                <div className="mt-2">
                  <div className="font-sans text-sm font-bold text-paperstory-maroon sm:text-base">
                    {item.converted}
                    <span className="ml-1 text-[11px] font-medium text-paperstory-charcoal/65">
                      / Per Set
                    </span>
                  </div>
                  {item.currency !== 'PKR' ? (
                    <div className="mt-0.5 font-mono text-[10px] text-paperstory-charcoal/60">
                      ({item.pkrLabel} / Per Set)
                    </div>
                  ) : (
                    <div className="mt-0.5 text-[10px] text-paperstory-charcoal/60">
                      Domestic Studio Rate
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>

          <p className="text-center text-[11px] leading-relaxed text-paperstory-charcoal/65 sm:text-xs">
            Starting per-set prices apply to custom wedding invitations (min. 25 sets). Final quote depends on quantity, cardstock GSM, foil finishes &amp; add-ons.
          </p>
        </div>
      </div>
    </div>
  )
}
