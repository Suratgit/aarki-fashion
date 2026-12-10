export type HeroSlide = {
  id: string
  eyebrow: string | null
  title: string
  description: string | null
  primaryButtonLabel: string
  primaryButtonUrl: string
  secondaryButtonLabel: string | null
  secondaryButtonUrl: string | null
  imageUrl: string | null
  mobileImageUrl: string | null
  imageAlt: string | null
  backgroundColor: string
  sortOrder: number
}

export type CategoryItem = {
  id: string
  slug: string
  name: string
  subtitle: string
  count: string
  tone: string
  imageUrl: string | null
  sortOrder: number
}

export type CollectionItem = {
  id: string
  name: string
  tagline: string
  description: string
  badge: string
  gradient: string
}

export type WeddingRitual = {
  id: string
  name: string
  vibe: string
  pairing: string
  highlight: string
  palette: string[]
}

export type CollectionStyle = 'Antique' | 'Zircon' | 'Kundan' | '92.5 Silver'

export type ProductImage = {
  id: string
  imageUrl: string
  altText: string | null
  sortOrder: number
  isPrimary: boolean
}

export type ProductItem = {
  id: string
  categoryId: string | null
  categorySlug: string
  categoryName: string
  sku: string
  name: string
  slug: string
  description: string | null
  material: string | null
  finish: string
  stoneType: string | null
  color: string | null
  dimensions: string | null
  weightGrams: number | null
  packageContents: string | null
  careInstructions: string | null
  price: number
  mrp: number | null
  stockQuantity: number
  isFeatured: boolean
  isNewArrival: boolean
  createdAt: string
  collection: CollectionStyle | 'Boutique'
  badge?: string
  swatch: string
  images: ProductImage[]
}

export type BoutiqueCity = {
  city: string
  storesCount: number
  flagship: string
  address: string
  hours: string
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'antique-grandeur',
    eyebrow: 'The Bridal & Festive Edit',
    title: 'The Antique Grandeur',
    description:
      'Heirloom Kemp, Temple & Kundan silhouettes plated in rich antique gold for timeless wedding celebrations.',
    primaryButtonLabel: 'Explore Bridal Edit',
    primaryButtonUrl: '#wedding-store',
    secondaryButtonLabel: 'Member Sign In',
    secondaryButtonUrl: '/login',
    imageUrl: null,
    mobileImageUrl: null,
    imageAlt: null,
    backgroundColor: '#8B1E2B',
    sortOrder: 0,
  },
  {
    id: 'zircon-radiance',
    eyebrow: 'Cocktail & Reception',
    title: 'The Zircon Radiance',
    description:
      'Precision-cut cubic zirconia in rhodium and rose-gold finishes that catch every evening light.',
    primaryButtonLabel: 'Shop Zircon Collection',
    primaryButtonUrl: '#bestsellers',
    secondaryButtonLabel: 'Member Sign In',
    secondaryButtonUrl: '/login',
    imageUrl: null,
    mobileImageUrl: null,
    imageAlt: null,
    backgroundColor: '#2D2638',
    sortOrder: 1,
  },
  {
    id: 'silver-heritage',
    eyebrow: 'Hallmarked Purity',
    title: '92.5 Sterling Silver',
    description:
      'Handcrafted temple silver necklaces, oxidized jhumkas, and daily heirlooms certified for purity.',
    primaryButtonLabel: 'Discover 92.5 Silver',
    primaryButtonUrl: '#collections',
    secondaryButtonLabel: 'Member Sign In',
    secondaryButtonUrl: '/login',
    imageUrl: null,
    mobileImageUrl: null,
    imageAlt: null,
    backgroundColor: '#2D3D35',
    sortOrder: 2,
  },
]

export const SHOP_CATEGORIES: CategoryItem[] = [
  {
    id: 'necklaces',
    slug: 'necklaces',
    name: 'Necklaces',
    subtitle: 'Chokers, Haraams & Sets',
    count: '420+ Styles',
    tone: 'from-[#F7EFE4] to-[#EBD9C1]',
    imageUrl: null,
    sortOrder: 0,
  },
  {
    id: 'earrings',
    slug: 'earrings',
    name: 'Earrings',
    subtitle: 'Jhumkas, Chandbalis & Studs',
    count: '680+ Styles',
    tone: 'from-[#F8ECEE] to-[#EBD0D5]',
    imageUrl: null,
    sortOrder: 1,
  },
  {
    id: 'bangles',
    slug: 'bangles',
    name: 'Bangles & Kadas',
    subtitle: 'Bridal Stacks & Bracelets',
    count: '310+ Styles',
    tone: 'from-[#F5F1E8] to-[#E5DCCB]',
    imageUrl: null,
    sortOrder: 2,
  },
  {
    id: 'tikkas',
    slug: 'tikkas',
    name: 'Maang Tikkas',
    subtitle: 'Sheeshphool & Passa',
    count: '150+ Styles',
    tone: 'from-[#F7EFE6] to-[#E9D7C2]',
    imageUrl: null,
    sortOrder: 3,
  },
  {
    id: 'rings',
    slug: 'rings',
    name: 'Rings & Hathpans',
    subtitle: 'Cocktail & Adjustable',
    count: '210+ Styles',
    tone: 'from-[#F2F1EF] to-[#DFDCD6]',
    imageUrl: null,
    sortOrder: 4,
  },
  {
    id: 'mangalsutras',
    slug: 'mangalsutras',
    name: 'Mangalsutras',
    subtitle: 'Daily & Festive Gold',
    count: '130+ Styles',
    tone: 'from-[#F9EFE8] to-[#ECD5C5]',
    imageUrl: null,
    sortOrder: 5,
  },
]

const CATEGORY_FALLBACK_TONES = [
  'from-[#F7EFE4] to-[#EBD9C1]',
  'from-[#F8ECEE] to-[#EBD0D5]',
  'from-[#F5F1E8] to-[#E5DCCB]',
  'from-[#F7EFE6] to-[#E9D7C2]',
]

/** Enriches a database category row with matching static visual metadata. */
export function mergeCategoryWithStatic(
  row: {
    id: string | number
    name: string
    slug: string
    image_url?: string | null
    sort_order: number
  },
  index: number
): CategoryItem {
  const staticMatch = SHOP_CATEGORIES.find(
    (item) =>
      item.slug === row.slug ||
      item.name.toLowerCase() === row.name.trim().toLowerCase()
  )

  return {
    id: String(row.id),
    slug: row.slug,
    name: row.name,
    subtitle: staticMatch?.subtitle ?? 'Curated Boutique Edit',
    count: staticMatch?.count ?? 'Explore Edit',
    tone:
      staticMatch?.tone ??
      CATEGORY_FALLBACK_TONES[index % CATEGORY_FALLBACK_TONES.length],
    imageUrl: row.image_url?.trim() || null,
    sortOrder: row.sort_order ?? index,
  }
}

export const SIGNATURE_COLLECTIONS: CollectionItem[] = [
  {
    id: 'antique',
    name: 'Antique',
    tagline: 'Heritage Kemp & Gold',
    description:
      'Regal matte-gold craftsmanship inspired by royal South Indian heirlooms.',
    badge: 'Most Loved',
    gradient: 'from-[#5C121B] via-[#7A1925] to-[#3B0A10]',
  },
  {
    id: 'zircon',
    name: 'Zircon',
    tagline: 'Diamond-Like Brilliance',
    description:
      'High-clarity cubic zirconia crafted for cocktail nights and receptions.',
    badge: 'Party Edit',
    gradient: 'from-[#282334] via-[#3A324B] to-[#1A1623]',
  },
  {
    id: 'kundan',
    name: 'Kundan',
    tagline: 'Royal Meenakari & Foil',
    description:
      'Hand-set uncut glass stones paired with pearl drops for sangeet & bridal looks.',
    badge: 'Bridal Favorite',
    gradient: 'from-[#6B4A1B] via-[#8B6224] to-[#442D0D]',
  },
  {
    id: 'silver',
    name: '92.5 Silver',
    tagline: 'Temple & Oxidized Craft',
    description:
      'Hallmarked sterling silver designs blending everyday grace with artisanal motifs.',
    badge: 'Certified Pure',
    gradient: 'from-[#293832] via-[#394D45] to-[#1A2420]',
  },
]

export const WEDDING_RITUALS: WeddingRitual[] = [
  {
    id: 'haldi',
    name: 'Haldi',
    vibe: 'Sunlit florals, pearl drops & lightweight Kundan',
    pairing:
      'Pair pastel-toned Kundan chandbalis with a delicate pearl matha patti for effortless daytime glow.',
    highlight: 'Starting at ₹1,290',
    palette: ['#F4C95D', '#FAF3DD', '#E5989B'],
  },
  {
    id: 'mehendi',
    name: 'Mehendi',
    vibe: 'Emerald Meenakari, playful jhumkas & mirror accents',
    pairing:
      'Stack green-enamel Kundan kadas with statement chaand jhumkas that frame vibrant mehendi hues.',
    highlight: 'Starting at ₹1,490',
    palette: ['#2D6A4F', '#C59B4F', '#F8EDEB'],
  },
  {
    id: 'sangeet',
    name: 'Sangeet',
    vibe: 'High-sparkle Zircon chokers & cascading drops',
    pairing:
      'Choose a rose-gold or rhodium Zircon collar necklace with matching tennis bracelets for stage-ready shimmer.',
    highlight: 'Starting at ₹2,450',
    palette: ['#8B1E2B', '#E5C687', '#2D2638'],
  },
  {
    id: 'muhurtham',
    name: 'Muhurtham',
    vibe: 'Sacred Temple gold, Kemp harams & bridal waist belts',
    pairing:
      'Layer a Lakshmi coin choker with a long antique Kemp haraam and matching oddiyanam.',
    highlight: 'Starting at ₹3,990',
    palette: ['#8B1E2B', '#C59B4F', '#5C121B'],
  },
  {
    id: 'reception',
    name: 'Reception',
    vibe: 'Modern solitaires, emerald-cut Zircon & sleek cuffs',
    pairing:
      'Elevate evening gowns or silk sarees with a dual-tone Zircon statement set and drop earrings.',
    highlight: 'Starting at ₹2,890',
    palette: ['#1C1917', '#D6D3D1', '#C59B4F'],
  },
]

export function resolveColorSwatch(
  color?: string | null,
  finish?: string | null
): string {
  const combined = `${color ?? ''} ${finish ?? ''}`.toLowerCase()
  if (combined.includes('green') || combined.includes('emerald')) return '#2D6A4F'
  if (combined.includes('ruby') || combined.includes('red') || combined.includes('maroon'))
    return '#8B1E2B'
  if (combined.includes('rose')) return '#C98A7C'
  if (combined.includes('silver') || combined.includes('oxidised') || combined.includes('rhodium'))
    return '#CBD5E1'
  if (combined.includes('pearl') || combined.includes('ivory') || combined.includes('white'))
    return '#EFE6D5'
  return '#C59B4F'
}

export function resolveCollectionStyle(text: string): CollectionStyle | 'Boutique' {
  const lower = text.toLowerCase()
  if (lower.includes('kundan')) return 'Kundan'
  if (lower.includes('zircon') || lower.includes('crystal')) return 'Zircon'
  if (lower.includes('silver') || lower.includes('oxidised')) return '92.5 Silver'
  if (lower.includes('antique') || lower.includes('temple')) return 'Antique'
  return 'Boutique'
}

export const BESTSELLER_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-1',
    categoryId: '1',
    categorySlug: 'earrings',
    categoryName: 'Earrings',
    sku: 'EAR-001',
    name: 'Antique Gold Jhumkas',
    slug: 'antique-gold-jhumkas',
    description: 'Bell-shaped jhumkas with pearl drops.',
    material: 'Brass alloy',
    finish: 'Antique gold-tone',
    stoneType: 'Faux pearls',
    color: 'Gold',
    dimensions: null,
    weightGrams: null,
    packageContents: null,
    careInstructions: null,
    price: 499,
    mrp: 699,
    stockQuantity: 20,
    isFeatured: true,
    isNewArrival: true,
    createdAt: '2026-12-07T08:50:54.320Z',
    collection: 'Antique',
    badge: 'Featured',
    swatch: '#C59B4F',
    images: [],
  },
  {
    id: 'prod-2',
    categoryId: '2',
    categorySlug: 'necklaces',
    categoryName: 'Necklaces',
    sku: 'NEC-001',
    name: 'Temple Motif Necklace',
    slug: 'temple-motif-necklace',
    description: 'Temple-inspired necklace with green accents.',
    material: 'Brass alloy',
    finish: 'Antique gold-tone',
    stoneType: 'Glass stones',
    color: 'Gold and Green',
    dimensions: null,
    weightGrams: null,
    packageContents: null,
    careInstructions: null,
    price: 1099,
    mrp: 1499,
    stockQuantity: 10,
    isFeatured: true,
    isNewArrival: true,
    createdAt: '2026-12-07T08:50:53.320Z',
    collection: 'Antique',
    badge: 'New Arrival',
    swatch: '#2D6A4F',
    images: [],
  },
  {
    id: 'prod-3',
    categoryId: '3',
    categorySlug: 'jewellery-sets',
    categoryName: 'Jewellery Sets',
    sku: 'SET-001',
    name: 'Royal Kundan-Style Jewellery Set',
    slug: 'royal-kundan-style-jewellery-set',
    description: 'Statement kundan-style bridal jewellery set.',
    material: 'Brass alloy',
    finish: '22K gold-tone',
    stoneType: 'Kundan glass',
    color: 'Gold',
    dimensions: null,
    weightGrams: null,
    packageContents: null,
    careInstructions: null,
    price: 1499,
    mrp: 1999,
    stockQuantity: 12,
    isFeatured: false,
    isNewArrival: true,
    createdAt: '2026-12-07T08:50:52.320Z',
    collection: 'Kundan',
    badge: 'New Arrival',
    swatch: '#C59B4F',
    images: [],
  },
  {
    id: 'prod-4',
    categoryId: '1',
    categorySlug: 'earrings',
    categoryName: 'Earrings',
    sku: 'EAR-002',
    name: 'Oxidised Floral Studs',
    slug: 'oxidised-floral-studs',
    description: 'Floral studs for everyday wear.',
    material: 'Metal alloy',
    finish: 'Oxidised silver-tone',
    stoneType: null,
    color: 'Silver',
    dimensions: null,
    weightGrams: null,
    packageContents: null,
    careInstructions: null,
    price: 249,
    mrp: 349,
    stockQuantity: 25,
    isFeatured: false,
    isNewArrival: true,
    createdAt: '2026-12-07T08:50:51.320Z',
    collection: '92.5 Silver',
    swatch: '#CBD5E1',
    images: [],
  },
]

export const BOUTIQUE_CITIES: BoutiqueCity[] = [
  {
    city: 'Bengaluru',
    storesCount: 24,
    flagship: 'Jayanagar 4th Block Flagship',
    address: '11th Main Road, Near Cool Joint, Jayanagar, Bengaluru 560011',
    hours: 'Open Daily · 10:30 AM – 9:00 PM',
  },
  {
    city: 'Hyderabad',
    storesCount: 18,
    flagship: 'Jubilee Hills Boutique',
    address: 'Road No. 36, Opposite Metro Pillar C1592, Jubilee Hills, Hyderabad',
    hours: 'Open Daily · 10:30 AM – 9:30 PM',
  },
  {
    city: 'Chennai',
    storesCount: 15,
    flagship: 'T. Nagar Heritage Showroom',
    address: 'Usman Road, Near Panagal Park, T. Nagar, Chennai 600017',
    hours: 'Open Daily · 10:00 AM – 9:00 PM',
  },
  {
    city: 'Mumbai',
    storesCount: 16,
    flagship: 'Bandra Linking Road Studio',
    address: 'Linking Road, Bandra West, Mumbai 400050',
    hours: 'Open Daily · 11:00 AM – 9:30 PM',
  },
  {
    city: 'Pune',
    storesCount: 9,
    flagship: 'FC Road Atelier',
    address: 'Fergusson College Road, Shivajinagar, Pune 411004',
    hours: 'Open Daily · 10:30 AM – 9:00 PM',
  },
]

export const CUSTOMER_REVIEWS = [
  {
    id: 'rev-1',
    author: 'Ananya Sharma',
    city: 'Bengaluru',
    item: 'Maharani Kemp Antique Choker Set',
    quote:
      'Wore this for my sister’s Muhurtham—everyone assumed it was real 22K gold. Super comfortable and zero skin irritation.',
  },
  {
    id: 'rev-2',
    author: 'Divya Krishnan',
    city: 'Chennai',
    item: 'Devi Temple 92.5 Silver Jhumka',
    quote:
      'The detailing on the 92.5 silver temple work is extraordinary. Arrived in protective velvet packaging within two days.',
  },
  {
    id: 'rev-3',
    author: 'Meera Deshmukh',
    city: 'Mumbai',
    item: 'Noor Solitaire Zircon Drop Set',
    quote:
      'The Zircon sparkle under reception lighting was unreal. Easily my most complimented piece this wedding season.',
  },
]
