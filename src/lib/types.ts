export interface CategoryChild {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  parentId: string;
  sortOrder: number;
  productCount: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  parentId: string | null;
  sortOrder: number;
  productCount: number;
  children: CategoryChild[];
}

export interface Product {
  id: string;
  sellerId: string;
  storeId: string;
  name: string;
  description: string;
  priceCents: number;
  condition: string;
  availability: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  subcategoryId: string | null;
  subcategoryName: string | null;
  subcategorySlug: string | null;
  location: string;
  status: string;
  isFeatured: boolean;
  isSponsored: boolean;
  boostExpiresAt: string | null;
  views: number;
  createdAt: string;
  updatedAt: string;
  image: string;
  images?: string[];
  enquiryCount: number;
  store: { id: string; name: string; slug: string; logoUrl: string | null; location: string };
  seller: { id: string; name: string };
}

export interface Store {
  id: string;
  userId?: string;
  name: string;
  slug: string;
  description: string;
  logoUrl: string | null;
  location: string;
  contactEmail?: string;
  createdAt?: string;
  updatedAt?: string;
  sellerName?: string;
  listingCount?: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'buyer' | 'seller' | 'admin';
  plan: 'free' | 'premium' | string;
  planStatus: string;
  isPremium: boolean;
  suspended: boolean;
  createdAt: string;
  store: Store | null;
}

export interface Ad {
  id: string;
  advertiserName: string;
  title: string;
  body: string;
  imageUrl: string | null;
  placement: string;
  targetUrl: string;
  startsAt: string;
  endsAt: string;
  status?: string;
  impressions: number;
  clicks: number;
}

export interface Settings {
  site_name: string;
  tagline: string;
  support_email: string;
  announcement: string;
  currency: string;
  allow_ads: string;
  allow_premium: string;
  demo_mode: string;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}
