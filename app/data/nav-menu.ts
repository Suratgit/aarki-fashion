export type MegaMenuColumn = {
  heading: string
  items: Array<{
    label: string
    href: string
  }>
}

export type HeaderNavItem = {
  id: string
  label: string
  href: string
  columns?: MegaMenuColumn[]
}

export const HEADER_NAV_ITEMS: HeaderNavItem[] = [
  {
    id: 'necklaces',
    label: 'Necklaces',
    href: '/collections/necklaces?sort_by=created-descending',
    columns: [
      {
        heading: 'Shop by Type',
        items: [
          {
            label: 'All Necklaces',
            href: '/collections/necklaces?sort_by=created-descending',
          },
          {
            label: 'Jewellery Sets',
            href: '/collections/jewellery-sets?sort_by=created-descending',
          },
          {
            label: 'Pendants & Chains',
            href: '/collections/pendants-chains?sort_by=created-descending',
          },
          {
            label: 'Mangalsutras',
            href: '/collections/mangalsutras?sort_by=created-descending',
          },
        ],
      },
      {
        heading: 'Shop by Collection',
        items: [
          { label: 'Antique', href: '/#collections' },
          { label: 'Kundan', href: '/#collections' },
          { label: 'Temple', href: '/#collections' },
          { label: '92.5 Silver', href: '/#collections' },
          { label: 'Zircon', href: '/#collections' },
        ],
      },
      {
        heading: 'Shop by Occasion',
        items: [
          { label: 'Bridal', href: '/#wedding-store' },
          { label: 'Festive', href: '/#wedding-store' },
          {
            label: 'Party',
            href: '/collections/all?sort_by=created-descending',
          },
          {
            label: 'Office Wear',
            href: '/collections/all?sort_by=price-ascending',
          },
        ],
      },
    ],
  },
  {
    id: 'earrings',
    label: 'Earrings',
    href: '/collections/earrings?sort_by=created-descending',
    columns: [
      {
        heading: 'Shop by Type',
        items: [
          {
            label: 'All Earrings',
            href: '/collections/earrings?sort_by=created-descending',
          },
          {
            label: 'Jhumkas',
            href: '/collections/earrings?sort_by=featured',
          },
          {
            label: 'Studs',
            href: '/collections/earrings?sort_by=price-ascending',
          },
          {
            label: 'Chandbalis',
            href: '/collections/earrings?sort_by=price-descending',
          },
        ],
      },
      {
        heading: 'Shop by Collection',
        items: [
          { label: 'Antique', href: '/#collections' },
          { label: 'Kundan', href: '/#collections' },
          { label: 'Temple', href: '/#collections' },
          { label: '92.5 Silver', href: '/#collections' },
          { label: 'Zircon', href: '/#collections' },
        ],
      },
      {
        heading: 'Shop by Occasion',
        items: [
          { label: 'Bridal', href: '/#wedding-store' },
          { label: 'Sangeet & Cocktail', href: '/#wedding-store' },
          {
            label: 'Daily Grace',
            href: '/collections/earrings?sort_by=price-ascending',
          },
        ],
      },
    ],
  },
  {
    id: 'bangles',
    label: 'Bangles',
    href: '/collections/bangles-bracelets?sort_by=created-descending',
    columns: [
      {
        heading: 'Shop by Type',
        items: [
          {
            label: 'All Bangles & Bracelets',
            href: '/collections/bangles-bracelets?sort_by=created-descending',
          },
          {
            label: 'Antique Bangles',
            href: '/collections/bangles-bracelets?sort_by=featured',
          },
          {
            label: 'Bracelets',
            href: '/collections/bangles-bracelets?sort_by=price-ascending',
          },
        ],
      },
      {
        heading: 'Shop by Collection',
        items: [
          { label: 'Antique', href: '/#collections' },
          { label: 'Kundan', href: '/#collections' },
          { label: 'Temple', href: '/#collections' },
          { label: '92.5 Silver', href: '/#collections' },
          { label: 'Zircon', href: '/#collections' },
        ],
      },
      {
        heading: 'Shop by Occasion',
        items: [
          { label: 'Bridal', href: '/#wedding-store' },
          { label: 'Festive', href: '/#wedding-store' },
          {
            label: 'Casual',
            href: '/collections/bangles-bracelets?sort_by=price-ascending',
          },
        ],
      },
    ],
  },
  {
    id: 'accessories',
    label: 'Accessories',
    href: '/collections/maang-tikkas?sort_by=created-descending',
    columns: [
      {
        heading: 'Head & Hair',
        items: [
          {
            label: 'Maang Tikkas',
            href: '/collections/maang-tikkas?sort_by=created-descending',
          },
          {
            label: 'Hair Accessories',
            href: '/collections/hair-accessories?sort_by=created-descending',
          },
        ],
      },
      {
        heading: 'Hand & Face',
        items: [
          {
            label: 'Rings',
            href: '/collections/rings?sort_by=created-descending',
          },
          {
            label: 'Nose Rings & Naths',
            href: '/collections/nose-rings-naths?sort_by=created-descending',
          },
        ],
      },
      {
        heading: 'Ankles',
        items: [
          {
            label: 'Anklets & Toe Rings',
            href: '/collections/anklets-toe-rings?sort_by=created-descending',
          },
        ],
      },
    ],
  },
  {
    id: 'silver',
    label: '92.5 Silver',
    href: '/collections/all?sort_by=created-descending',
    columns: [
      {
        heading: 'Shop by Category',
        items: [
          {
            label: 'All Collections',
            href: '/collections/all?sort_by=created-descending',
          },
          {
            label: 'Earrings',
            href: '/collections/earrings?sort_by=created-descending',
          },
          {
            label: 'Necklaces',
            href: '/collections/necklaces?sort_by=created-descending',
          },
          {
            label: 'Rings',
            href: '/collections/rings?sort_by=created-descending',
          },
        ],
      },
    ],
  },
  {
    id: 'wedding-store',
    label: 'Wedding Store',
    href: '/#wedding-store',
    columns: [
      {
        heading: 'Shop by Ritual',
        items: [
          { label: 'Haldi Edit', href: '/#wedding-store' },
          { label: 'Mehendi Glow', href: '/#wedding-store' },
          { label: 'Sangeet Sparkle', href: '/#wedding-store' },
          { label: 'Muhurtham Grandeur', href: '/#wedding-store' },
          { label: 'Reception Glamour', href: '/#wedding-store' },
        ],
      },
      {
        heading: 'Bridal Essentials',
        items: [
          {
            label: 'Jewellery Sets',
            href: '/collections/jewellery-sets?sort_by=created-descending',
          },
          {
            label: 'Mangalsutras',
            href: '/collections/mangalsutras?sort_by=created-descending',
          },
          {
            label: 'Maang Tikkas',
            href: '/collections/maang-tikkas?sort_by=created-descending',
          },
        ],
      },
    ],
  },
  {
    id: 'occasions',
    label: 'Occasions',
    href: '/collections/all?sort_by=created-descending',
  },
  {
    id: 'collection',
    label: 'Collection',
    href: '/collections/all?sort_by=created-descending',
  },
  {
    id: 'happy-customers',
    label: 'Happy Customers',
    href: '/#boutiques',
  },
  {
    id: 'careers',
    label: 'Careers',
    href: '/#boutiques',
  },
]
