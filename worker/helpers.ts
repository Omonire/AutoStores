import type { Context, MiddlewareHandler } from 'hono';
import { getCookie } from 'hono/cookie';
import {
  AVAILABILITIES,
  CONDITIONS,
  type Env,
  type ProductRow,
  type StoreRow,
  type UserRow,
  cleanText,
  hashPassword,
  isEmail,
  nowIso,
  parseInteger,
  randomToken,
  sha256Hex,
  slugify,
} from './utils';

export type AppEnv = { Bindings: Env; Variables: { user: UserRow | null } };
export type AppContext = Context<AppEnv>;

export async function readJson(c: AppContext): Promise<Record<string, any>> {
  try {
    const value = await c.req.json();
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {};
  } catch {
    return {};
  }
}

export function clientIp(c: AppContext): string {
  return (
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}

export async function rateLimit(
  c: AppContext,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const now = nowIso();
  const resetAt = new Date(Date.now() + windowSeconds * 1000).toISOString();
  const bucket = `${key}:${clientIp(c)}`;
  await c.env.DB.prepare(
    `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN reset_at <= ? THEN 1 ELSE count + 1 END,
       reset_at = CASE WHEN reset_at <= ? THEN ? ELSE reset_at END`,
  )
    .bind(bucket, resetAt, now, now, resetAt)
    .run();
  const row = await c.env.DB.prepare('SELECT count FROM rate_limits WHERE key = ?')
    .bind(bucket)
    .first<{ count: number }>();
  return Number(row?.count ?? 0) <= limit;
}

export async function loadUser(c: AppContext): Promise<UserRow | null> {
  const token = getCookie(c, 'autostore_session');
  if (!token) return null;
  const sessionId = await sha256Hex(token);
  const row = await c.env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ? AND s.expires_at > ?`,
  )
    .bind(sessionId, nowIso())
    .first<UserRow>();
  if (!row || row.suspended) return null;
  return row;
}

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Please sign in to continue.' }, 401);
  await next();
};

export const requireSeller: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Please sign in to continue.' }, 401);
  if (user.role !== 'seller') {
    return c.json({ error: 'A seller account is required for this action.' }, 403);
  }
  await next();
};

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Please sign in to continue.' }, 401);
  if (user.role !== 'admin') return c.json({ error: 'Administrator access is required.' }, 403);
  await next();
};

export const requirePremium: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Please sign in to continue.' }, 401);
  if (!(user.plan === 'premium' && user.plan_status === 'active')) {
    return c.json(
      {
        error: 'Financial tracking and AutoStore AI Insights are Premium seller features. Upgrade to Premium to unlock them.',
        code: 'premium_required',
      },
      403,
    );
  }
  await next();
};

export async function audit(
  c: AppContext,
  action: string,
  targetType: string,
  targetId: string,
  details: string,
): Promise<void> {
  await c.env.DB.prepare(
    'INSERT INTO audit_logs (id, admin_id, action, target_type, target_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(crypto.randomUUID(), c.get('user')?.id ?? null, action, targetType, targetId, details.slice(0, 1000), nowIso())
    .run();
}

const PUBLIC_SETTING_KEYS = [
  'site_name',
  'tagline',
  'support_email',
  'announcement',
  'currency',
  'allow_ads',
  'allow_premium',
  'demo_mode',
];

export async function getSettings(db: D1Database): Promise<Record<string, string>> {
  const rows = await db.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>();
  const map: Record<string, string> = {};
  for (const row of rows.results ?? []) map[row.key] = row.value;
  return map;
}

export async function getPublicSettings(db: D1Database): Promise<Record<string, string>> {
  const all = await getSettings(db);
  const result: Record<string, string> = {};
  for (const key of PUBLIC_SETTING_KEYS) result[key] = all[key] ?? '';
  return result;
}

export async function getSellerStore(db: D1Database, userId: string): Promise<StoreRow | null> {
  return db.prepare('SELECT * FROM stores WHERE user_id = ?').bind(userId).first<StoreRow>();
}

export async function createStoreForUser(
  db: D1Database,
  userId: string,
  name: string,
  email: string,
  description = '',
  location = '',
): Promise<StoreRow> {
  const base = slugify(name);
  let slug = base;
  for (let i = 0; i < 20; i += 1) {
    const exists = await db.prepare('SELECT 1 AS found FROM stores WHERE slug = ?').bind(slug).first();
    if (!exists) break;
    slug = `${base}-${randomToken(2).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 4)}`;
  }
  const id = crypto.randomUUID();
  const now = nowIso();
  await db
    .prepare(
      'INSERT INTO stores (id, user_id, name, slug, description, logo_url, location, contact_email, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)',
    )
    .bind(id, userId, name, slug, description, location, email, now, now)
    .run();
  return (await db.prepare('SELECT * FROM stores WHERE id = ?').bind(id).first<StoreRow>())!;
}

export async function expirePromotions(db: D1Database, sellerId?: string): Promise<void> {
  const now = nowIso();
  if (sellerId) {
    await db.batch([
      db
        .prepare(
          `UPDATE products SET is_sponsored = 0, is_featured = CASE WHEN boost_expires_at IS NOT NULL THEN 0 ELSE is_featured END
           WHERE seller_id = ? AND is_sponsored = 1 AND boost_expires_at IS NOT NULL AND boost_expires_at <= ?`,
        )
        .bind(sellerId, now),
      db
        .prepare("UPDATE seller_promotions SET status = 'expired' WHERE seller_id = ? AND status = 'active' AND ends_at <= ?")
        .bind(sellerId, now),
    ]);
  } else {
    await db.batch([
      db
        .prepare(
          `UPDATE products SET is_sponsored = 0, is_featured = CASE WHEN boost_expires_at IS NOT NULL THEN 0 ELSE is_featured END
           WHERE is_sponsored = 1 AND boost_expires_at IS NOT NULL AND boost_expires_at <= ?`,
        )
        .bind(now),
      db.prepare("UPDATE seller_promotions SET status = 'expired' WHERE status = 'active' AND ends_at <= ?").bind(now),
    ]);
  }
}

export const PRODUCT_SELECT = `
  SELECT p.*, s.name AS store_name, s.slug AS store_slug, s.logo_url AS store_logo,
         s.location AS store_location, u.name AS seller_name,
         c.name AS category_name, c.slug AS category_slug,
         sc.name AS subcategory_name, sc.slug AS subcategory_slug,
         (SELECT url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC LIMIT 1) AS image,
         (SELECT COUNT(*) FROM enquiries e WHERE e.product_id = p.id) AS enquiry_count
  FROM products p
  JOIN stores s ON s.id = p.store_id
  JOIN users u ON u.id = p.seller_id
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN categories sc ON sc.id = p.subcategory_id
`;

export function serializeProductRow(row: any, nowMs = Date.now()) {
  const sponsored = Boolean(row.is_sponsored) && (!row.boost_expires_at || Date.parse(row.boost_expires_at) > nowMs);
  return {
    id: row.id,
    sellerId: row.seller_id,
    storeId: row.store_id,
    name: row.name,
    description: row.description,
    priceCents: row.price_cents,
    condition: row.condition,
    availability: row.availability,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    subcategoryId: row.subcategory_id,
    subcategoryName: row.subcategory_name,
    subcategorySlug: row.subcategory_slug,
    location: row.location,
    status: row.status,
    isFeatured: Boolean(row.is_featured),
    isSponsored: sponsored,
    boostExpiresAt: row.boost_expires_at,
    views: row.views,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    image: row.image || '/seed/placeholder.svg',
    enquiryCount: Number(row.enquiry_count ?? 0),
    store: {
      id: row.store_id,
      name: row.store_name,
      slug: row.store_slug,
      logoUrl: row.store_logo,
      location: row.store_location,
    },
    seller: { id: row.seller_id, name: row.seller_name },
  };
}

export async function getProductForResponse(db: D1Database, id: string) {
  const row = await db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).bind(id).first<any>();
  if (!row) return null;
  const product = serializeProductRow(row);
  const images = await db
    .prepare('SELECT url FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC')
    .bind(id)
    .all<{ url: string }>();
  (product as any).images = (images.results ?? []).map((image) => image.url);
  if ((product as any).images.length === 0) (product as any).images = [product.image];
  return product;
}

export function serializeStoreRow(row: any) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    logoUrl: row.logo_url,
    location: row.location,
    contactEmail: row.contact_email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    sellerName: row.seller_name ?? undefined,
    listingCount: row.listing_count !== undefined ? Number(row.listing_count) : undefined,
  };
}

export function validImageUrl(value: string): boolean {
  if (value.startsWith('/api/media/') || value.startsWith('/seed/')) return value.length <= 500;
  if (value.startsWith('https://')) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.href.length <= 600;
    } catch {
      return false;
    }
  }
  return false;
}

export interface ProductInput {
  name: string;
  description: string;
  priceCents: number;
  condition: string;
  availability: string;
  categoryId: string;
  subcategoryId: string | null;
  location: string;
  images: string[];
}

export async function normalizeProductInput(
  db: D1Database,
  body: Record<string, any>,
): Promise<{ error: string } | { value: ProductInput }> {
  const name = cleanText(body.name, 120);
  const description = cleanText(body.description, 5000);
  const priceCents = parseInteger(body.priceCents);
  const condition = cleanText(body.condition, 30);
  const availability = cleanText(body.availability, 30) || 'in_stock';
  const categoryId = cleanText(body.categoryId, 80);
  let subcategoryId: string | null = cleanText(body.subcategoryId, 80) || null;
  const location = cleanText(body.location, 100);

  if (name.length < 2) return { error: 'Product name must be at least 2 characters.' };
  if (description.length < 10) return { error: 'Description must be at least 10 characters.' };
  if (!Number.isFinite(priceCents) || priceCents < 0 || priceCents > 1_000_000_000_000) {
    return { error: 'Enter a valid price.' };
  }
  if (!CONDITIONS.includes(condition as (typeof CONDITIONS)[number])) {
    return { error: 'Choose a valid product condition.' };
  }
  if (!AVAILABILITIES.includes(availability as (typeof AVAILABILITIES)[number])) {
    return { error: 'Choose a valid availability option.' };
  }
  if (!categoryId) return { error: 'Choose a category.' };

  const category = await db
    .prepare('SELECT id, name, parent_id FROM categories WHERE id = ?')
    .bind(categoryId)
    .first<{ id: string; name: string; parent_id: string | null }>();
  if (!category) return { error: 'The selected category does not exist.' };

  let finalCategoryId = category.id;
  if (category.parent_id) {
    if (subcategoryId && subcategoryId !== category.id) {
      return { error: 'The subcategory does not belong to the selected category.' };
    }
    finalCategoryId = category.parent_id;
    subcategoryId = category.id;
  } else if (subcategoryId) {
    const sub = await db
      .prepare('SELECT id, parent_id FROM categories WHERE id = ?')
      .bind(subcategoryId)
      .first<{ id: string; parent_id: string | null }>();
    if (!sub || sub.parent_id !== finalCategoryId) {
      return { error: 'The subcategory does not belong to the selected category.' };
    }
  }

  const rawImages = Array.isArray(body.images) ? body.images : [];
  const images = Array.from(
    new Set(
      rawImages
        .filter((value: unknown): value is string => typeof value === 'string')
        .map((value: string) => value.trim())
        .filter(validImageUrl),
    ),
  ).slice(0, 6);
  if (images.length === 0) images.push('/seed/placeholder.svg');

  return {
    value: {
      name,
      description,
      priceCents,
      condition,
      availability,
      categoryId: finalCategoryId,
      subcategoryId,
      location,
      images,
    },
  };
}

export function buildUserWithStore(user: UserRow, store: StoreRow | null) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    plan: user.plan,
    planStatus: user.plan_status,
    isPremium: user.plan === 'premium' && user.plan_status === 'active',
    suspended: Boolean(user.suspended),
    createdAt: user.created_at,
    store: store ? serializeStoreRow(store) : null,
  };
}

export function isStrongPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 128 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export function validateEmail(value: string): boolean {
  return value.length <= 254 && isEmail(value);
}

export async function seedPasswordHash(password: string): Promise<string> {
  return hashPassword(password);
}
