import { useLocation } from 'react-router-dom'
import PillsBar from './PillsBar'
import { getLocaleFromPath, localizedPath } from '../config/locales'

const PRODUCTS_HASH = '#shop-products'

export default function SubcategoryPills({ category, activeSubSlug = null }) {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  if (!category?.subcategories?.length) return null

  const items = [
    {
      key: 'all',
      label: 'All',
      to: `${localizedPath(activeLocale, `/shop/${category.slug}`)}${PRODUCTS_HASH}`,
      active: activeSubSlug === null,
    },
    ...category.subcategories.map((sub) => ({
      key: sub.slug,
      label: sub.label,
      to: `${localizedPath(activeLocale, `/shop/${category.slug}/${sub.slug}`)}${PRODUCTS_HASH}`,
      active: activeSubSlug === sub.slug,
    })),
  ]

  return <PillsBar items={items} ariaLabel="Filter by subcategory" />
}
