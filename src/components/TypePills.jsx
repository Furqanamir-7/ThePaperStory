import { useLocation } from 'react-router-dom'
import PillsBar from './PillsBar'
import { getLocaleFromPath, localizedPath } from '../config/locales'

const PRODUCTS_HASH = '#shop-products'

export default function TypePills({ category, subcategory, activeTypeSlug = null }) {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  if (!category || !subcategory?.types?.length) return null

  const base = localizedPath(activeLocale, `/shop/${category.slug}/${subcategory.slug}`)

  const items = [
    {
      key: 'all',
      label: 'All',
      to: `${base}${PRODUCTS_HASH}`,
      active: activeTypeSlug === null,
    },
    ...subcategory.types.map((type) => ({
      key: type.slug,
      label: type.label,
      to: `${base}/${type.slug}${PRODUCTS_HASH}`,
      active: activeTypeSlug === type.slug,
    })),
  ]

  return <PillsBar items={items} ariaLabel="Filter by occasion" static />
}
