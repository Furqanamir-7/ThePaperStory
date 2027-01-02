import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useRegionLocation } from '../context/LocationContext'
import {
  WEDDING_INVITE_STARTING_PRICES,
  POTLI_ALL_COUNTRY_PRICES,
  ANIMATED_ALL_COUNTRY_PRICES,
  STATIC_DIGITAL_ALL_COUNTRY_PRICES,
  STATIC_DIGITAL_INCLUDES,
  NIKKAHNAMA_ALL_COUNTRY_PRICES,
  formatStartingCardCurrency,
  getWeddingInviteStartingPrice,
  getPotliStartingPrice,
  getAnimatedInvitePricing,
  getStaticDigitalInvitePricing,
  getNikkahnamaPricing,
  getLocale,
  isRegionalHubPath,
  localizedPath,
} from '../config/locales'

const INLINE_REGIONS = [
  { countryCode: 'US', localeCode: 'en-us', label: '🇺🇸 USA (USD)' },
  { countryCode: 'PK', localeCode: 'en-pk', label: '🇵🇰 Pakistan (PKR)' },
  { countryCode: 'GB', localeCode: 'en-gb', label: '🇬🇧 UK (GBP)' },
  { countryCode: 'AE', localeCode: 'en-ae', label: '🇦🇪 UAE (AED)' },
  { countryCode: 'CA', localeCode: 'en-ca', label: '🇨🇦 Canada (CAD)' },
  { countryCode: 'AU', localeCode: 'en-au', label: '🇦🇺 Australia (AUD)' },
  { countryCode: 'EU', localeCode: 'en-eu', label: '🇪🇺 Europe (EUR)' },
]

function InlineRegionSelect({ countryCode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { setDetectedCountry } = useRegionLocation()
  const active = INLINE_REGIONS.find((r) => r.countryCode === String(countryCode || 'US').toUpperCase()) || INLINE_REGIONS[0]

  const onChange = (e) => {
    const chosen = INLINE_REGIONS.find((r) => r.countryCode === e.target.value)
    if (!chosen) return
    setDetectedCountry(chosen.countryCode, false, true)
    if (isRegionalHubPath(location.pathname)) {
      navigate(localizedPath(getLocale(chosen.localeCode), location.pathname))
    }
  }

  return (
    <select
      value={active.countryCode}
      onChange={onChange}
      aria-label="Change pricing country and currency"
      className="rounded-full border border-paperstory-maroon/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-paperstory-maroon focus:outline-none cursor-pointer hover:border-paperstory-maroon/50"
    >
      {INLINE_REGIONS.map((r) => (
        <option key={r.countryCode} value={r.countryCode}>
          {r.label}
        </option>
      ))}
    </select>
  )
}

const WEDDING_COMPACT_LINE = WEDDING_INVITE_STARTING_PRICES.map((entry) => {
  const conv =
    entry.currency === 'PKR'
      ? `PKR ${entry.pkr}`
      : formatStartingCardCurrency(entry.pkr, entry.currency).replace(/\s+[A-Z]{3}$/, '')
  return `${entry.shortName}: ${conv}`
}).join(' · ')

export function getRegionalKind(product) {
  if (!product) return null
  const code = String(product.code || product.sku || '').toUpperCase()
  const cat = product.categorySlug
  const sub = product.subcategorySlug
  if (cat === 'wedding-invitations') return 'wedding'
  if (code === 'TPS-F-01' || (cat === 'favours' && sub === 'potli')) return 'potli'
  if (cat === 'digital-invitations' && sub === 'animated-invitation') return 'animated'
  if (cat === 'digital-invitations' && sub === 'image-invitation') return 'static-digital'
  if (cat === 'nikkahnama') return 'nikkahnama'
  return null
}

function RegionGrid({ items, renderValue, suffix, basePath }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
      {items.map((entry) => (
        <Link
          key={entry.countryCode}
          to={`${entry.prefix}${basePath}`}
          className="rounded-lg border border-paperstory-maroon/15 bg-white px-2.5 py-1.5 text-[11px] text-paperstory-charcoal hover:border-paperstory-maroon/40 transition"
        >
          <div className="flex items-center justify-between gap-1">
            <span>{entry.flag} {entry.shortName}</span>
            <span className="font-bold text-paperstory-maroon">{renderValue(entry)}</span>
          </div>
          {suffix && suffix(entry)}
        </Link>
      ))}
    </div>
  )
}

export default function RegionalProductPricing({ product, countryCode, compact = false }) {
  const location = useLocation()
  const kind = getRegionalKind(product)
  if (!kind) return null

  const cleanBasePath = location.pathname.replace(/^\/en-[a-z]{2}/i, '') || '/shop'

  if (kind === 'wedding') {
    const active = getWeddingInviteStartingPrice(countryCode)
    if (compact) {
      return active ? (
        <p className="mt-1 font-sans text-xs sm:text-sm font-bold text-paperstory-maroon">
          Starting {active.compactLabel}
        </p>
      ) : (
        <div className="mt-1 space-y-0.5">
          <p className="font-sans text-[11px] sm:text-xs font-bold text-paperstory-maroon">
            Starting Prices / Per Set
          </p>
          <p className="font-sans text-[10px] leading-snug text-paperstory-charcoal/75">
            {WEDDING_COMPACT_LINE}
          </p>
        </div>
      )
    }

    return (
      <div className="rounded-xl bg-paperstory-wash border border-paperstory-maroon/20 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-paperstory-maroon">
            {active ? `${active.flag} ${active.name} Starting Price` : '💰 Starting Price / Per Set'}
          </div>
          <div className="flex items-center gap-2">
            <InlineRegionSelect countryCode={countryCode} />
            <span className="text-[10px] font-medium text-paperstory-charcoal/65">Min. 25 sets</span>
          </div>
        </div>
        {active ? (
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-sans text-xl sm:text-2xl font-bold text-paperstory-maroon">
              Starting {active.compactLabel}
            </span>
          </div>
        ) : (
          <RegionGrid
            items={WEDDING_INVITE_STARTING_PRICES.map((e) => ({
              ...e,
              converted: formatStartingCardCurrency(e.pkr, e.currency),
            }))}
            basePath={cleanBasePath}
            renderValue={(e) => e.converted}
            suffix={(e) =>
              e.currency !== 'PKR' ? (
                <div className="text-[9px] font-mono text-paperstory-charcoal/55">PKR {e.pkr} / Per Set</div>
              ) : null
            }
          />
        )}
        <p className="text-[11px] text-paperstory-charcoal/65 font-sans">
          Tailored quote based on your exact quantity, cardstock GSM, foil finishes &amp; envelope liners.
        </p>
      </div>
    )
  }

  if (kind === 'potli') {
    const active = getPotliStartingPrice(countryCode)
    if (compact) {
      return active ? (
        <p className="mt-1 font-sans text-xs sm:text-sm font-bold text-paperstory-maroon">
          Starting {active.converted}
        </p>
      ) : (
        <p className="mt-1 font-sans text-[11px] sm:text-xs font-semibold text-paperstory-maroon">
          Starting: PK PKR 350 · Other Countries PKR 500 eq.
        </p>
      )
    }

    return (
      <div className="rounded-xl bg-paperstory-wash border border-paperstory-maroon/20 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-paperstory-maroon">
            {active ? `${active.flag} ${active.name} Starting Price` : '💰 Potli Favours — Starting Prices'}
          </div>
          <InlineRegionSelect countryCode={countryCode} />
        </div>
        {active ? (
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-sans text-xl sm:text-2xl font-bold text-paperstory-maroon">
              Starting {active.converted}
            </span>
          </div>
        ) : (
          <RegionGrid
            items={POTLI_ALL_COUNTRY_PRICES}
            basePath={cleanBasePath}
            renderValue={(e) => e.converted}
            suffix={(e) =>
              e.currency !== 'PKR' ? (
                <div className="text-[9px] font-mono text-paperstory-charcoal/55">Base: PKR {e.pkr}</div>
              ) : null
            }
          />
        )}
      </div>
    )
  }

  if (kind === 'animated') {
    const active = getAnimatedInvitePricing(countryCode)
    if (compact) {
      return active ? (
        <p className="mt-1 font-sans text-xs sm:text-sm font-bold text-paperstory-maroon">
          Starting {active.converted}
        </p>
      ) : (
        <p className="mt-1 font-sans text-[11px] sm:text-xs font-semibold text-paperstory-maroon">
          Starting: PK PKR 15,000 · Other Regions PKR 20,000 eq.
        </p>
      )
    }

    return (
      <div className="rounded-xl bg-paperstory-wash border border-paperstory-maroon/20 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-paperstory-maroon">
            {active ? `${active.flag} ${active.name} Animated Invite Pricing` : '🎬 Animated Invites — Starting Prices'}
          </div>
          <InlineRegionSelect countryCode={countryCode} />
        </div>
        {active ? (
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-sans text-xl sm:text-2xl font-bold text-paperstory-maroon">
              Starting {active.converted}
            </span>
          </div>
        ) : (
          <RegionGrid
            items={ANIMATED_ALL_COUNTRY_PRICES}
            basePath={cleanBasePath}
            renderValue={(e) => e.converted}
            suffix={(e) =>
              e.currency !== 'PKR' ? (
                <div className="text-[9px] font-mono text-paperstory-charcoal/55">Base: PKR {e.pkr.toLocaleString()}</div>
              ) : null
            }
          />
        )}
        <p className="text-[11px] text-paperstory-charcoal/70 font-sans">
          Pakistan starts from PKR 15,000 · Other regions start from PKR 20,000 (18k–20k range by customization).
        </p>
      </div>
    )
  }

  if (kind === 'static-digital') {
    const active = getStaticDigitalInvitePricing(countryCode)
    if (compact) {
      return active ? (
        <div className="mt-1 space-y-0.5">
          <p className="font-sans text-[11px] sm:text-xs font-bold text-paperstory-maroon">
            Our Design: {active.ourConverted} · Custom: {active.customConverted}
          </p>
        </div>
      ) : (
        <p className="mt-1 font-sans text-[10px] sm:text-[11px] font-semibold text-paperstory-maroon">
          PK: PKR 6,000 / 9,000 · Other Countries: PKR 9,000 / 12,000 eq.
        </p>
      )
    }

    return (
      <div className="rounded-xl bg-paperstory-wash border border-paperstory-maroon/20 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-paperstory-maroon">
            {active ? `${active.flag} ${active.name} Digital / E-Invites Pricing` : '💌 Digital / E-Invites Pricing'}
          </div>
          <InlineRegionSelect countryCode={countryCode} />
        </div>
        {active ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-lg bg-white border border-paperstory-maroon/15 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-paperstory-charcoal/65 font-semibold">Our Design</div>
              <div className="text-base sm:text-lg font-bold text-paperstory-maroon">{active.ourConverted} each</div>
            </div>
            <div className="rounded-lg bg-white border border-paperstory-maroon/15 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-paperstory-charcoal/65 font-semibold">Customised Design</div>
              <div className="text-base sm:text-lg font-bold text-paperstory-maroon">{active.customConverted} each</div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="rounded-lg bg-white border border-paperstory-maroon/15 p-2.5 text-xs">
              <div className="font-bold text-paperstory-maroon mb-1">🇵🇰 For Pakistan</div>
              <div>Our design: <strong>PKR 6,000</strong> each · Customised design: <strong>PKR 9,000</strong> each</div>
            </div>
            <div className="rounded-lg bg-white border border-paperstory-maroon/15 p-2.5 text-xs space-y-1.5">
              <div className="font-bold text-paperstory-maroon">🌍 For Other Countries (Our Design / Customised Design)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {STATIC_DIGITAL_ALL_COUNTRY_PRICES.filter((e) => e.countryCode !== 'PK').map((entry) => (
                  <Link
                    key={entry.countryCode}
                    to={`${entry.prefix}${cleanBasePath}`}
                    className="rounded border border-paperstory-maroon/15 px-2 py-1 text-[10px] hover:border-paperstory-maroon/40 transition"
                  >
                    <div className="font-semibold">{entry.flag} {entry.shortName}</div>
                    <div className="font-bold text-paperstory-maroon">{entry.ourConverted} / {entry.customConverted}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="rounded-lg bg-white/80 border border-paperstory-maroon/10 p-2.5 text-[11px] text-paperstory-charcoal/85 space-y-1">
          <div className="font-bold text-paperstory-maroon uppercase text-[10px] tracking-wider">What You Get:</div>
          {STATIC_DIGITAL_INCLUDES.map((line) => (
            <div key={line}>• {line}</div>
          ))}
        </div>
      </div>
    )
  }

  if (kind === 'nikkahnama') {
    const active = getNikkahnamaPricing(countryCode)
    if (compact) {
      return active ? (
        <p className="mt-1 font-sans text-xs sm:text-sm font-bold text-paperstory-maroon">
          {active.converted} <span className="text-[10px] font-normal text-paperstory-charcoal/70">(Without frame)</span>
        </p>
      ) : (
        <p className="mt-1 font-sans text-[11px] sm:text-xs font-semibold text-paperstory-maroon">
          PK: PKR 4,500 · Other Countries: PKR 6,500 eq. (Without frame)
        </p>
      )
    }

    return (
      <div className="rounded-xl bg-paperstory-wash border border-paperstory-maroon/20 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-paperstory-maroon">
            {active ? `${active.flag} ${active.name} Nikkahnama Price` : '📜 Nikkahnama Pricing'}
          </div>
          <div className="flex items-center gap-2">
            <InlineRegionSelect countryCode={countryCode} />
            <span className="text-[10px] font-semibold text-paperstory-charcoal/75">
              Size: 12 by 18 inches · Without frame
            </span>
          </div>
        </div>
        {active ? (
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-sans text-xl sm:text-2xl font-bold text-paperstory-maroon">
              {active.converted}
            </span>
            <span className="text-xs font-medium text-paperstory-charcoal/75">(Without frame)</span>
          </div>
        ) : (
          <RegionGrid
            items={NIKKAHNAMA_ALL_COUNTRY_PRICES}
            basePath={cleanBasePath}
            renderValue={(e) => e.converted}
            suffix={(e) => (
              <div className="text-[9px] font-mono text-paperstory-charcoal/55">
                {e.currency !== 'PKR' ? `PKR ${e.pkr.toLocaleString()} · ` : ''}Without frame
              </div>
            )}
          />
        )}
      </div>
    )
  }

  return null
}
