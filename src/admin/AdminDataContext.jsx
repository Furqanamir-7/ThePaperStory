import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import importedGallery from '../data/imported-desktop-gallery.json';
import { SEO_WEDDING } from '../data/seo-product-names';
import { ACCESSORIES_ADDONS_GALLERY, products as codebaseProducts, shopCategories } from '../data/products';
import { stripAutoAddedDetails, CATEGORY_INITIALS } from '../data/product-metadata';
import {
  syncCatalogToSupabase,
  fetchCatalogFromSupabase,
  supabaseAdmin,
  fetchOrdersFromSupabaseAdmin,
  createOrderInSupabaseAdmin,
  updateOrderInSupabaseAdmin,
  deleteOrderInSupabaseAdmin,
  fetchInquiriesFromSupabaseAdmin,
  updateInquiryStatusInSupabaseAdmin,
  deleteInquiryInSupabaseAdmin,
} from '../utils/supabase';

const AdminDataContext = createContext(null);

const STORAGE_KEY = 'tps_admin_data_v3';
const LEGACY_STORAGE_KEY_V2 = 'tps_admin_data_v2';
const LEGACY_STORAGE_KEY = 'tps_admin_data_v1';

const DEFAULT_CATEGORIES = (shopCategories || []).map((cat, idx) => ({
  id: cat.id || `cat-${idx + 1}`,
  name: cat.label || cat.name,
  slug: cat.slug,
  description: cat.description || `${cat.label} collection`,
  position: idx + 1,
  visible: true,
  subcategories: cat.subcategories || [],
}));

const DEFAULT_MARQUEE = {
  enabled: true,
  speed: 'medium',
  direction: 'left',
  pauseOnHover: true,
  bgColor: '#A62341',
  textColor: '#FFFFFF',
  items: [
    { id: 'm-1', text: 'LUXURY WEDDING INVITATIONS', active: true },
    { id: 'm-2', text: 'BESPOKE STATIONERY', active: true },
    { id: 'm-3', text: 'CUSTOM DESIGNING, PRINTING & PACKAGING', active: true },
    { id: 'm-4', text: 'WORLDWIDE SHIPPING', active: true },
    { id: 'm-5', text: 'NIKKAH CERTIFICATES', active: true },
    { id: 'm-6', text: 'ANIMATED VIDEO INVITATIONS', active: true },
    { id: 'm-7', text: 'WAX SEALS & ACCESSORIES', active: true },
  ]
};

const DEFAULT_PAYMENTS = [
  {
    id: 'pay-cod',
    name: 'Cash on Delivery (Pakistan)',
    type: 'Cash on Delivery',
    instructions: 'Pay in cash to the courier upon delivery of your parcel.',
    accountDetails: '',
    requireProof: false,
    active: true,
    displayOrder: 1,
  },
  {
    id: 'pay-bank',
    name: 'Direct Bank Transfer',
    type: 'Bank Transfer',
    instructions: 'Transfer the 50% advance order amount to our official HBL bank account and send receipt on WhatsApp.',
    accountDetails: 'Bank: HBL (Habib Bank Limited) | Title: Fatima Ahsan | Account #: 50097918251603 | IBAN: PK33HABB0050097918251603 | Lahore, Pakistan',
    requireProof: true,
    active: true,
    displayOrder: 2,
  },
  {
    id: 'pay-wallet',
    name: 'JazzCash / Easypaisa',
    type: 'Mobile Wallet',
    instructions: 'Send money to our mobile account and provide the Transaction ID or screenshot.',
    accountDetails: 'Title: Furqan Amir | JazzCash/Easypaisa: 0314-4392928',
    requireProof: true,
    active: true,
    displayOrder: 3,
  }
];

const DEFAULT_DEALS = [
  {
    id: 'deal-1',
    title: 'Wedding Season Launch',
    code: 'WEDDING10',
    type: 'percentage',
    value: 10,
    bannerText: '✨ Enjoy 10% OFF on all luxury wedding invitation suites with code WEDDING10',
    startsAt: '2026-10-01',
    endsAt: '2026-12-31',
    active: true,
  }
];

const DEFAULT_REVIEWS = [
  { id: 'rev-1', productName: 'Royal Mughal Botanical Suite', customerName: 'Ayesha & Hamza', rating: 5, text: 'The paper quality and foil stamping exceeded all our expectations! Everyone praised our wedding cards.', date: '2026-10-24', status: 'published', verified: true },
  { id: 'rev-2', productName: 'Vintage Lace Dream Suite', customerName: 'Zainab Fatima', rating: 5, text: 'Customized exactly the way we requested. The wax seals and envelope liners were breathtaking.', date: '2026-10-20', status: 'published', verified: true },
  { id: 'rev-3', productName: 'Illuminated Nikkah Certificate', customerName: 'Bilal Tariq', rating: 5, text: 'Such an heirloom piece to keep forever. Delivered securely in a velvet folder.', date: '2026-10-15', status: 'published', verified: true },
  { id: 'rev-4', productName: 'Animated Video E-Invite', customerName: 'Maham Khan', rating: 5, text: 'Our guests absolutely loved the digital invite! Fast delivery in 24 hours.', date: '2026-10-10', status: 'published', verified: true },
];

const DEFAULT_SETTINGS = {
  storeName: 'The Paper Story',
  tagline: 'More than paper. Designed to be remembered.',
  contactEmail: 'thepaperstoryc@gmail.com',
  whatsappNumber: '+923144392928',
  currency: 'PKR',
  orderPrefix: 'TPS',
  lowStockThreshold: 10,
  maintenanceMode: false,
  heroDesktopVideo: '/hero-section.mp4',
  heroMobileVideo: '/hero-showcase-mobile.mp4',
  heroDesktopZoom: 100,
  heroMobileZoom: 100,
  heroOverlayDarkness: 20,
  googleAnalyticsId: '',
  metaPixelId: '',
};

const MISMATCHED_WI_IMAGES = new Set([
  '/wedding-invites/design-7/18.jpg',
  '/wedding-invites/design-7/19.jpg',
  '/wedding-invites/design-16/07.jpg',
  '/wedding-invites/design-26/05.jpg',
  '/wedding-invites/design-42/05.jpg',
  '/wedding-invites/design-52/05.jpg',
  '/wedding-invites/design-56/05.jpg',
])

const DROPPED_DUP_WI_IMAGES = new Set([
  ...MISMATCHED_WI_IMAGES,
  '/wedding-invites/design-5/07.jpg',
  '/wedding-invites/design-7/10.jpg',
  '/wedding-invites/design-7/11.jpg',
  '/wedding-invites/design-7/12.jpg',
  '/wedding-invites/design-7/13.jpg',
  '/wedding-invites/design-7/14.jpg',
  '/wedding-invites/design-7/15.jpg',
  '/wedding-invites/design-7/16.jpg',
  '/wedding-invites/design-7/17.jpg',
  '/wedding-invites/design-9/07.jpg',
  '/wedding-invites/design-9/08.jpg',
  '/wedding-invites/design-9/09.jpg',
  '/wedding-invites/design-9/10.jpg',
  '/wedding-invites/design-9/11.jpg',
  '/wedding-invites/design-10/06.jpg',
  '/wedding-invites/design-10/07.jpg',
  '/wedding-invites/design-10/08.jpg',
  '/wedding-invites/design-10/09.jpg',
  '/wedding-invites/design-10/14.jpg',
  '/wedding-invites/design-10/15.jpg',
  '/wedding-invites/design-11/04.jpg',
  '/wedding-invites/design-12/07.jpg',
  '/wedding-invites/design-12/08.jpg',
  '/wedding-invites/design-12/09.jpg',
  '/wedding-invites/design-12/10.jpg',
  '/wedding-invites/design-12/13.jpg',
  '/wedding-invites/design-12/14.jpg',
  '/wedding-invites/design-12/15.jpg',
  '/wedding-invites/design-12/16.jpg',
  '/wedding-invites/design-13/06.jpg',
  '/wedding-invites/design-13/07.jpg',
  '/wedding-invites/design-13/08.jpg',
  '/wedding-invites/design-13/09.jpg',
  '/wedding-invites/design-13/10.jpg',
  '/wedding-invites/design-13/11.jpg',
  '/wedding-invites/design-13/12.jpg',
  '/wedding-invites/design-13/13.jpg',
  '/wedding-invites/design-13/14.jpg',
  '/wedding-invites/design-14/05.jpg',
  '/wedding-invites/design-14/07.jpg',
  '/wedding-invites/design-14/08.jpg',
  '/wedding-invites/design-14/09.jpg',
  '/wedding-invites/design-14/10.jpg',
  '/wedding-invites/design-16/05.jpg',
  '/wedding-invites/design-20/06.jpg',
  '/wedding-invites/design-20/14.jpg',
  '/wedding-invites/design-20/15.jpg',
  '/wedding-invites/design-20/22.jpg',
  '/wedding-invites/design-20/23.jpg',
  '/wedding-invites/design-20/24.jpg',
  '/wedding-invites/design-32/16.jpg',
  '/wedding-invites/design-32/17.jpg',
  '/wedding-invites/design-32/18.jpg',
  '/wedding-invites/design-32/19.jpg',
  '/wedding-invites/design-32/20.jpg',
  '/wedding-invites/design-33/12.jpg',
  '/wedding-invites/design-33/13.jpg',
  '/wedding-invites/design-42/01.jpg',
  '/wedding-invites/design-42/03.jpg',
  '/wedding-invites/design-43/01.jpg',
  '/wedding-invites/design-43/05.jpg',
  '/wedding-invites/design-51/01.jpg',
  '/wedding-invites/design-51/02.jpg',
  '/wedding-invites/design-51/03.jpg',
  '/wedding-invites/design-51/04.jpg',
  '/wedding-invites/design-51/05.jpg',
  '/wedding-invites/design-52/01.jpg',
  '/wedding-invites/design-52/02.jpg',
  '/wedding-invites/design-52/03.jpg',
  '/wedding-invites/design-52/04.jpg',
  '/wedding-invites/design-53/01.jpg',
  '/wedding-invites/design-53/02.jpg',
  '/wedding-invites/design-53/03.jpg',
  '/wedding-invites/design-53/04.jpg',
  '/wedding-invites/design-53/05.jpg',
  '/wedding-invites/design-54/01.jpg',
  '/wedding-invites/design-54/02.jpg',
  '/wedding-invites/design-54/03.jpg',
  '/wedding-invites/design-54/04.jpg',
  '/wedding-invites/design-54/05.jpg',
  '/wedding-invites/design-55/01.jpg',
  '/wedding-invites/design-55/02.jpg',
  '/wedding-invites/design-55/03.jpg',
  '/wedding-invites/design-55/04.jpg',
  '/wedding-invites/design-55/05.jpg',
  '/wedding-invites/design-56/01.jpg',
  '/wedding-invites/design-56/02.jpg',
  '/wedding-invites/design-56/03.jpg',
  '/wedding-invites/design-56/04.jpg',
  '/wedding-invites/design-58/01.jpg',
  '/wedding-invites/design-58/02.jpg',
  '/wedding-invites/design-58/03.jpg',
  '/wedding-invites/design-58/04.jpg',
  '/wedding-invites/design-58/05.jpg',
  '/wedding-invites/design-59/01.jpg',
  '/wedding-invites/design-60/01.jpg',
  '/wedding-invites/design-60/02.jpg',
  '/wedding-invites/design-60/03.jpg',
  '/wedding-invites/design-60/04.jpg',
  '/wedding-invites/design-60/05.jpg',
  '/wedding-invites/design-61/02.jpg',
  '/wedding-invites/design-61/03.jpg',
  '/wedding-invites/design-61/04.jpg',
  '/wedding-invites/design-61/05.jpg',
  '/wedding-invites/design-62/01.jpg',
  '/wedding-invites/design-62/02.jpg',
  '/wedding-invites/design-62/03.jpg',
  '/wedding-invites/design-62/04.jpg',
  '/wedding-invites/design-62/05.jpg',
  '/wedding-invites/design-63/01.jpg',
  '/wedding-invites/design-63/02.jpg',
  '/wedding-invites/design-63/03.jpg',
  '/wedding-invites/design-64/01.jpg',
  '/wedding-invites/design-64/02.jpg',
  '/wedding-invites/design-64/03.jpg',
  '/wedding-invites/design-64/04.jpg',
  '/wedding-invites/design-64/05.jpg',
  '/wedding-invites/design-65/01.jpg',
  '/wedding-invites/design-65/02.jpg',
  '/wedding-invites/design-65/03.jpg',
  '/wedding-invites/design-65/04.jpg',
  '/wedding-invites/design-65/05.jpg',
  '/wedding-invites/design-66/01.jpg',
  '/wedding-invites/design-66/02.jpg',
  '/wedding-invites/design-66/03.jpg',
  '/wedding-invites/design-66/04.jpg',
  '/wedding-invites/design-66/05.jpg',
])

// Keyed by immutable product ID so admin reordering/renumbering never corrupts or re-merges wrong cards
const MERGED_WI_ID_INTO = {
  'prod-41': 'prod-11',
  'prod-51': 'prod-11',
  'prod-50': 'prod-22',
  'prod-57': 'prod-31',
  'prod-58': 'prod-32',
  'prod-44': 'prod-8',
  'prod-53': 'prod-27',
  'prod-45': 'prod-9',
  'prod-47': 'prod-34',
  'prod-36': 'prod-16',
  'prod-48': 'prod-16',
  'prod-37': 'prod-17',
  'prod-43': 'prod-33',
  'prod-46': 'prod-wi-69',
  'prod-52': 'prod-26',
  'prod-54': 'prod-28',
  'prod-56': 'prod-30',
  'prod-55': 'prod-29',
}

// Strip folders that previously leaked into the wrong design targets
const STRIP_WI_FOLDERS_BY_ID = {
  'prod-22': ['/wedding-invites/design-50/', '/wedding-invites/design-63/'],
  'prod-11': ['/wedding-invites/design-50/', '/wedding-invites/design-64/'],
  'prod-8': ['/wedding-invites/design-54/'],
  'prod-27': ['/wedding-invites/design-68/'],
}

// Merged duplicates across Packaging (`TPS-PK-*`) and removed duplicate Eid cards in Eidi / Gifting Envelopes
const MERGED_PACKAGING_ID_INTO = {
  'prod-145': 'prod-143',
  'prod-148': 'prod-146',
  'prod-149': 'prod-146',
  'prod-150': 'prod-146',
  'prod-154': 'prod-151',
  'prod-158': 'prod-156',
  'prod-159': 'prod-156',
}

const REMOVED_DUP_OTHER_IDS = new Set([
  'prod-122', // TPS-GET-11 duplicates Greeting Cards TPS-GC-01
  'prod-211', // TPS-EE-11 duplicates Greeting Cards TPS-GC-01
  'prod-139', // TPS-REG-02 duplicates TPS-REG-01 (Ramadan calendar) and TPS-REG-03 (Eidi)
  'prod-140', // TPS-REG-03 recycled TPS-EE-01 and TPS-GC-01 photos
  'prod-114', // TPS-REG-06 exact duplicate of TPS-EE-03
  'prod-115', // TPS-REG-04 exact duplicate of TPS-EE-04
  'prod-118', // TPS-REG-07 exact duplicate of TPS-EE-07
  'prod-119', // TPS-REG-05 exact duplicate of TPS-EE-08
  'prod-112', // TPS-GET-01 exact duplicate of TPS-EE-01
  'prod-117', // TPS-GET-06 exact duplicate of TPS-EE-06
  'prod-120', // TPS-GET-09 exact duplicate of TPS-EE-09
  'prod-121', // TPS-GET-10 exact duplicate of TPS-EE-10
  'prod-123', // TPS-GET-12 recycled packaging paper bag photo (TPS-PK-07)
  'prod-124', // TPS-GET-13 placeholder Nikkah/event photos (not gift tags)
  'prod-125', // TPS-GET-14 placeholder wedding invite/cake photos (not gift tags)
  'prod-126', // TPS-S-21 exact duplicate of TPS-S-01 (diaries/01-01..02)
  'prod-127', // TPS-S-23 exact duplicate of TPS-S-02/03 (diaries/02-01, 03-01)
  'prod-128', // TPS-S-22 recycled TPS-S-04 (diaries/04-01) + unrelated moment-09
  'prod-131', // Old duplicate TPS-GC-03 (same Sabr/Shukr/Tawakkul design collapsed into TPS-GC-02)
  'prod-132', // Old duplicate TPS-GC-04 (same Sabr/Shukr/Tawakkul design collapsed into TPS-GC-02)
  'prod-133', // Old duplicate TPS-GC-05 (same Sabr/Shukr/Tawakkul design collapsed into TPS-GC-02)
  'prod-134', // Old duplicate TPS-GC-06 (same Sabr/Shukr/Tawakkul design collapsed into TPS-GC-02)
  'prod-135', // Old duplicate TPS-GC-07 (same Sabr/Shukr/Tawakkul design collapsed into TPS-GC-02)
  'prod-136', // Old duplicate TPS-GC-08 (same Sabr/Shukr/Tawakkul design collapsed into TPS-GC-02)
  'prod-137', // Old duplicate TPS-GC-09 (same Sabr/Shukr/Tawakkul design collapsed into TPS-GC-02)
])

const REMOVED_DUP_OTHER_CODES = new Set([
  'TPS-GET-11', 'TPS-EE-11', 'TPS-REG-02', 'TPS-REG-03', 'TPS-REG-04', 'TPS-REG-05', 'TPS-REG-06', 'TPS-REG-07',
  'TPS-GET-01', 'TPS-GET-06', 'TPS-GET-09', 'TPS-GET-10', 'TPS-GET-12', 'TPS-GET-13', 'TPS-GET-14',
  'TPS-S-21', 'TPS-S-22', 'TPS-S-23',
  'TPS-GC-09',
])

const SPLIT_OUT_WI_PATTERNS_BY_ID = {
  'prod-7': ['/wedding-invites/design-7/extra-'],
  'prod-32': ['/wedding-invites/design-33/extra-'],
  'prod-6': ['/wedding-invites/design-6/extra-'],
}

const MAHNOOR_AHMED_73_IMAGES = [
  '/wedding-invites/design-73/03.jpg',
  '/wedding-invites/design-73/02.jpg',
  '/wedding-invites/design-73/04.jpg',
  '/wedding-invites/design-73/05.jpg',
  '/wedding-invites/design-73/06.jpg',
  '/wedding-invites/design-73/07.jpg',
  '/wedding-invites/design-73/08.jpg',
  '/wedding-invites/design-73/09.jpg',
  '/wedding-invites/design-73/10.jpg',
]

const MUQADDAS_HAIDER_73_IMAGES = [
  '/wedding-invites/design-73/11.jpg',
  '/wedding-invites/design-73/12.jpg',
  '/wedding-invites/design-73/13.jpg',
  '/wedding-invites/design-73/14.jpg',
  '/wedding-invites/design-73/15.jpg',
  '/wedding-invites/design-73/16.jpg',
  '/wedding-invites/design-73/17.jpg',
  '/wedding-invites/design-73/01.jpg',
]

const WETRANSFER_2026_PRODUCTS = [
  // Favours — Baby Boy Announcement Box (7 unique angles)
  {
    id: 'prod-wt-f-22',
    code: 'TPS-F-22',
    sku: 'TPS-F-22',
    name: 'Hot Air Balloon Baby Boy Announcement Box',
    slug: 'hot-air-balloon-baby-boy-announcement-box',
    category: 'Favours',
    categorySlug: 'favours',
    categoryId: 'favours',
    subcategory: 'Box Favours',
    subcategorySlug: 'box-favours',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Personalised pastel "We are Blessed! With a Baby Boy!" announcement favour box featuring hot air balloon, crib, clouds, and star illustrations. Customised with baby name and event details.',
    images: Array.from({ length: 7 }, (_, i) => `/favours/baby-announcement-boy-box/${String(i + 1).padStart(2, '0')}.jpg`),
    image: '/favours/baby-announcement-boy-box/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  // Greeting Cards — 6 new Eid Mubarak designs (TPS-GC-03..08; TPS-GC-01 untouched, TPS-GC-02 is Sabr/Shukr/Tawakkul)
  {
    id: 'prod-wt-gc-03',
    code: 'TPS-GC-03',
    sku: 'TPS-GC-03',
    name: 'Starry Night & Tulips Eid Mubarak Card',
    slug: 'starry-night-tulips-eid-mubarak-card',
    category: 'Greeting Cards',
    categorySlug: 'greeting-cards',
    categoryId: 'greeting-cards',
    subcategory: 'All Cards',
    subcategorySlug: 'all-cards',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Deep navy starry night Eid Mubarak greeting card featuring Urdu calligraphy, crescent moon, and bright red and orange tulip illustrations.',
    images: ['/greeting/eid-mubarak-cards/01.jpg'],
    image: '/greeting/eid-mubarak-cards/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-gc-04',
    code: 'TPS-GC-04',
    sku: 'TPS-GC-04',
    name: 'Peach Rooh Afza Festive Eid Mubarak Card',
    slug: 'peach-rooh-afza-festive-eid-mubarak-card',
    category: 'Greeting Cards',
    categorySlug: 'greeting-cards',
    categoryId: 'greeting-cards',
    subcategory: 'All Cards',
    subcategorySlug: 'all-cards',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Playful peach Eid Mubarak greeting card with Urdu calligraphy, floral border, and nostalgic Rooh Afza bottle illustration.',
    images: ['/greeting/eid-mubarak-cards/02.jpg'],
    image: '/greeting/eid-mubarak-cards/02.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-gc-05',
    code: 'TPS-GC-05',
    sku: 'TPS-GC-05',
    name: 'Pastel Pink Mosque & Palms Eid Mubarak Card',
    slug: 'pastel-pink-mosque-palms-eid-mubarak-card',
    category: 'Greeting Cards',
    categorySlug: 'greeting-cards',
    categoryId: 'greeting-cards',
    subcategory: 'All Cards',
    subcategorySlug: 'all-cards',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Pastel pink Eid Mubarak greeting card illustrated with colourful mosque domes, palm trees, crescent moon, and fluffy clouds.',
    images: ['/greeting/eid-mubarak-cards/03.jpg'],
    image: '/greeting/eid-mubarak-cards/03.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-gc-06',
    code: 'TPS-GC-06',
    sku: 'TPS-GC-06',
    name: 'Emerald Night Crescent Eid Mubarak Card',
    slug: 'emerald-night-crescent-eid-mubarak-card',
    category: 'Greeting Cards',
    categorySlug: 'greeting-cards',
    categoryId: 'greeting-cards',
    subcategory: 'All Cards',
    subcategorySlug: 'all-cards',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Rich emerald night Eid Mubarak greeting card showcasing glowing cityscape domes, palm leaves, golden crescent moon, and starry skies.',
    images: ['/greeting/eid-mubarak-cards/04.jpg'],
    image: '/greeting/eid-mubarak-cards/04.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-gc-07',
    code: 'TPS-GC-07',
    sku: 'TPS-GC-07',
    name: 'Cream Floral Domes Eid Mubarak Card',
    slug: 'cream-floral-domes-eid-mubarak-card',
    category: 'Greeting Cards',
    categorySlug: 'greeting-cards',
    categoryId: 'greeting-cards',
    subcategory: 'All Cards',
    subcategorySlug: 'all-cards',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Warm cream Eid Mubarak greeting card with Urdu calligraphy, daisy floral border, twinkling stars, and colourful mosque domes.',
    images: ['/greeting/eid-mubarak-cards/05.jpg'],
    image: '/greeting/eid-mubarak-cards/05.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-gc-08',
    code: 'TPS-GC-08',
    sku: 'TPS-GC-08',
    name: 'Smiling Crescent Moon & Lanterns Eid Mubarak Card',
    slug: 'smiling-crescent-moon-lanterns-eid-mubarak-card',
    category: 'Greeting Cards',
    categorySlug: 'greeting-cards',
    categoryId: 'greeting-cards',
    subcategory: 'All Cards',
    subcategorySlug: 'all-cards',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Cheerful illustrated Eid Mubarak greeting card with a smiling golden crescent moon, hanging lanterns, stars, and pastel mosque silhouettes.',
    images: ['/greeting/eid-mubarak-cards/06.jpg'],
    image: '/greeting/eid-mubarak-cards/06.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  // Eidi and Money Envelopes — 8 new designs (TPS-EE-12..19; TPS-EE-11 remains blocked as legacy duplicate)
  {
    id: 'prod-wt-ee-12',
    code: 'TPS-EE-12',
    sku: 'TPS-EE-12',
    name: 'Teal Cross-Stitch Floral Eidi Envelope',
    slug: 'teal-cross-stitch-floral-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Teal cross-stitch floral Eid Mubarak money envelope with scalloped flap and printed artwork on front and back.',
    images: ['/eidi/eid-2026-design-1/01.jpg', '/eidi/eid-2026-design-1/02.jpg'],
    image: '/eidi/eid-2026-design-1/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-ee-13',
    code: 'TPS-EE-13',
    sku: 'TPS-EE-13',
    name: 'Cream Cross-Stitch Rose Eidi Envelope',
    slug: 'cream-cross-stitch-rose-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Cream cross-stitch rose Eid Mubarak money envelope featuring burgundy Urdu calligraphy and matching patterned back.',
    images: ['/eidi/eid-2026-design-2/01.jpg', '/eidi/eid-2026-design-2/02.jpg'],
    image: '/eidi/eid-2026-design-2/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-ee-14',
    code: 'TPS-EE-14',
    sku: 'TPS-EE-14',
    name: 'Black & Red Carnation Eidi Envelope',
    slug: 'black-red-carnation-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Bold black Eid Mubarak money envelope scattered with crimson carnations and golden Urdu calligraphy.',
    images: ['/eidi/eid-2026-design-3/01.jpg', '/eidi/eid-2026-design-3/02.jpg'],
    image: '/eidi/eid-2026-design-3/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-ee-15',
    code: 'TPS-EE-15',
    sku: 'TPS-EE-15',
    name: 'Crimson Peony Scalloped Eidi Envelope',
    slug: 'crimson-peony-scalloped-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Deep crimson scalloped money envelope printed with vibrant pink peonies and emerald botanical leaves.',
    images: ['/eidi/eid-2026-design-4/01.jpg'],
    image: '/eidi/eid-2026-design-4/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-ee-16',
    code: 'TPS-EE-16',
    sku: 'TPS-EE-16',
    name: 'Blush Floral Border Eidi Envelope',
    slug: 'blush-floral-border-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Soft ivory Eid Mubarak money envelope framed in blush rose vines with crimson Urdu calligraphy and scalloped trim.',
    images: ['/eidi/eid-2026-design-5/01.jpg', '/eidi/eid-2026-design-5/02.jpg'],
    image: '/eidi/eid-2026-design-5/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-ee-17',
    code: 'TPS-EE-17',
    sku: 'TPS-EE-17',
    name: 'Fuchsia Pomegranate Botanical Eidi Envelope',
    slug: 'fuchsia-pomegranate-botanical-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Vibrant fuchsia Eid Mubarak money envelope detailed with maroon botanical pomegranate motifs and crisp white calligraphy.',
    images: ['/eidi/eid-2026-design-6/01.jpg', '/eidi/eid-2026-design-6/02.jpg'],
    image: '/eidi/eid-2026-design-6/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-ee-18',
    code: 'TPS-EE-18',
    sku: 'TPS-EE-18',
    name: 'Ivory Floral Frame Eidi Envelope',
    slug: 'ivory-floral-frame-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Minimal ivory Eid Mubarak money envelope with delicate crimson blossom wreath border and scalloped vine flap.',
    images: ['/eidi/eid-2026-design-7/01.jpg', '/eidi/eid-2026-design-7/02.jpg'],
    image: '/eidi/eid-2026-design-7/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-ee-19',
    code: 'TPS-EE-19',
    sku: 'TPS-EE-19',
    name: 'Pastel Pink Border Eidi Envelope',
    slug: 'pastel-pink-border-eidi-envelope',
    category: 'Eidi and Money Envelopes',
    categorySlug: 'eidi-envelopes',
    categoryId: 'eidi-envelopes',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Soft pastel blush Eid Mubarak money envelope framed with a dainty floral mosaic border and magenta Urdu calligraphy.',
    images: ['/eidi/eid-2026-design-8/01.jpg', '/eidi/eid-2026-design-8/02.jpg'],
    image: '/eidi/eid-2026-design-8/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  // Wedding Invitations — 4 new designs (TPS-WI-45..48)
  {
    id: 'prod-wt-wi-45',
    code: 'TPS-WI-45',
    sku: 'TPS-WI-45',
    designNumber: 71,
    name: 'Blush Peony Corner Wedding Invitation',
    slug: 'blush-peony-corner-wedding-invitation',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Romantic ivory wedding invitation suite framed with soft blush peony floral corners and coordinated printed envelopes.',
    images: Array.from({ length: 9 }, (_, i) => `/wedding-invites/design-71/${String(i + 1).padStart(2, '0')}.jpg`),
    image: '/wedding-invites/design-71/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-wi-46',
    code: 'TPS-WI-46',
    sku: 'TPS-WI-46',
    designNumber: 72,
    name: 'Crimson Rosebud Vellum Wedding Invitation',
    slug: 'crimson-rosebud-vellum-wedding-invitation',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Bespoke wedding invitation suite featuring botanical rosebud vellum jacket, crimson satin ribbon, floral lined envelope, and custom monogram seal.',
    images: Array.from({ length: 10 }, (_, i) => `/wedding-invites/design-72/${String(i + 1).padStart(2, '0')}.jpg`),
    image: '/wedding-invites/design-72/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-wi-47',
    code: 'TPS-WI-47',
    sku: 'TPS-WI-47',
    designNumber: 73,
    name: 'Terracotta Arch & Swan Lake Mughal Suite',
    slug: 'terracotta-arch-swan-lake-mughal-suite',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Bespoke Mughal wedding suite pairing terracotta sandstone arches, serene lotus lake swans, banana-leaf scalloped envelope, and gold monogram seal.',
    images: MAHNOOR_AHMED_73_IMAGES,
    image: MAHNOOR_AHMED_73_IMAGES[0],
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-wi-48',
    code: 'TPS-WI-48',
    sku: 'TPS-WI-48',
    designNumber: 74,
    name: 'Deckled Gold Leaf Ivory Wedding Invitation',
    slug: 'deckled-gold-leaf-ivory-wedding-invitation',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Handmade textured ivory wedding invitation suite with deckled edges, hand-applied gold leaf gilding, matching name tags, and custom floral monogram seal.',
    images: Array.from({ length: 12 }, (_, i) => `/wedding-invites/design-74/${String(i + 1).padStart(2, '0')}.jpg`),
    image: '/wedding-invites/design-74/01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-wi-49',
    code: 'TPS-WI-49',
    sku: 'TPS-WI-49',
    designNumber: 75,
    name: 'Burgundy Rose Scalloped Monogram Suite',
    slug: 'burgundy-rose-scalloped-monogram-suite',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Deep burgundy and ivory floral wedding invitation suite featuring scalloped monogram insert, floral lined envelope, and satin ribbon detailing.',
    images: Array.from({ length: 14 }, (_, i) => `/wedding-invites/design-7/extra-${String(i + 1).padStart(2, '0')}.jpg`),
    image: '/wedding-invites/design-7/extra-01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-wi-50',
    code: 'TPS-WI-50',
    sku: 'TPS-WI-50',
    designNumber: 76,
    name: 'Crimson & Gold Mughal Lotus Arch Suite',
    slug: 'crimson-gold-mughal-lotus-arch-suite',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Traditional Mughal lotus border wedding invitation framed in crimson, pastel pink, and sage trellis with yellow trim and custom red wax seal.',
    images: Array.from({ length: 8 }, (_, i) => `/wedding-invites/design-33/extra-${String(i + 1).padStart(2, '0')}.jpg`),
    image: '/wedding-invites/design-33/extra-01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-wi-51',
    code: 'TPS-WI-51',
    sku: 'TPS-WI-51',
    designNumber: 77,
    name: 'Blossom Bird & Vellum Ribbon Wedding Suite',
    slug: 'blossom-bird-vellum-ribbon-wedding-suite',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Delicate pastel blossom branch and songbird wedding invitation suite paired with a translucent Save the Date vellum wrap and cream satin bow.',
    images: Array.from({ length: 8 }, (_, i) => `/wedding-invites/design-6/extra-${String(i + 1).padStart(2, '0')}.jpg`),
    image: '/wedding-invites/design-6/extra-01.jpg',
    createdAt: '2026-12-30T17:15:00.000Z',
  },
  {
    id: 'prod-wt-wi-52',
    code: 'TPS-WI-52',
    sku: 'TPS-WI-52',
    designNumber: 78,
    name: 'Mughal Floral & Banana Leaf Ribbon Suite',
    slug: 'mughal-floral-banana-leaf-ribbon-suite',
    category: 'Wedding Invitations',
    categorySlug: 'wedding-invitations',
    categoryId: 'wedding-invitations',
    price: 'Price on Request',
    numericPrice: 0,
    type: 'physical',
    isNew: true,
    description: 'Opulent Mughal garden wedding suite pairing pastel pink floral arches, lush banana leaf panels, Save the Date vellum overlay, and deep red satin ribbon.',
    images: MUQADDAS_HAIDER_73_IMAGES,
    image: MUQADDAS_HAIDER_73_IMAGES[0],
    createdAt: '2026-12-30T17:15:00.000Z',
  },
]

const DROPPED_OTHER_IMAGES = new Set([
  // Eidi & Gifting Envelopes (keep 1 front + 1 back)
  '/eidi/design-1/02.jpg',
  '/eidi/design-1/04.jpg',
  '/eidi/design-1/05.jpg',
  '/eidi-envelopes/money-envelope-2/02.jpg',
  '/eidi-envelopes/money-envelope-2/03.jpg',
  '/eidi-envelopes/money-envelope-2/05.jpg',
  // Packaging intra-product & merged duplicate images
  '/packaging/personalized-tags/01.jpg',
  '/packaging/personalized-tags/05.jpg',
  '/packaging/event-stickers/03.jpg',
  '/packaging/event-stickers/04.jpg',
  '/packaging/event-stickers/05.jpg',
  '/packaging/paper-bags-style-2/01.jpg',
  '/packaging/paper-bags-style-2/02.jpg',
  '/packaging/paper-bags-style-2/03.jpg',
  '/packaging/paper-bags-style-3/03.jpg',
  '/packaging/paper-bags-style-3/04.jpg',
  '/packaging/paper-bags-style-4/01.jpg',
  '/packaging/paper-bags-style-4/02.jpg',
  '/packaging/paper-bags-style-4/03.jpg',
  '/packaging/gift-tags-collection-2/01.jpg',
  '/packaging/gift-tags-collection-2/02.jpg',
  '/packaging/gift-tags-collection-2/03.jpg',
  '/packaging/business-cards-1/01.jpg',
  '/packaging/business-cards-1/02.jpg',
  '/packaging/business-cards-1/03.jpg',
  '/packaging/business-cards-2/01.jpg',
  '/packaging/business-cards-2/04.jpg',
  '/packaging/business-cards-2/05.jpg',
  // Ramadan Calendar, Post Cards & Stationery intra-product duplicates
  '/stationary/ramadan-calendar/03.jpg',
  '/postcards/artisan-collection/05.jpg',
  '/stationary/pens/cute-hello-kitty-printed-gel-pen/02.jpg',
  '/stationary/pens/strawberry-kawaii-gel-pen/02.jpg',
  // Favours exact MD5 intra-product duplicates & leaked round-tin photos in TPS-F-14 (belong to TPS-F-17)
  '/favours/flower-shaped-favours/07.jpg',
  '/favours/flower-shaped-favours/09.jpg',
  '/favours/mithai-tin-1/02.jpg',
  '/favours/mithai-tin-1/04.jpg',
  '/favours/mithai-tin-1/05.jpg',
  // Packaging exact MD5 intra-product duplicates
  '/packaging/paper-bags-style-3/01.jpg',
  '/packaging/paper-bags-style-3/02.jpg',
  '/packaging/gift-tags-collection-2/05.jpg',
  '/packaging/business-cards-2/03.jpg',
  '/packaging/business-cards-1/05.jpg',
])

// Media IDs from merged TPS-WI-37 (`prod-36`) that duplicate TPS-WI-22 (`design-17/02.jpg`)
const DROPPED_MERGED_MEDIA_URLS = new Set([
  '/api/media?id=media_b2567b605ea9942b_195103',
])

const IMAGE_INVITE_DEFAULT_DESCRIPTION =
  'High-definition e-card invitation tailored for instant sharing on WhatsApp and social media with interactive maps and RSVP integration.\n\nWhat you get: \nPDF, JPEG, PNG (files) \nSent to you on email and WhatsApp as well\n\nFirst pages/Initial pages are separately charged';

const IMAGE_INVITE_DEFAULT_SPECS = [
  { label: 'Size', value: '1920x1080px' },
  { label: 'File Format', value: 'PDF, JPEG, PNG' },
];

const ANIMATED_INVITE_DEFAULT_DESCRIPTION =
  'High-definition Digital Invitation tailored for instant sharing on WhatsApp and social media with interactive maps and RSVP integration.';

const ANIMATED_INVITE_DEFAULT_SPECS = [
  { label: 'Size', value: '1920x1080px' },
  { label: 'File Format', value: 'mp4' },
];

const DIGITAL_SUBCATEGORY_LABELS = {
  'image-invitation': 'E-Invite/Image Invitation',
  'animated-invitation': 'Animated Video Invitation',
  'website-invitation': 'Wedding Invitation Website',
};

const DIGITAL_CATEGORY_DESCRIPTION =
  'Explore our collection of digital wedding invitations, from elegant digital invitation cards and animated e-invites to personalized wedding invitation websites. Beautifully designed and easy to share with your guests.';

function normalizeUpdatedCategories(catsList = []) {
  return (catsList || []).map((c) => {
    if (!c || c.slug !== 'digital-invitations') return c;
    return {
      ...c,
      description: DIGITAL_CATEGORY_DESCRIPTION,
      ...(Array.isArray(c.subcategories)
        ? {
            subcategories: c.subcategories.map((sub) => {
              const nextLabel = DIGITAL_SUBCATEGORY_LABELS[sub?.slug];
              return nextLabel ? { ...sub, label: nextLabel } : sub;
            }),
          }
        : {}),
    };
  });
}

function normalizeUpdatedCatalogProducts(productsList = []) {
  const seenImg = new Set()
  const seenActiveCodes = new Set()
  const extraImagesByTargetId = new Map()

  // Sync template details edited on TPS-DI-01 / TPS-DI-02 across all Image Invitations
  const diTemplates = (productsList || []).filter(
    (p) =>
      p &&
      p.categorySlug === 'digital-invitations' &&
      p.subcategorySlug === 'image-invitation' &&
      ['TPS-DI-01', 'TPS-DI-02'].includes(String(p.code || p.sku || '').toUpperCase())
  )
  diTemplates.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
  const diSource = diTemplates[0] || null
  const diSourceUpdatedMs = diSource?.updatedAt
    ? new Date(diSource.updatedAt).getTime()
    : Date.parse('2026-12-29T09:44:37.309Z')
  const diRawSpecs =
    Array.isArray(diSource?.specifications) && diSource.specifications.length > 0
      ? diSource.specifications
      : IMAGE_INVITE_DEFAULT_SPECS
  const diSpecsWith1920 = diRawSpecs.map((s) =>
    /^size$/i.test(String(s?.label || '').trim()) && String(s?.value || '').trim() === '1080x1920px'
      ? { ...s, value: '1920x1080px' }
      : s
  )
  const diSharedDetails = {
    description: diSource?.description || IMAGE_INVITE_DEFAULT_DESCRIPTION,
    specifications: diSpecsWith1920,
    cardSize: diSource?.cardSize === '1080x1920px' || !diSource?.cardSize ? '1920x1080px' : diSource.cardSize,
    cardStock: diSource?.cardStock ?? '',
    envelopeStock: diSource?.envelopeStock ?? '',
    printTechnique: diSource?.printTechnique ?? '',
    minQuantity: diSource?.minQuantity ?? 25,
    productionTime: diSource?.productionTime ?? '20–30 working days',
  }

  // Sync template details from TPS-DI-14 / TPS-DI-13 across all Animated Video Invitations
  const animTemplates = (productsList || []).filter(
    (p) =>
      p &&
      p.categorySlug === 'digital-invitations' &&
      p.subcategorySlug === 'animated-invitation' &&
      ['TPS-DI-13', 'TPS-DI-14'].includes(String(p.code || p.sku || '').toUpperCase())
  )
  animTemplates.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
  const animSource = animTemplates[0] || null
  const animSourceUpdatedMs = animSource?.updatedAt
    ? new Date(animSource.updatedAt).getTime()
    : Date.parse('2026-12-29T19:42:42.319Z')
  const animRawSpecs =
    Array.isArray(animSource?.specifications) && animSource.specifications.length > 0
      ? animSource.specifications
      : ANIMATED_INVITE_DEFAULT_SPECS
  const animSpecsWith1920 = animRawSpecs.map((s) =>
    /^size$/i.test(String(s?.label || '').trim()) && String(s?.value || '').trim() === '1080x1920px'
      ? { ...s, value: '1920x1080px' }
      : s
  )
  const animSharedDetails = {
    description: animSource?.description || ANIMATED_INVITE_DEFAULT_DESCRIPTION,
    specifications: animSpecsWith1920,
    cardSize: animSource?.cardSize === '1080x1920px' || !animSource?.cardSize ? '1920x1080px' : animSource.cardSize,
    cardStock: animSource?.cardStock ?? '',
    envelopeStock: animSource?.envelopeStock ?? '',
    printTechnique: animSource?.printTechnique ?? '',
    minQuantity: animSource?.minQuantity ?? 25,
    productionTime: animSource?.productionTime ?? '20–30 working days',
  }

  for (const p of productsList || []) {
    if (!p) continue
    const pid = String(p.id || '')
    const targetId =
      p.categorySlug === 'wedding-invitations'
        ? MERGED_WI_ID_INTO[pid]
        : p.categorySlug === 'packaging'
          ? MERGED_PACKAGING_ID_INTO[pid]
          : null
    if (!targetId) continue
    const arr = extraImagesByTargetId.get(targetId) || []
    for (const src of p.images || (p.image ? [p.image] : [])) {
      if (src && !DROPPED_DUP_WI_IMAGES.has(src) && !DROPPED_MERGED_MEDIA_URLS.has(src) && !DROPPED_OTHER_IMAGES.has(src)) {
        arr.push(src)
      }
    }
    extraImagesByTargetId.set(targetId, arr)
  }

  return (productsList || [])
    .filter((p) => {
      if (!p) return false
      const pid = String(p.id || '')
      const nameLower = String(p.name || '').trim().toLowerCase()
      const img0 = String((p.images && p.images[0]) || p.image || '')
      if (p.categorySlug === 'wedding-invitations') {
        if (MERGED_WI_ID_INTO[pid]) return false
      }
      if (p.categorySlug === 'packaging' && MERGED_PACKAGING_ID_INTO[pid]) {
        return false
      }
      if (REMOVED_DUP_OTHER_IDS.has(pid)) {
        return false
      }
      // Remove duplicate Baby Announcement Favour card (TPS-F-06) while keeping primary TPS-F-02
      if (p.categorySlug === 'favours' && nameLower === 'luxury keepsake baby announcement gift box') {
        return false
      }
      if (p.categorySlug === 'favours') {
        const favMatch = img0.match(/\/favours\/([^/]+)\//i)
        if (favMatch) {
          const folderKey = `/favours/${favMatch[1].toLowerCase()}/`
          if (seenImg.has(folderKey)) return false
          seenImg.add(folderKey)
        }
      }
      // Prevent duplicate active design codes (e.g. duplicate TPS-WI-54, TPS-GET-11, TPS-EE-11) from ever re-appearing
      const activeCode = String(p.code || p.sku || '').trim().toUpperCase()
      if (activeCode) {
        if (REMOVED_DUP_OTHER_CODES.has(activeCode)) return false
        if (seenActiveCodes.has(activeCode)) return false
        seenActiveCodes.add(activeCode)
      }
      return true
    })
    .map((p) => {
      if (p.categorySlug === 'wedding-invitations' && Array.isArray(p.images)) {
        const pid = String(p.id || '')
        const stripPrefixes = [
          ...(STRIP_WI_FOLDERS_BY_ID[pid] || []),
          ...(SPLIT_OUT_WI_PATTERNS_BY_ID[pid] || []),
        ]
        const cleanedImgs = []
        const seenUrls = new Set()
        for (const src of p.images) {
          if (!src || DROPPED_DUP_WI_IMAGES.has(src)) continue
          if (stripPrefixes.some((pref) => String(src).includes(pref))) continue
          if (!seenUrls.has(src)) {
            cleanedImgs.push(src)
            seenUrls.add(src)
          }
        }
        for (const extraSrc of extraImagesByTargetId.get(pid) || []) {
          if (extraSrc && !seenUrls.has(extraSrc)) {
            cleanedImgs.push(extraSrc)
            seenUrls.add(extraSrc)
          }
        }
        if (pid === 'prod-wt-wi-47') {
          const isOldMerged = p.images.some((src) =>
            MUQADDAS_HAIDER_73_IMAGES.includes(String(src))
          )
          if (isOldMerged || /^Mughal Floral & Banana Leaf/i.test(String(p.name || ''))) {
            return {
              ...p,
              name: 'Terracotta Arch & Swan Lake Mughal Suite',
              slug: 'terracotta-arch-swan-lake-mughal-suite',
              description: 'Bespoke Mughal wedding suite pairing terracotta sandstone arches, serene lotus lake swans, banana-leaf scalloped envelope, and gold monogram seal.',
              images: MAHNOOR_AHMED_73_IMAGES,
              image: MAHNOOR_AHMED_73_IMAGES[0],
            }
          }
        }
        if (cleanedImgs.length !== p.images.length || cleanedImgs.some((src, idx) => src !== p.images[idx])) {
          return {
            ...p,
            images: cleanedImgs,
            image: cleanedImgs.includes(p.image) ? p.image : (cleanedImgs[0] || p.image),
          }
        }
      }
      if (p.categorySlug === 'greeting-cards' && String(p.id || '') === 'prod-130') {
        const singleDesignImgs = ['/postcards/01.jpg', '/postcards/03.jpg', '/postcards/04.jpg']
        return {
          ...p,
          name: 'Sabr · Shukr · Tawakkul Landscape Postcard Set',
          images: singleDesignImgs,
          image: singleDesignImgs[0],
        }
      }
      if (p.categorySlug === 'nikkahnama') {
        const nextSpecs = Array.isArray(p.specifications)
          ? p.specifications
              .filter((s) => !/presentation\s*folder/i.test(String(s?.label || '')))
              .map((s) => {
                if (/printing\s*technique/i.test(String(s?.label || ''))) {
                  return { ...s, value: 'Digital printing' }
                }
                if (/certificate\s*size/i.test(String(s?.label || ''))) {
                  return { ...s, value: '12 by 18 inches (Without frame)' }
                }
                return s
              })
          : p.specifications
        const nextIncluded = Array.isArray(p.whatsIncluded)
          ? p.whatsIncluded.filter((line) => !/presentation\s*folder/i.test(String(line || '')))
          : p.whatsIncluded
        return {
          ...p,
          specifications: nextSpecs,
          whatsIncluded: nextIncluded,
        }
      }
      if (p.categorySlug === 'digital-invitations' && p.subcategorySlug === 'image-invitation') {
        const pCode = String(p.code || p.sku || '').toUpperCase()
        const srcCode = String(diSource?.code || diSource?.sku || 'TPS-DI-01').toUpperCase()
        const pUpdatedMs = p.updatedAt ? new Date(p.updatedAt).getTime() : 0
        const hasOldBoilerplateDesc =
          !p.description ||
          /^High-definition digital video and e-card invitation/i.test(String(p.description).trim())
        const hasOldSizeOrSpecs =
          !Array.isArray(p.specifications) ||
          p.specifications.length === 0 ||
          p.specifications.some((s) => /card size|9k textured|art card|1080x1920px/i.test(`${s?.label || ''} ${s?.value || ''}`)) ||
          p.cardSize === '1080x1920px'
        if (pCode !== srcCode ? ((!pUpdatedMs || pUpdatedMs <= diSourceUpdatedMs) || hasOldBoilerplateDesc || hasOldSizeOrSpecs) : hasOldSizeOrSpecs) {
          return {
            ...p,
            description: pCode !== srcCode && (hasOldBoilerplateDesc || !pUpdatedMs || pUpdatedMs <= diSourceUpdatedMs) ? diSharedDetails.description : p.description,
            specifications: hasOldSizeOrSpecs || !pUpdatedMs || pUpdatedMs <= diSourceUpdatedMs ? diSharedDetails.specifications : p.specifications,
            cardSize: diSharedDetails.cardSize,
            cardStock: diSharedDetails.cardStock,
            envelopeStock: diSharedDetails.envelopeStock,
            printTechnique: diSharedDetails.printTechnique,
            minQuantity: diSharedDetails.minQuantity,
            productionTime: diSharedDetails.productionTime,
          }
        }
      }
      if (p.categorySlug === 'digital-invitations' && p.subcategorySlug === 'animated-invitation') {
        const pCode = String(p.code || p.sku || '').toUpperCase()
        const srcCode = String(animSource?.code || animSource?.sku || 'TPS-DI-14').toUpperCase()
        const pUpdatedMs = p.updatedAt ? new Date(p.updatedAt).getTime() : 0
        const hasOldBoilerplateDesc =
          !p.description ||
          /^High-definition digital video and e-card invitation/i.test(String(p.description).trim())
        const hasOldSpecsOrSize =
          !Array.isArray(p.specifications) ||
          p.specifications.length === 0 ||
          p.specifications.some((s) => /card size|9k textured|art card|1080x1920px/i.test(`${s?.label || ''} ${s?.value || ''}`)) ||
          p.cardSize === '1080x1920px'
        if (pCode !== srcCode ? ((!pUpdatedMs || pUpdatedMs <= animSourceUpdatedMs) || hasOldBoilerplateDesc || hasOldSpecsOrSize) : hasOldSpecsOrSize) {
          return {
            ...p,
            description: pCode !== srcCode && (hasOldBoilerplateDesc || !pUpdatedMs || pUpdatedMs <= animSourceUpdatedMs) ? animSharedDetails.description : p.description,
            specifications: hasOldSpecsOrSize || !pUpdatedMs || pUpdatedMs <= animSourceUpdatedMs ? animSharedDetails.specifications : p.specifications,
            cardSize: animSharedDetails.cardSize,
            cardStock: animSharedDetails.cardStock,
            envelopeStock: animSharedDetails.envelopeStock,
            printTechnique: animSharedDetails.printTechnique,
            minQuantity: animSharedDetails.minQuantity,
            productionTime: animSharedDetails.productionTime,
          }
        }
      }
      if (p.categorySlug === 'packaging' && Array.isArray(p.images)) {
        const pid = String(p.id || '')
        const cleanedImgs = []
        const seenUrls = new Set()
        for (const src of p.images) {
          if (!src || DROPPED_OTHER_IMAGES.has(src)) continue
          if (!seenUrls.has(src)) {
            cleanedImgs.push(src)
            seenUrls.add(src)
          }
        }
        for (const extraSrc of extraImagesByTargetId.get(pid) || []) {
          if (extraSrc && !DROPPED_OTHER_IMAGES.has(extraSrc) && !seenUrls.has(extraSrc)) {
            cleanedImgs.push(extraSrc)
            seenUrls.add(extraSrc)
          }
        }
        if (cleanedImgs.length !== p.images.length || cleanedImgs.some((src, idx) => src !== p.images[idx])) {
          return {
            ...p,
            images: cleanedImgs,
            image: cleanedImgs.includes(p.image) ? p.image : (cleanedImgs[0] || p.image),
          }
        }
      }
      if (
        (p.categorySlug === 'eidi-envelopes' ||
          (p.categorySlug === 'gifting-envelopes-tags' && p.subcategorySlug === 'gifting-envelopes')) &&
        Array.isArray(p.images)
      ) {
        const cleanedImgs = []
        const seenUrls = new Set()
        let staticPhotoCount = 0
        for (const src of p.images) {
          if (!src || DROPPED_OTHER_IMAGES.has(src) || seenUrls.has(src)) continue
          const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(String(src))
          if (!isVideo) {
            if (staticPhotoCount >= 2) continue
            staticPhotoCount += 1
          }
          cleanedImgs.push(src)
          seenUrls.add(src)
        }
        if (cleanedImgs.length > 0 && cleanedImgs.length !== p.images.length) {
          return {
            ...p,
            images: cleanedImgs,
            image: cleanedImgs.includes(p.image) ? p.image : (cleanedImgs[0] || p.image),
          }
        }
      }
      if (Array.isArray(p.images) && p.images.length > 0) {
        const deduped = Array.from(new Set(p.images.filter((src) => Boolean(src) && !DROPPED_OTHER_IMAGES.has(src))))
        if (deduped.length > 0 && deduped.length !== p.images.length) {
          return {
            ...p,
            images: deduped,
            image: deduped.includes(p.image) ? p.image : (deduped[0] || p.image),
          }
        }
      }
      return p
    })
}

function seedInitialProducts() {
  const list = [];

  if (codebaseProducts && Array.isArray(codebaseProducts) && codebaseProducts.length > 0) {
    codebaseProducts.forEach((p, idx) => {
      const code = p.code || p.sku || `TPS-${p.id}`;
      const numPrice = p.price ? Number(String(p.price).replace(/[^0-9.]/g, '')) || 0 : 0;
      list.push({
        id: `prod-${p.id || idx}`,
        code: code,
        sku: code,
        designNumber: p.designNumber || null,
        name: p.name || `Product ${code}`,
        slug: p.slug || (p.name ? p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : `product-${code}`),
        category: p.category || 'Stationery',
        categorySlug: p.categorySlug || 'wedding-invitations',
        categoryId: p.categorySlug || 'cat-1',
        subcategory: p.subcategory || null,
        subcategorySlug: p.subcategorySlug || null,
        price: p.showPrice && p.price ? p.price : 'Price on Request',
        numericPrice: numPrice,
        salePrice: null,
        stock: 50,
        status: 'Active',
        featured: Boolean(p.featured || (p.designNumber && p.designNumber <= 6)),
        isNew: Boolean(p.isNew),
        type: p.categorySlug === 'digital-invitations' ? 'digital' : 'physical',
        description: stripAutoAddedDetails(p.description || ''),
        shortDescription: p.shortDescription || p.description?.slice(0, 120) || '',
        whatsIncluded: p.whatsIncluded || [],
        seoKeywords: p.seoKeywords || [],
        ...(p.specifications ? { specifications: p.specifications } : {}),
        ...(p.cardSize !== undefined ? { cardSize: p.cardSize } : {}),
        ...(p.cardStock !== undefined ? { cardStock: p.cardStock } : {}),
        ...(p.envelopeStock !== undefined ? { envelopeStock: p.envelopeStock } : {}),
        ...(p.printTechnique !== undefined ? { printTechnique: p.printTechnique } : {}),
        images: p.images || (p.image ? [p.image] : []),
        badge: p.badge || null,
        rating: 5.0,
        reviewCount: 3,
        createdAt: new Date().toISOString(),
      });
    });
    WETRANSFER_2026_PRODUCTS.forEach((wp) => {
      list.push({
        stock: 50,
        status: 'Active',
        featured: false,
        salePrice: null,
        shortDescription: wp.description?.slice(0, 120) || '',
        whatsIncluded: [],
        seoKeywords: [],
        badge: 'New',
        rating: 5.0,
        reviewCount: 0,
        ...wp,
      });
    });
    return list;
  }

  // Fallback if codebaseProducts is not loaded
  return [];
}

export function AdminDataProvider({ children }) {
  const [data, setData] = useState(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEY_V2) ||
        localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        parsed.settings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };

        // Ensure all DEFAULT_CATEGORIES (especially cat-5 Premium Add-ons) exist in categories unless deleted
        const deletedCatSet = new Set((parsed.deletedCategoryIds || []).map((x) => String(x).toLowerCase()));
        if (parsed.categories && Array.isArray(parsed.categories)) {
          const catSlugs = new Set(parsed.categories.map((c) => c.slug));
          DEFAULT_CATEGORIES.forEach((dc) => {
            const dcId = String(dc.id).toLowerCase();
            const dcSlug = String(dc.slug).toLowerCase();
            if (!catSlugs.has(dc.slug) && !deletedCatSet.has(dcId) && !deletedCatSet.has(dcSlug)) {
              parsed.categories.push(dc);
            }
          });
        } else {
          parsed.categories = DEFAULT_CATEGORIES.filter(
            (dc) => !deletedCatSet.has(String(dc.id).toLowerCase()) && !deletedCatSet.has(String(dc.slug).toLowerCase())
          );
        }

        const seeded = seedInitialProducts();
        const existingById = new Map();
        const existingByCode = new Map();
        (parsed.products || []).forEach((p) => {
          if (p.id && REMOVED_DUP_OTHER_IDS.has(String(p.id))) return;
          if (p.id) existingById.set(String(p.id), p);
          if (p.code) existingByCode.set(String(p.code).toUpperCase(), p);
          if (p.sku) existingByCode.set(String(p.sku).toUpperCase(), p);
        });

        // Strictly respect deleted products: deleted items must NEVER be resurrected
        const deletedProductIds = new Set((parsed.deletedProductIds || []).map((x) => String(x).toUpperCase()));

        // Guarantee seeded products exist unless deleted by admin, while strictly preserving any edits
        const mergedProducts = [];
        seeded.forEach((s) => {
          const sId = String(s.id).toUpperCase();
          const sCode = (s.code || s.sku || '').toUpperCase();
          if (
            deletedProductIds.has(sId) ||
            (sCode && deletedProductIds.has(sCode)) ||
            MERGED_WI_ID_INTO[String(s.id)] ||
            MERGED_PACKAGING_ID_INTO[String(s.id)] ||
            REMOVED_DUP_OTHER_IDS.has(String(s.id))
          ) {
            return; // Stay deleted / merged
          }
          const byIdMatch = existingById.get(String(s.id));
          const sameCat = byIdMatch && (Boolean(byIdMatch.movedAt) || !byIdMatch.categorySlug || !s.categorySlug || byIdMatch.categorySlug === s.categorySlug);
          const sameFavourFolder =
            !sameCat ||
            s.categorySlug !== 'favours' ||
            String(byIdMatch.images?.[0] || '').split('/')[2] === String(s.images?.[0] || '').split('/')[2];
          // Never fall back to mutable TPS-WI-XX code matching for wedding invitations (prevents cross-card cloning after reorders)
          const existing =
            (sameCat && sameFavourFolder ? byIdMatch : null) ||
            (s.categorySlug === 'wedding-invitations' ? null : existingByCode.get(sCode));
          if (existing) {
            const isFavour = s.categorySlug === 'favours';
            const keepCustomCode = Boolean(existing.updatedAt || existing.sortOrder != null);
            const resolvedCode = keepCustomCode ? (existing.code || existing.sku || s.code) : s.code;
            mergedProducts.push({
              ...s,
              ...existing, // PRESERVES ALL CLIENT EDITS (description, price, images, custom options, etc.)
              id: s.id,
              code: resolvedCode,
              sku: keepCustomCode ? (existing.sku || resolvedCode) : (s.sku || s.code),
              designNumber: keepCustomCode ? (existing.designNumber ?? s.designNumber) : s.designNumber,
              name: (isFavour && (!existing.updatedAt || existing.name?.includes('Design') || existing.name?.includes('Customised'))) ? s.name : (existing.name || s.name),
              categorySlug: existing.categorySlug || s.categorySlug,
            });
          } else {
            mergedProducts.push(s);
          }
        });

        // Also preserve any manually added custom products from admin panel
        const seededIds = new Set(seeded.map((s) => String(s.id)));
        const userCreatedProducts = (parsed.products || []).filter(
          (p) => p.id && !seededIds.has(String(p.id)) && !deletedProductIds.has(String(p.id).toUpperCase())
        );

        parsed.products = [...mergedProducts, ...userCreatedProducts];
        if (parsed.products.some((p) => Number.isFinite(p.sortOrder))) {
          parsed.products.sort((a, b) => (a.sortOrder ?? 999999) - (b.sortOrder ?? 999999));
        }

        // Build lookup map for latest code-defined add-ons to refresh names and media
        const addonLookup = {};
        if (ACCESSORIES_ADDONS_GALLERY && Array.isArray(ACCESSORIES_ADDONS_GALLERY)) {
          ACCESSORIES_ADDONS_GALLERY.forEach((item, idx) => {
            const num = idx + 1;
            const code = (item.code || `TPS-ACC-${String(num).padStart(2, '0')}`).toLowerCase();
            addonLookup[code] = item;
            if (item.slug) addonLookup[item.slug.toLowerCase()] = item;
            addonLookup[`prod-acc-${num}`] = item;
          });
        }

        // Upgrade, synchronize and normalize all products
        if (parsed.products && Array.isArray(parsed.products)) {
          parsed.products = parsed.products.map((p) => {
            const sku = p.sku || p.code;
            const match = (sku || p.id || '').match(/TPS-WI-(\d+)/i) || (p.images?.[0] || '').match(/wedding-invites\/design-(\d+)/i);
            const num = match ? Number(match[1]) : (p.designNumber || null);
            const resolvedCode = p.code || sku || (num ? `TPS-WI-${String(num).padStart(2, '0')}` : null);
            const resolvedCategorySlug = p.categorySlug || (num ? 'wedding-invitations' : undefined);
            const updated = {
              ...p,
              code: resolvedCode || p.code,
              sku: sku || resolvedCode,
              ...(resolvedCategorySlug ? { categorySlug: resolvedCategorySlug } : {}),
              ...(num ? { designNumber: num } : {}),
            };

            // Synchronize wedding names
            if (num && SEO_WEDDING[num] && (!p.name || /^Design \d+$/i.test(p.name) || /^Luxury Wedding Suite/i.test(p.name) || /^Wedding Invitation Design/i.test(p.name))) {
              updated.name = SEO_WEDDING[num];
            }

            // Synchronize Add-ons with fresh codebase media and names without overwriting admin edits
            const pKey = (resolvedCode || sku || p.slug || p.id || '').toLowerCase();
            if (addonLookup[pKey]) {
              const fresh = addonLookup[pKey];
              updated.name = p.name || fresh.name;
              updated.images = (p.images && p.images.length > 0) ? p.images : fresh.images;
              updated.description = p.description || fresh.description;
              updated.category = 'Premium Add-ons';
              updated.categorySlug = 'accessories-add-ons';
              updated.categoryId = 'cat-5';
              if (fresh.badge && !p.badge) updated.badge = fresh.badge;
            }

            return updated;
          });
        }
        parsed.categories = normalizeUpdatedCategories(parsed.categories);
        parsed.products = normalizeUpdatedCatalogProducts(parsed.products);
        // Orders are loaded from public.orders when signed in as admin (never stored in catalog localStorage)
        parsed.orders = [];

        return parsed;
      }
    } catch (e) {
      console.warn('Could not read admin data from localStorage:', e);
    }

    return {
      products: seedInitialProducts(),
      categories: DEFAULT_CATEGORIES,
      deletedProductIds: [],
      deletedCategoryIds: [],
      orders: [],
      reviews: DEFAULT_REVIEWS,
      deals: DEFAULT_DEALS,
      marquee: DEFAULT_MARQUEE,
      payments: DEFAULT_PAYMENTS,
      settings: DEFAULT_SETTINGS,
      media: [
        '/wedding-invites/cover.jpg',
        '/e-invites/wedding-static-01.png',
        '/stationary/Pretty Pink Tulip Spiral Mini Diary - 1150.jpg',
      ],
    };
  });

  // Cloud synchronization state
  const [syncStatus, setSyncStatus] = useState('synced'); // 'synced' | 'syncing' | 'offline' | 'auth-required'
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [inquiries, setInquiries] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const syncTimerRef = useRef(null);
  const isSyncingRef = useRef(false);
  const hasUserModifiedRef = useRef(false);
  const lastRemoteUpdatedAtRef = useRef(null);
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Pull live orders & inquiries from protected Supabase tables (requires authenticated admin session)
  const refreshOrders = useCallback(async () => {
    try {
      const { data: sessData } = await supabaseAdmin.auth.getSession();
      if (!sessData?.session) return { success: false, error: 'Not authenticated' };

      setOrdersLoading(true);
      setOrdersError('');
      const [ordRes, inqRes] = await Promise.all([
        fetchOrdersFromSupabaseAdmin(),
        fetchInquiriesFromSupabaseAdmin(),
      ]);

      if (ordRes.success) {
        setData((prev) => ({ ...prev, orders: ordRes.orders || [] }));
      } else {
        setOrdersError(ordRes.error || 'Could not load orders from Supabase.');
      }

      if (inqRes.success) {
        setInquiries(inqRes.inquiries || []);
      }

      setOrdersLoading(false);
      return ordRes;
    } catch (err) {
      setOrdersLoading(false);
      setOrdersError(err?.message || 'Could not load orders.');
      return { success: false, error: err?.message };
    }
  }, []);

  // Push to Supabase with API fallback (catalog only — orders live in public.orders)
  const pushToCloud = useCallback(async (currentData) => {
    try {
      setSyncStatus('syncing');
      const normalizedData = {
        ...currentData,
        products: normalizeUpdatedCatalogProducts(currentData?.products || []),
        categories: normalizeUpdatedCategories(currentData?.categories || []),
      };

      // 1. Try Supabase live sync as signed-in admin
      let sbResult = await syncCatalogToSupabase(normalizedData);
      if (!sbResult.success && !/sign-in|permission|42501/i.test(sbResult.error || '')) {
        // Brief pause and retry once for transient network glitches
        await new Promise((r) => setTimeout(r, 400));
        sbResult = await syncCatalogToSupabase(normalizedData);
      }

      if (sbResult.success) {
        setSyncStatus('supabase');
        setLastSyncedAt(new Date().toISOString());
        return;
      }

      if (/sign-in|permission|42501/i.test(sbResult.error || '')) {
        setSyncStatus('auth-required');
        return;
      }

      // 2. Safe fallback to /api/admin-data (only if server returns JSON)
      try {
        const { orders: _omit, ...catalogOnly } = normalizedData || {};
        const res = await fetch('/api/admin-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: catalogOnly, updatedBy: 'admin' }),
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const json = await res.json();
          if (json.success) {
            setSyncStatus('synced');
            setLastSyncedAt(json.updatedAt || new Date().toISOString());
            return;
          }
        }
      } catch (e) {
        // Ignored on static hosts
      }

      setSyncStatus('offline');
    } catch (err) {
      console.warn('Admin cloud sync note:', err);
      setSyncStatus('offline');
    }
  }, []);

  // Background pull from Supabase with safe /api/admin-data fallback
  const pullFromCloud = useCallback(async () => {
    if (isSyncingRef.current) return;
    // Never overwrite while the user is actively modifying form inputs
    if (hasUserModifiedRef.current) return;

    isSyncingRef.current = true;
    try {
      let remote = null;
      let remoteUpdatedAt = null;
      let isFromSupabase = false;

      // 1. Try Supabase first
      const sbRes = await fetchCatalogFromSupabase();
      if (sbRes.success && sbRes.data) {
        remote = sbRes.data;
        remoteUpdatedAt = sbRes.updatedAt;
        isFromSupabase = true;
      } else {
        // 2. Fallback to /api/admin-data
        try {
          const res = await fetch('/api/admin-data', { cache: 'no-store' });
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            const json = await res.json();
            if (json.exists && json.data) {
              remote = json.data;
              remoteUpdatedAt = json.updatedAt;
            }
          }
        } catch (apiErr) { }
      }

      if (remote) {
        if (remoteUpdatedAt && remoteUpdatedAt === lastRemoteUpdatedAtRef.current && !hasUserModifiedRef.current) {
          setSyncStatus(isFromSupabase ? 'supabase' : 'synced');
          return;
        }
        lastRemoteUpdatedAtRef.current = remoteUpdatedAt;

        setData((prev) => {
          // If the user modified while the fetch was in flight, protect their local state
          if (hasUserModifiedRef.current) return prev;

          const seeded = seedInitialProducts();
          const existingById = new Map();
          const existingByCode = new Map();

          // Merge deleted IDs so deletions are preserved cross-admin
          const combinedDeletedProd = Array.from(
            new Set([
              ...(prev.deletedProductIds || []),
              ...(remote.deletedProductIds || []),
            ])
          );
          const combinedDeletedCat = Array.from(
            new Set([
              ...(prev.deletedCategoryIds || []),
              ...(remote.deletedCategoryIds || []),
            ])
          );
          const deletedProdSet = new Set(combinedDeletedProd.map((x) => String(x).toUpperCase()));
          const deletedCatSet = new Set(combinedDeletedCat.map((x) => String(x).toLowerCase()));

          // Populate from remote products
          (remote.products || prev.products || []).forEach((p) => {
            if (p.id && REMOVED_DUP_OTHER_IDS.has(String(p.id))) return;
            if (p.id) existingById.set(String(p.id), p);
            if (p.code) existingByCode.set(String(p.code).toUpperCase(), p);
            if (p.sku) existingByCode.set(String(p.sku).toUpperCase(), p);
          });

          // Preserve any unpushed local client modifications (products with updatedAt)
          (prev.products || []).forEach((p) => {
            const id = String(p.id);
            const code = (p.code || p.sku || '').toUpperCase();
            if (p.updatedAt) {
              const existing = existingById.get(id) || (code && existingByCode.get(code));
              if (!existing?.updatedAt || new Date(p.updatedAt) > new Date(existing.updatedAt)) {
                existingById.set(id, p);
                if (code) existingByCode.set(code, p);
              }
            } else if (code === 'TPS-WI-01') {
              existingByCode.set(code, p);
            }
          });

          // Merge seeded: Never resurrect deleted products
          const merged = [];
          seeded.forEach((s) => {
            const sId = String(s.id).toUpperCase();
            const sCode = (s.code || s.sku || '').toUpperCase();
            if (
              deletedProdSet.has(sId) ||
              (sCode && deletedProdSet.has(sCode)) ||
              MERGED_WI_ID_INTO[String(s.id)] ||
              MERGED_PACKAGING_ID_INTO[String(s.id)] ||
              REMOVED_DUP_OTHER_IDS.has(String(s.id))
            ) {
              return; // Product was deleted or merged by an admin; keep it out
            }
            const byIdMatch = existingById.get(String(s.id));
            const sameCat = byIdMatch && (Boolean(byIdMatch.movedAt) || !byIdMatch.categorySlug || !s.categorySlug || byIdMatch.categorySlug === s.categorySlug);
            const sameFavourFolder =
              !sameCat ||
              s.categorySlug !== 'favours' ||
              String(byIdMatch.images?.[0] || '').split('/')[2] === String(s.images?.[0] || '').split('/')[2];
            // Never fall back to mutable TPS-WI-XX code matching for wedding invitations (prevents cross-card cloning after reorders)
            const existing =
              (sameCat && sameFavourFolder ? byIdMatch : null) ||
              (s.categorySlug === 'wedding-invitations' ? null : existingByCode.get(sCode));
            if (existing) {
              const isFavour = s.categorySlug === 'favours';
              const keepCustomCode = Boolean(existing.updatedAt || existing.sortOrder != null);
              const resolvedCode = keepCustomCode ? (existing.code || existing.sku || s.code) : s.code;
              merged.push({
                ...s,
                ...existing,
                id: s.id,
                code: resolvedCode,
                sku: keepCustomCode ? (existing.sku || resolvedCode) : (s.sku || s.code),
                designNumber: keepCustomCode ? (existing.designNumber ?? s.designNumber) : s.designNumber,
                name: (isFavour && (!existing.updatedAt || existing.name?.includes('Design') || existing.name?.includes('Customised'))) ? s.name : (existing.name || s.name),
              });
            } else {
              merged.push(s);
            }
          });

          const seededIds = new Set(seeded.map((s) => String(s.id)));
          const customProducts = (remote.products || prev.products || []).filter(
            (p) => p.id && !seededIds.has(String(p.id)) && !deletedProdSet.has(String(p.id).toUpperCase())
          );

          const cleanedProducts = normalizeUpdatedCatalogProducts(
            [...merged, ...customProducts].map((p) => ({
              ...p,
              description: stripAutoAddedDetails(p.description),
            }))
          );
          if (cleanedProducts.some((p) => Number.isFinite(p.sortOrder))) {
            cleanedProducts.sort((a, b) => (a.sortOrder ?? 999999) - (b.sortOrder ?? 999999));
          }

          // Handle categories respecting deleted list
          const rawCats = remote.categories || prev.categories || DEFAULT_CATEGORIES;
          const cleanedCats = normalizeUpdatedCategories(
            rawCats.filter(
              (c) => !deletedCatSet.has(String(c.id).toLowerCase()) && !deletedCatSet.has(String(c.slug).toLowerCase())
            )
          );

          const updated = {
            ...prev,
            ...remote,
            deletedProductIds: combinedDeletedProd,
            deletedCategoryIds: combinedDeletedCat,
            products: cleanedProducts,
            orders: prev.orders || [],
            categories: cleanedCats,
            settings: { ...DEFAULT_SETTINGS, ...(remote.settings || prev.settings) },
          };

          try {
            const { orders: _omitOrders, ...forCache } = updated;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(forCache));
          } catch (e) { }

          return updated;
        });

        setSyncStatus(isFromSupabase ? 'supabase' : 'synced');
        setLastSyncedAt(new Date().toISOString());
      } else {
        setSyncStatus('offline');
      }

      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        refreshOrders();
      }
    } catch (e) {
      console.warn('Could not pull from admin cloud:', e);
      setSyncStatus('offline');
    } finally {
      isSyncingRef.current = false;
    }
  }, [refreshOrders]);

  // Initial pull and admin-only periodic auto-sync (avoid polling & blocking storefront render)
  useEffect(() => {
    const isAdminRoute = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

    if (!isAdminRoute) {
      const idleTimer = setTimeout(() => {
        pullFromCloud();
      }, 250);
      return () => clearTimeout(idleTimer);
    }

    pullFromCloud();

    const { data: authSub } = supabaseAdmin.auth.onAuthStateChange((event, sess) => {
      if (sess?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED')) {
        refreshOrders();
      } else if (event === 'SIGNED_OUT') {
        setData((prev) => ({ ...prev, orders: [] }));
        setInquiries([]);
      }
    });

    const handleFocus = () => pullFromCloud();
    window.addEventListener('focus', handleFocus);

    const interval = setInterval(() => {
      pullFromCloud();
    }, 25000);

    return () => {
      authSub?.subscription?.unsubscribe();
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [pullFromCloud, refreshOrders]);

  // Immediate localStorage persist (catalog only, zero orders) + fast 200ms debounced push to cloud
  useEffect(() => {
    if (!hasUserModifiedRef.current) return;

    try {
      const { orders: _omitOrders, ...forCache } = data;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(forCache));
    } catch (e) {
      console.warn('Failed saving admin data to localStorage:', e);
    }

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    const snapshot = data;
    syncTimerRef.current = setTimeout(() => {
      pushToCloud(snapshot);
      hasUserModifiedRef.current = false;
    }, 200);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [data, pushToCloud]);

  // Flush on tab close or navigation away to prevent data loss on quick exit
  useEffect(() => {
    const handleFlush = () => {
      if (hasUserModifiedRef.current) {
        hasUserModifiedRef.current = false;
        syncCatalogToSupabase({
          ...data,
          products: normalizeUpdatedCatalogProducts(data?.products || []),
          categories: normalizeUpdatedCategories(data?.categories || []),
        });
      }
    };

    window.addEventListener('beforeunload', handleFlush);
    window.addEventListener('pagehide', handleFlush);
    const handleVis = () => {
      if (document.visibilityState === 'hidden') handleFlush();
    };
    document.addEventListener('visibilitychange', handleVis);

    return () => {
      window.removeEventListener('beforeunload', handleFlush);
      window.removeEventListener('pagehide', handleFlush);
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [data]);

  // Product CRUD
  const addProduct = (prod) => {
    hasUserModifiedRef.current = true;
    const newProd = {
      ...prod,
      ...(Array.isArray(prod?.images) ? { images: Array.from(new Set(prod.images.filter(Boolean))) } : {}),
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setData((prev) => {
      const prodCode = (newProd.code || newProd.sku || '').toUpperCase();
      const nextDeleted = (prev.deletedProductIds || []).filter(
        (x) => String(x).toUpperCase() !== newProd.id.toUpperCase() && String(x).toUpperCase() !== prodCode
      );
      return {
        ...prev,
        deletedProductIds: nextDeleted,
        products: [newProd, ...prev.products],
      };
    });
    return newProd;
  };

  const updateProduct = (id, updates) => {
    hasUserModifiedRef.current = true;
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== id) return p;
        const syncedUpdates = { ...updates };
        if (Array.isArray(syncedUpdates.images) && syncedUpdates.images.length > 0) {
          syncedUpdates.images = Array.from(new Set(syncedUpdates.images.filter(Boolean)));
          syncedUpdates.image = syncedUpdates.images[0];
        }
        if (syncedUpdates.sku && !syncedUpdates.code) {
          syncedUpdates.code = syncedUpdates.sku;
        }
        return { ...p, ...syncedUpdates, updatedAt: now };
      }),
    }));
  };

  const deleteProduct = (id) => {
    hasUserModifiedRef.current = true;
    setData((prev) => {
      const prod = prev.products.find((p) => p.id === id);
      const toDelete = [id];
      if (prod?.code) toDelete.push(prod.code);
      if (prod?.sku) toDelete.push(prod.sku);

      const nextDeleted = Array.from(new Set([...(prev.deletedProductIds || []), ...toDelete]));
      return {
        ...prev,
        deletedProductIds: nextDeleted,
        products: prev.products.filter((p) => p.id !== id),
      };
    });
  };

  const bulkDeleteProducts = (ids) => {
    hasUserModifiedRef.current = true;
    setData((prev) => {
      const toDelete = [...ids];
      prev.products.forEach((p) => {
        if (ids.includes(p.id)) {
          if (p.code) toDelete.push(p.code);
          if (p.sku) toDelete.push(p.sku);
        }
      });
      const nextDeleted = Array.from(new Set([...(prev.deletedProductIds || []), ...toDelete]));
      return {
        ...prev,
        deletedProductIds: nextDeleted,
        products: prev.products.filter((p) => !ids.includes(p.id)),
      };
    });
  };

  const moveProductsToCategory = (ids, targetCategoryNameOrSlug, { targetSubcategorySlug = null, renumberSkus = false } = {}) => {
    const idList = (Array.isArray(ids) ? ids : [ids]).filter(Boolean).map(String);
    if (idList.length === 0 || !targetCategoryNameOrSlug) return { moved: 0 };
    const idSet = new Set(idList);
    hasUserModifiedRef.current = true;
    const now = new Date().toISOString();

    let movedCount = 0;
    setData((prev) => {
      const cat = (prev.categories || []).find(
        (c) =>
          c.slug === targetCategoryNameOrSlug ||
          c.name === targetCategoryNameOrSlug ||
          c.id === targetCategoryNameOrSlug
      );
      if (!cat) return prev;

      const subList = Array.isArray(cat.subcategories) ? cat.subcategories : [];
      const subObj = targetSubcategorySlug
        ? subList.find((s) => s.slug === targetSubcategorySlug || s.label === targetSubcategorySlug || s.name === targetSubcategorySlug) || null
        : null;

      const targetSlug = cat.slug;
      const targetInitial =
        CATEGORY_INITIALS[targetSlug] ||
        String(cat.name || 'P')
          .replace(/[^a-zA-Z]/g, '')
          .slice(0, 3)
          .toUpperCase() ||
        'P';
      const skuPrefix = `TPS-${targetInitial}-`;

      const usedNumbers = new Set();
      (prev.products || []).forEach((p) => {
        const code = String(p.code || p.sku || '').toUpperCase();
        if (code.startsWith(skuPrefix)) {
          const m = code.slice(skuPrefix.length).match(/^(\d+)$/);
          if (m) usedNumbers.add(Number(m[1]));
        }
      });

      const nextFreeCode = () => {
        let n = 1;
        while (usedNumbers.has(n)) n += 1;
        usedNumbers.add(n);
        return { num: n, code: `${skuPrefix}${String(n).padStart(2, '0')}` };
      };

      const nextProducts = (prev.products || []).map((p) => {
        if (!idSet.has(String(p.id))) return p;
        movedCount += 1;
        let nextCode = p.code || p.sku || '';
        let nextDesignNumber = p.designNumber;
        if (renumberSkus && p.categorySlug !== targetSlug) {
          const allocated = nextFreeCode();
          nextCode = allocated.code;
          nextDesignNumber = allocated.num;
        }
        return {
          ...p,
          category: cat.name,
          categorySlug: targetSlug,
          categoryId: cat.id,
          subcategory: subObj ? (subObj.label || subObj.name) : null,
          subcategorySlug: subObj ? subObj.slug : null,
          ...(renumberSkus && p.categorySlug !== targetSlug
            ? { code: nextCode, sku: nextCode, designNumber: nextDesignNumber }
            : {}),
          type: targetSlug === 'digital-invitations' ? 'digital' : 'physical',
          movedAt: now,
          updatedAt: now,
        };
      });

      return {
        ...prev,
        products: nextProducts,
      };
    });
    return { moved: movedCount };
  };

  const reorderProducts = (draggedId, targetId, { renumberCodes = true } = {}) => {
    if (!draggedId || !targetId || draggedId === targetId) return;
    hasUserModifiedRef.current = true;
    const now = new Date().toISOString();

    setData((prev) => {
      const list = [...prev.products];
      const fromIdx = list.findIndex((p) => String(p.id) === String(draggedId));
      const toIdx = list.findIndex((p) => String(p.id) === String(targetId));
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;

      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);

      // Renumber sequential design codes (e.g. TPS-WI-01, TPS-WI-02...) within the moved product's category
      const targetCatSlug = moved.categorySlug;
      let seqCounter = 0;

      const nextProducts = list.map((item, idx) => {
        const baseItem = { ...item, sortOrder: idx };
        if (!renumberCodes || !targetCatSlug || item.categorySlug !== targetCatSlug) {
          return baseItem;
        }
        const currentCode = String(item.code || item.sku || '').toUpperCase();
        const prefixMatch = currentCode.match(/^(TPS-[A-Z]+-)(\d+)$/);
        if (!prefixMatch) return baseItem;

        seqCounter += 1;
        const nextCode = `${prefixMatch[1]}${String(seqCounter).padStart(2, '0')}`;
        const nextName =
          item.name && /\bDesign\s+\d+\b/i.test(item.name)
            ? item.name.replace(/\bDesign\s+\d+\b/i, `Design ${seqCounter}`)
            : item.name;
        if (
          nextCode === currentCode &&
          item.designNumber === seqCounter &&
          item.sortOrder === idx &&
          nextName === item.name
        ) {
          return baseItem;
        }
        return {
          ...baseItem,
          name: nextName,
          code: nextCode,
          sku: nextCode,
          designNumber: seqCounter,
          updatedAt: now,
        };
      });

      return {
        ...prev,
        products: nextProducts,
      };
    });
  };

  // Category CRUD
  const addCategory = (cat) => {
    hasUserModifiedRef.current = true;
    const newCat = { ...cat, id: `cat-${Date.now()}` };
    setData((prev) => {
      const nextDeleted = (prev.deletedCategoryIds || []).filter(
        (x) => String(x).toLowerCase() !== newCat.id.toLowerCase() && String(x).toLowerCase() !== (newCat.slug || '').toLowerCase()
      );
      return {
        ...prev,
        deletedCategoryIds: nextDeleted,
        categories: [...prev.categories, newCat],
      };
    });
  };

  const updateCategory = (id, updates) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
  };

  const deleteCategory = (id) => {
    hasUserModifiedRef.current = true;
    setData((prev) => {
      const cat = prev.categories.find((c) => c.id === id);
      const toDelete = [id];
      if (cat?.slug) toDelete.push(cat.slug);

      const nextDeleted = Array.from(new Set([...(prev.deletedCategoryIds || []), ...toDelete]));
      return {
        ...prev,
        deletedCategoryIds: nextDeleted,
        categories: prev.categories.filter((c) => c.id !== id),
      };
    });
  };

  // Orders CRUD (live public.orders table — never saved into store_catalog)
  const updateOrderStatus = async (id, status, extra = {}) => {
    const res = await updateOrderInSupabaseAdmin(id, { status, ...extra });
    if (res.success && res.order) {
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === id ? res.order : o)),
      }));
      return res;
    }
    setOrdersError(res.error || 'Could not update order.');
    return res;
  };

  const addOrder = async (order) => {
    const res = await createOrderInSupabaseAdmin(order);
    if (res.success && res.order) {
      setData((prev) => ({ ...prev, orders: [res.order, ...prev.orders] }));
      return res;
    }
    setOrdersError(res.error || 'Could not create order in Supabase.');
    return res;
  };

  const deleteOrder = async (id) => {
    const res = await deleteOrderInSupabaseAdmin(id);
    if (res.success) {
      setData((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== id),
      }));
      return res;
    }
    setOrdersError(res.error || 'Could not delete order.');
    return res;
  };

  const updateInquiryStatus = async (id, inquiry_status) => {
    const res = await updateInquiryStatusInSupabaseAdmin(id, inquiry_status);
    if (res.success && res.inquiry) {
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? res.inquiry : inq)));
      return res;
    }
    return res;
  };

  const deleteInquiry = async (id) => {
    const res = await deleteInquiryInSupabaseAdmin(id);
    if (res.success) {
      setInquiries((prev) => prev.filter((inq) => inq.id !== id));
    }
    return res;
  };

  // Reviews CRUD
  const addReview = (rev) => {
    hasUserModifiedRef.current = true;
    const newRev = { ...rev, id: `rev-${Date.now()}`, date: new Date().toISOString().slice(0, 10) };
    setData((prev) => ({ ...prev, reviews: [newRev, ...prev.reviews] }));
  };

  const updateReview = (id, updates) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
  };

  const deleteReview = (id) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((r) => r.id !== id),
    }));
  };

  // Deals CRUD
  const addDeal = (deal) => {
    hasUserModifiedRef.current = true;
    const newDeal = { ...deal, id: `deal-${Date.now()}` };
    setData((prev) => ({ ...prev, deals: [newDeal, ...prev.deals] }));
  };

  const updateDeal = (id, updates) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    }));
  };

  const deleteDeal = (id) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      deals: prev.deals.filter((d) => d.id !== id),
    }));
  };

  // Marquee
  const updateMarquee = (marqueeUpdates) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      marquee: { ...prev.marquee, ...marqueeUpdates },
    }));
  };

  // Payments
  const addPaymentMethod = (pm) => {
    hasUserModifiedRef.current = true;
    const newPm = { ...pm, id: `pay-${Date.now()}` };
    setData((prev) => ({ ...prev, payments: [...prev.payments, newPm] }));
  };

  const updatePaymentMethod = (id, updates) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
  };

  const deletePaymentMethod = (id) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== id),
    }));
  };

  // Media
  const addMedia = (url) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      media: [url, ...prev.media.filter((m) => m !== url)],
    }));
  };

  const deleteMedia = (url) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      media: prev.media.filter((m) => m !== url),
    }));
  };

  // Settings
  const updateSettings = (updates) => {
    hasUserModifiedRef.current = true;
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
  };

  const syncCatalogProducts = () => {
    hasUserModifiedRef.current = true;
    const freshSeeded = seedInitialProducts();

    setData((prev) => {
      const existingById = new Map();
      const existingByCode = new Map();
      (prev.products || []).forEach((p) => {
        if (p.id) existingById.set(String(p.id), p);
        if (p.code) existingByCode.set(String(p.code).toUpperCase(), p);
        if (p.sku) existingByCode.set(String(p.sku).toUpperCase(), p);
      });

      const deletedProdSet = new Set((prev.deletedProductIds || []).map((x) => String(x).toUpperCase()));
      const deletedCatSet = new Set((prev.deletedCategoryIds || []).map((x) => String(x).toLowerCase()));

      const updatedProducts = [];
      freshSeeded.forEach((s) => {
        const sId = String(s.id).toUpperCase();
        const sCode = (s.code || s.sku || '').toUpperCase();
        if (deletedProdSet.has(sId) || (sCode && deletedProdSet.has(sCode))) {
          return; // respect admin deletions
        }
        const existing = existingById.get(String(s.id)) || existingByCode.get(sCode);
        if (existing) {
          updatedProducts.push({
            ...s,
            ...existing,
            id: s.id,
            code: s.code,
            sku: s.sku || s.code,
          });
        } else {
          updatedProducts.push(s);
        }
      });

      // Preserve custom created products from admin panel
      const seededIds = new Set(freshSeeded.map((s) => String(s.id)));
      const customOnes = (prev.products || []).filter(
        (p) => p.id && !seededIds.has(String(p.id)) && !deletedProdSet.has(String(p.id).toUpperCase())
      );

      // Also ensure all DEFAULT_CATEGORIES exist unless deleted
      const existingCatSlugs = new Set((prev.categories || []).map((c) => c.slug));
      const newCategories = [...(prev.categories || [])];
      DEFAULT_CATEGORIES.forEach((dc) => {
        const dcId = String(dc.id).toLowerCase();
        const dcSlug = String(dc.slug).toLowerCase();
        if (!existingCatSlugs.has(dc.slug) && !deletedCatSet.has(dcId) && !deletedCatSet.has(dcSlug)) {
          newCategories.push(dc);
        }
      });

      const nextData = {
        ...prev,
        categories: newCategories,
        products: [...updatedProducts, ...customOnes],
      };

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
      } catch (e) { }

      return nextData;
    });
  };

  const exportAllData = () => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thepaperstory-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importAllData = async (importedData) => {
    if (!importedData || typeof importedData !== 'object') {
      throw new Error('Invalid backup file format');
    }
    const nextData = {
      ...data,
      ...importedData,
      products: Array.isArray(importedData.products) ? importedData.products : data.products,
      categories: Array.isArray(importedData.categories) ? importedData.categories : data.categories,
      settings: { ...DEFAULT_SETTINGS, ...(importedData.settings || data.settings || {}) },
    };
    setData(nextData);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    } catch (e) { }
    await pushToCloud(nextData);
    return true;
  };

  return (
    <AdminDataContext.Provider
      value={{
        ...data,
        inquiries,
        ordersLoading,
        ordersError,
        refreshOrders,
        syncStatus,
        lastSyncedAt,
        refreshAdminData: pullFromCloud,
        addProduct,
        updateProduct,
        deleteProduct,
        bulkDeleteProducts,
        moveProductsToCategory,
        reorderProducts,
        addCategory,
        updateCategory,
        deleteCategory,
        updateOrderStatus,
        addOrder,
        deleteOrder,
        updateInquiryStatus,
        deleteInquiry,
        addReview,
        updateReview,
        deleteReview,
        addDeal,
        updateDeal,
        deleteDeal,
        updateMarquee,
        addPaymentMethod,
        updatePaymentMethod,
        deletePaymentMethod,
        addMedia,
        deleteMedia,
        updateSettings,
        exportAllData,
        importAllData,
        syncCatalogProducts,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error('useAdminData must be used within AdminDataProvider');
  return ctx;
}

/**
 * useStoreCatalog: Authoritative live catalog hook for storefront consumers.
 * Reads live data from AdminDataContext (synced to Supabase), strictly filters
 * out deleted products and inactive items, and guarantees that any admin changes
 * (prices, titles, descriptions, images, categories, deletions) are instantly
 * reflected on the customer-facing website.
 */
export function useStoreCatalog() {
  const admin = useContext(AdminDataContext);
  const rawProducts = admin?.products || [];
  const deletedSet = useMemo(() => {
    return new Set((admin?.deletedProductIds || []).map((x) => String(x).toUpperCase()));
  }, [admin?.deletedProductIds]);

  const activeProducts = useMemo(() => {
    if (!rawProducts || rawProducts.length === 0) return codebaseProducts;
    return rawProducts.filter((p) => {
      const pId = String(p.id || '').toUpperCase();
      const pCode = String(p.code || p.sku || '').toUpperCase();
      if (deletedSet.has(pId) || (pCode && deletedSet.has(pCode))) return false;
      if (p.status && p.status !== 'Active') return false;
      return true;
    });
  }, [rawProducts, deletedSet]);

  const categories = admin?.categories || DEFAULT_CATEGORIES;

  return {
    products: activeProducts,
    allProducts: rawProducts,
    categories,
    deletedProductIds: admin?.deletedProductIds || [],
    reviews: admin?.reviews || [],
    deals: admin?.deals || [],
    marquee: admin?.marquee || null,
    payments: admin?.payments || [],
    settings: admin?.settings || {},
    syncStatus: admin?.syncStatus || 'synced',
    refreshAdminData: admin?.refreshAdminData,
  };
}


