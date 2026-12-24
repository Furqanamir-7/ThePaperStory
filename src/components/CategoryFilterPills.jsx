import { useLocation } from 'react-router-dom'
import PillsBar from './PillsBar'
import { shopCategories } from '../data/products'
import { getLocaleFromPath, isRegionalHubPath, localizedPath } from '../config/locales'

const PRODUCTS_HASH = '#shop-products'

export default function CategoryFilterPills({ activeSlug = null }) {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const items = [
    {
      key: 'all',
      label: 'All',
      to: localizedPath(activeLocale, '/shop'),
      active: activeSlug === null,
    },
    ...shopCategories.map((cat) => {
      const catPath = `/shop/${cat.slug}`
      const target = isRegionalHubPath(catPath) ? localizedPath(activeLocale, catPath) : catPath
      return {
        key: cat.id,
        label: cat.shortLabel,
        to: `${target}${PRODUCTS_HASH}`,
        active: activeSlug === cat.slug,
      }
    }),
  ]

  return <PillsBar items={items} ariaLabel="Filter by category" />
}
