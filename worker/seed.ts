import { SCHEMA_SQL } from './schema';
import { daysAgoDate, daysFromNow, hashPassword, nowIso } from './utils';

let seedPromise: Promise<void> | null = null;

export function ensureSeeded(db: D1Database): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed(db).catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

async function countRows(db: D1Database, table: string): Promise<number> {
  const row = await db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).first<{ count: number }>();
  return Number(row?.count ?? 0);
}

async function seed(db: D1Database): Promise<void> {
  for (const statement of SCHEMA_SQL.split(';').map((part) => part.trim()).filter(Boolean)) {
    await db.prepare(statement).run();
  }

  const defaults: Record<string, string> = {
    site_name: 'AutoStore',
    tagline: 'DISCOVER. CONNECT. TRADE.',
    support_email: 'hello@autostore.test',
    announcement: 'Explore trusted sellers across electronics, fashion, home, books and more.',
    currency: 'USD',
    allow_ads: '1',
    allow_premium: '1',
    demo_mode: '1',
  };
  for (const [key, value] of Object.entries(defaults)) {
    await db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, value).run();
  }

  if ((await countRows(db, 'categories')) === 0) {
    const parents = [
      ['cat-electronics', 'Electronics', 'electronics', 'Phones, laptops, audio, wearables and cameras.', 'smartphone'],
      ['cat-fashion', 'Fashion', 'fashion', 'Clothing, shoes and accessories from independent sellers.', 'shirt'],
      ['cat-home-living', 'Home & Living', 'home-living', 'Furniture, kitchen essentials and decor for calm homes.', 'armchair'],
      ['cat-books-education', 'Books & Education', 'books-education', 'Textbooks, novels, stationery and learning materials.', 'book-open'],
      ['cat-beauty-health', 'Beauty & Health', 'beauty-health', 'Skincare, wellness and grooming products.', 'sparkles'],
      ['cat-sports-outdoors', 'Sports & Outdoors', 'sports-outdoors', 'Fitness, cycling and camping gear.', 'dumbbell'],
      ['cat-services', 'Services', 'services', 'Design, repairs and tutoring from skilled providers.', 'briefcase'],
    ];
    const children: Record<string, Array<[string, string, string, string]>> = {
      'cat-electronics': [
        ['cat-electronics-phones', 'Phones', 'phones', 'Smartphones and phone accessories.'],
        ['cat-electronics-laptops', 'Laptops', 'laptops', 'Laptops, keyboards and computer gear.'],
        ['cat-electronics-audio', 'Audio', 'audio', 'Headphones, speakers and audio equipment.'],
        ['cat-electronics-wearables', 'Wearables', 'wearables', 'Smart watches and wearable devices.'],
        ['cat-electronics-cameras', 'Cameras', 'cameras', 'Cameras, lenses and photography gear.'],
      ],
      'cat-fashion': [
        ['cat-fashion-clothing', 'Clothing', 'clothing', 'Everyday wear and statement pieces.'],
        ['cat-fashion-shoes', 'Shoes', 'shoes', 'Handmade and everyday footwear.'],
        ['cat-fashion-accessories', 'Accessories', 'accessories', 'Bags, jewellery and small accessories.'],
      ],
      'cat-home-living': [
        ['cat-home-living-furniture', 'Furniture', 'furniture', 'Desks, seating and storage.'],
        ['cat-home-living-kitchen', 'Kitchen', 'kitchen', 'Cookware, dinnerware and kitchen tools.'],
        ['cat-home-living-decor', 'Decor', 'decor', 'Textiles, lighting and home accents.'],
      ],
      'cat-books-education': [
        ['cat-books-education-textbooks', 'Textbooks', 'textbooks', 'Course books and study guides.'],
        ['cat-books-education-novels', 'Novels', 'novels', 'Fiction and literary favourites.'],
        ['cat-books-education-stationery', 'Stationery', 'stationery', 'Notebooks, pens and desk supplies.'],
      ],
      'cat-beauty-health': [
        ['cat-beauty-health-skincare', 'Skincare', 'skincare', 'Cleansers, moisturisers and treatments.'],
        ['cat-beauty-health-wellness', 'Wellness', 'wellness', 'Supplements and wellbeing essentials.'],
        ['cat-beauty-health-grooming', 'Grooming', 'grooming', 'Personal care and grooming tools.'],
      ],
      'cat-sports-outdoors': [
        ['cat-sports-outdoors-fitness', 'Fitness', 'fitness', 'Home workout and training equipment.'],
        ['cat-sports-outdoors-cycling', 'Cycling', 'cycling', 'Bikes, helmets and cycling gear.'],
        ['cat-sports-outdoors-camping', 'Camping', 'camping', 'Tents and outdoor essentials.'],
      ],
      'cat-services': [
        ['cat-services-design', 'Design', 'design', 'Brand, graphic and product design.'],
        ['cat-services-repairs', 'Repairs', 'repairs', 'Device, clothing and home repairs.'],
        ['cat-services-tutoring', 'Tutoring', 'tutoring', 'One-to-one lessons and exam support.'],
      ],
    };

    for (let i = 0; i < parents.length; i += 1) {
      const [id, name, slug, description, icon] = parents[i];
      await db
        .prepare('INSERT INTO categories (id, name, slug, description, icon, parent_id, sort_order) VALUES (?, ?, ?, ?, ?, NULL, ?)')
        .bind(id, name, slug, description, icon, i + 1)
        .run();
      for (let j = 0; j < children[id].length; j += 1) {
        const [childId, childName, childSlug, childDescription] = children[id][j];
        await db
          .prepare('INSERT INTO categories (id, name, slug, description, icon, parent_id, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .bind(childId, childName, childSlug, childDescription, icon, id, j + 1)
          .run();
      }
    }
  }

  if ((await countRows(db, 'users')) === 0) {
    const now = nowIso();
    const adminHash = await hashPassword('Admin123!');
    const sellerHash = await hashPassword('Seller123!');
    const buyerHash = await hashPassword('Buyer123!');
    const users: Array<[string, string, string, string, string, string]> = [
      ['u-admin', 'AutoStore Admin', 'admin@autostore.test', adminHash, 'admin', 'free'],
      ['u-buyer', 'Tola Adeyemi', 'buyer@autostore.test', buyerHash, 'buyer', 'free'],
      ['u-nova', 'Ifeoma Okafor', 'nova@autostore.test', sellerHash, 'seller', 'premium'],
      ['u-lagos', 'Kemi Balogun', 'lagos@autostore.test', sellerHash, 'seller', 'free'],
      ['u-hearth', 'Damilola Adebayo', 'hearth@autostore.test', sellerHash, 'seller', 'free'],
      ['u-circuit', 'Chinedu Eze', 'circuit@autostore.test', sellerHash, 'seller', 'free'],
      ['u-pulse', 'Tari Briggs', 'pulse@autostore.test', sellerHash, 'seller', 'free'],
      ['u-pageturn', 'Nneka Obi', 'pageturn@autostore.test', sellerHash, 'seller', 'free'],
      ['u-glow', 'Zainab Musa', 'glow@autostore.test', sellerHash, 'seller', 'free'],
    ];
    for (const [id, name, email, passwordHash, role, plan] of users) {
      await db
        .prepare(
          'INSERT INTO users (id, name, email, password_hash, role, plan, plan_status, suspended, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)',
        )
        .bind(id, name, email, passwordHash, role, plan, 'active', now, now)
        .run();
    }

    const stores: Array<[string, string, string, string, string, string, string]> = [
      ['st-nova', 'u-nova', 'Nova Tech', 'nova-tech', 'Certified pre-owned phones, laptops and accessories, tested and ready to use.', 'Lagos', 'nova@autostore.test'],
      ['st-lagos', 'u-lagos', 'Lagos Threads', 'lagos-threads', 'Modern African prints, handmade shoes and everyday accessories.', 'Lagos', 'lagos@autostore.test'],
      ['st-hearth', 'u-hearth', 'Hearth & Home', 'hearth-and-home', 'Warm, useful pieces for calm and organised homes.', 'Ibadan', 'hearth@autostore.test'],
      ['st-circuit', 'u-circuit', 'Circuit Lab', 'circuit-lab', 'Practical electronics and desk gear for work and study.', 'Abuja', 'circuit@autostore.test'],
      ['st-pulse', 'u-pulse', 'Pulse Sports', 'pulse-sports', 'Fitness and outdoor gear for everyday movement.', 'Port Harcourt', 'pulse@autostore.test'],
      ['st-pageturn', 'u-pageturn', 'PageTurn Books', 'pageturn-books', 'Curated books and study materials for curious minds.', 'Enugu', 'pageturn@autostore.test'],
      ['st-glow', 'u-glow', 'Glow Studio', 'glow-studio', 'Simple skincare and thoughtful design for everyday life.', 'Abuja', 'glow@autostore.test'],
    ];
    for (const [id, userId, name, slug, description, location, email] of stores) {
      await db
        .prepare(
          'INSERT INTO stores (id, user_id, name, slug, description, logo_url, location, contact_email, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)',
        )
        .bind(id, userId, name, slug, description, location, email, now, now)
        .run();
    }
  }

  if ((await countRows(db, 'products')) === 0) {
    const now = nowIso();
    type SeedProduct = {
      id: string;
      seller: string;
      store: string;
      name: string;
      description: string;
      price: number;
      condition: string;
      availability?: string;
      category: string;
      subcategory: string;
      location: string;
      featured?: number;
      sponsored?: number;
      boostDays?: number;
      views: number;
      createdDaysAgo: number;
      image: string;
    };
    const items: SeedProduct[] = [
      {
        id: 'p-iphone-13',
        seller: 'u-nova',
        store: 'st-nova',
        name: 'iPhone 13 · 128GB',
        description:
          'Unlocked iPhone 13 in Midnight with 128GB storage and 89% battery health. Fully tested: face unlock, cameras, charging and network all work. Comes with a protective case and charging cable. Inspection is welcome before payment.',
        price: 62000,
        condition: 'like_new',
        category: 'cat-electronics',
        subcategory: 'cat-electronics-phones',
        location: 'Lagos',
        featured: 1,
        sponsored: 1,
        boostDays: 5,
        views: 248,
        createdDaysAgo: 2,
        image: '/seed/phone.jpg',
      },
      {
        id: 'p-macbook-air',
        seller: 'u-nova',
        store: 'st-nova',
        name: 'MacBook Air M1 · 8GB / 256GB',
        description:
          'Space Grey MacBook Air with Apple M1 chip, 8GB memory and 256GB SSD. Great battery life and a clean, bright display. Includes original 30W charger. Minor cosmetic mark on the lid, shown in photos.',
        price: 78000,
        condition: 'like_new',
        category: 'cat-electronics',
        subcategory: 'cat-electronics-laptops',
        location: 'Lagos',
        featured: 1,
        views: 176,
        createdDaysAgo: 4,
        image: '/seed/laptop.jpg',
      },
      {
        id: 'p-sony-headphones',
        seller: 'u-circuit',
        store: 'st-circuit',
        name: 'Sony WH-1000XM4 Headphones',
        description:
          'Wireless noise-cancelling headphones with excellent sound and long battery life. Light signs of use on the earcups. Includes hard case, audio cable and USB-C charging cable.',
        price: 21000,
        condition: 'used',
        category: 'cat-electronics',
        subcategory: 'cat-electronics-audio',
        location: 'Abuja',
        views: 141,
        createdDaysAgo: 6,
        image: '/seed/headphones.jpg',
      },
      {
        id: 'p-keyboard-k2',
        seller: 'u-circuit',
        store: 'st-circuit',
        name: 'Keychron K2 Mechanical Keyboard',
        description:
          'Compact 75% wireless mechanical keyboard with hot-swappable brown switches and white backlight. Works with macOS, Windows and Linux. Includes original keycaps and cable.',
        price: 8500,
        condition: 'like_new',
        category: 'cat-electronics',
        subcategory: 'cat-electronics-laptops',
        location: 'Abuja',
        featured: 1,
        views: 103,
        createdDaysAgo: 1,
        image: '/seed/keyboard.jpg',
      },
      {
        id: 'p-fitness-watch',
        seller: 'u-pulse',
        store: 'st-pulse',
        name: 'Smart Fitness Watch · AMOLED',
        description:
          'New fitness watch with heart-rate tracking, sleep insights, GPS and 10-day battery life. Silicone strap, magnetic charger and quick-start guide included. Sealed box.',
        price: 11000,
        condition: 'new',
        category: 'cat-electronics',
        subcategory: 'cat-electronics-wearables',
        location: 'Port Harcourt',
        sponsored: 1,
        boostDays: 6,
        views: 87,
        createdDaysAgo: 3,
        image: '/seed/watch.jpg',
      },
      {
        id: 'p-film-camera',
        seller: 'u-circuit',
        store: 'st-circuit',
        name: 'Vintage 35mm Film Camera',
        description:
          'Classic 35mm rangefinder-style camera, recently serviced. Shutter and light meter work correctly. Body only, no lens. A lovely starter camera for anyone curious about film.',
        price: 14000,
        condition: 'used',
        category: 'cat-electronics',
        subcategory: 'cat-electronics-cameras',
        location: 'Abuja',
        views: 64,
        createdDaysAgo: 8,
        image: '/seed/camera.jpg',
      },
      {
        id: 'p-ankara-dress',
        seller: 'u-lagos',
        store: 'st-lagos',
        name: 'Ankara Print Midi Dress',
        description:
          'Hand-tailored midi dress in a bold, breathable Ankara cotton print. Fully lined bodice, side pockets and a concealed back zip. Available in UK sizes 8–16; message the seller with your size before ordering.',
        price: 4500,
        condition: 'new',
        category: 'cat-fashion',
        subcategory: 'cat-fashion-clothing',
        location: 'Lagos',
        featured: 1,
        views: 119,
        createdDaysAgo: 3,
        image: '/seed/dress.jpg',
      },
      {
        id: 'p-leather-loafers',
        seller: 'u-lagos',
        store: 'st-lagos',
        name: 'Handmade Leather Loafers',
        description:
          'Hand-stitched brown leather loafers with cushioned insoles and durable rubber soles. Made to order in sizes 40–46. Natural leather may show slight variation in grain.',
        price: 6800,
        condition: 'new',
        category: 'cat-fashion',
        subcategory: 'cat-fashion-shoes',
        location: 'Lagos',
        views: 76,
        createdDaysAgo: 5,
        image: '/seed/loafers.jpg',
      },
      {
        id: 'p-oak-desk',
        seller: 'u-hearth',
        store: 'st-hearth',
        name: 'Minimal Oak Study Desk',
        description:
          'Solid oak-effect study desk with a slim drawer and cable tidy. Measures 120 × 60 cm. Lightly used and in very good condition, with a few small marks on the underside. Collection from Ibadan or local delivery by arrangement.',
        price: 18000,
        condition: 'used',
        category: 'cat-home-living',
        subcategory: 'cat-home-living-furniture',
        location: 'Ibadan',
        views: 95,
        createdDaysAgo: 7,
        image: '/seed/desk.jpg',
      },
      {
        id: 'p-ceramic-dinner-set',
        seller: 'u-hearth',
        store: 'st-hearth',
        name: 'Ceramic Dinner Set · 16 Pieces',
        description:
          'Matte stoneware dinner set for four: dinner plates, side plates, bowls and mugs. Dishwasher and microwave safe. Soft ivory glaze with a hand-finished rim.',
        price: 7200,
        condition: 'new',
        category: 'cat-home-living',
        subcategory: 'cat-home-living-kitchen',
        location: 'Ibadan',
        featured: 1,
        views: 58,
        createdDaysAgo: 2,
        image: '/seed/dinnerware.svg',
      },
      {
        id: 'p-linen-throw',
        seller: 'u-hearth',
        store: 'st-hearth',
        name: 'Linen Blend Throw Blanket',
        description:
          'Soft linen-cotton throw in a warm oatmeal shade. 130 × 170 cm with a fringed edge. Easy to fold and layer on a sofa or bed. New, never used.',
        price: 3800,
        condition: 'new',
        category: 'cat-home-living',
        subcategory: 'cat-home-living-decor',
        location: 'Ibadan',
        views: 41,
        createdDaysAgo: 1,
        image: '/seed/throw.svg',
      },
      {
        id: 'p-clean-architecture',
        seller: 'u-pageturn',
        store: 'st-pageturn',
        name: 'Clean Architecture · Paperback',
        description:
          'Robert C. Martin’s practical guide to software structure and design. Read once, no highlights or notes inside. A useful reference for students and working developers.',
        price: 1800,
        condition: 'like_new',
        category: 'cat-books-education',
        subcategory: 'cat-books-education-textbooks',
        location: 'Enugu',
        featured: 1,
        views: 67,
        createdDaysAgo: 4,
        image: '/seed/books.jpg',
      },
      {
        id: 'p-sat-bundle',
        seller: 'u-pageturn',
        store: 'st-pageturn',
        name: 'SAT Math Prep Bundle',
        description:
          'Three-book SAT mathematics bundle with practice tests, worked examples and a formula guide. Light pencil marks in the first chapter only. A budget-friendly set for exam season.',
        price: 2500,
        condition: 'new',
        availability: 'out_of_stock',
        category: 'cat-books-education',
        subcategory: 'cat-books-education-textbooks',
        location: 'Enugu',
        views: 33,
        createdDaysAgo: 9,
        image: '/seed/books.jpg',
      },
      {
        id: 'p-skincare-set',
        seller: 'u-glow',
        store: 'st-glow',
        name: 'Matte Clay Skincare Set',
        description:
          'A gentle three-step set for oily and combination skin: clay cleanser, balancing toner and lightweight moisturiser. Vegan, fragrance-free and sealed. Suitable for daily use.',
        price: 3200,
        condition: 'new',
        category: 'cat-beauty-health',
        subcategory: 'cat-beauty-health-skincare',
        location: 'Abuja',
        views: 73,
        createdDaysAgo: 3,
        image: '/seed/beauty.jpg',
      },
      {
        id: 'p-dumbbell-set',
        seller: 'u-pulse',
        store: 'st-pulse',
        name: 'Adjustable Dumbbell Set · 20kg',
        description:
          'Pair of adjustable dumbbells with quick-lock collars and a compact stand. Each side adjusts from 2.5kg to 10kg. Lightly used; plates and handles are clean with minor scuffs.',
        price: 9500,
        condition: 'like_new',
        category: 'cat-sports-outdoors',
        subcategory: 'cat-sports-outdoors-fitness',
        location: 'Port Harcourt',
        views: 52,
        createdDaysAgo: 6,
        image: '/seed/sports.jpg',
      },
      {
        id: 'p-camping-tent',
        seller: 'u-pulse',
        store: 'st-pulse',
        name: '2-Person Camping Tent',
        description:
          'Lightweight two-person dome tent with rainfly, carry bag and pegs. Water-resistant 2000mm floor. New and unopened. Easy to pitch for weekend trips and coastal weekends.',
        price: 8900,
        condition: 'new',
        category: 'cat-sports-outdoors',
        subcategory: 'cat-sports-outdoors-camping',
        location: 'Port Harcourt',
        views: 26,
        createdDaysAgo: 10,
        image: '/seed/camping.svg',
      },
      {
        id: 'p-brand-design',
        seller: 'u-glow',
        store: 'st-glow',
        name: 'Logo & Brand Identity Design',
        description:
          'A thoughtful identity package for small businesses: logo concepts, colour palette, typography guide and social profile kit. Includes two revision rounds. Delivered as editable files within seven days.',
        price: 15000,
        condition: 'new',
        category: 'cat-services',
        subcategory: 'cat-services-design',
        location: 'Remote',
        views: 39,
        createdDaysAgo: 5,
        image: '/seed/design.svg',
      },
    ];

    for (const item of items) {
      const createdAt = new Date(Date.now() - item.createdDaysAgo * 86_400_000).toISOString();
      await db
        .prepare(
          `INSERT INTO products (id, seller_id, store_id, name, description, price_cents, condition, availability, category_id, subcategory_id, location, status, is_featured, is_sponsored, boost_expires_at, views, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          item.id,
          item.seller,
          item.store,
          item.name,
          item.description,
          item.price,
          item.condition,
          item.availability ?? 'in_stock',
          item.category,
          item.subcategory,
          item.location,
          item.featured ?? 0,
          item.sponsored ?? 0,
          item.boostDays ? daysFromNow(item.boostDays) : null,
          item.views,
          createdAt,
          createdAt,
        )
        .run();
      await db
        .prepare('INSERT INTO product_images (id, product_id, url, sort_order) VALUES (?, ?, ?, 0)')
        .bind(`img-${item.id}`, item.id, item.image)
        .run();
    }

    const promotions: Array<[string, string, string, string, number, string, string, string]> = [
      ['pr-iphone', 'p-iphone-13', 'u-nova', 'boost', 999, daysAgoDate(2), daysFromNow(5), 'active'],
      ['pr-watch', 'p-fitness-watch', 'u-pulse', 'boost', 999, daysAgoDate(1), daysFromNow(6), 'active'],
      ['pr-dress', 'p-ankara-dress', 'u-lagos', 'featured', 1499, daysAgoDate(5), daysFromNow(9), 'active'],
      ['pr-keyboard', 'p-keyboard-k2', 'u-circuit', 'boost', 999, daysAgoDate(20), daysAgoDate(13), 'expired'],
    ];
    for (const promo of promotions) {
      await db
        .prepare(
          'INSERT INTO seller_promotions (id, product_id, seller_id, package, amount_cents, starts_at, ends_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(...promo, now)
        .run();
    }

    await db
      .prepare(
        'INSERT INTO subscriptions (id, seller_id, plan, status, amount_cents, started_at, ends_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind('sub-nova', 'u-nova', 'premium', 'active', 0, daysFromNow(-25), daysFromNow(340), daysFromNow(-25))
      .run();

    const ads: Array<[string, string, string, string, string, string, string, number, number, string]> = [
      ['ad-nova-laptops', 'Nova Tech', 'Back-to-study laptop deals', 'Tested pre-owned laptops with a 7-day inspection window. Local pickup in Lagos.', '/seed/laptop.jpg', 'home_banner', '/store/st-nova', 1284, 86, 'approved'],
      ['ad-lagos-prints', 'Lagos Threads', 'New season prints, made in Lagos', 'Hand-tailored Ankara pieces in fresh colours. Message the studio for sizing.', '/seed/dress.jpg', 'category', '/store/st-lagos', 842, 51, 'approved'],
      ['ad-pulse-move', 'Pulse Sports', 'Move every day', 'Fitness gear for home workouts, weekend rides and outdoor trips.', '/seed/sports.jpg', 'search', '/store/st-pulse', 630, 33, 'approved'],
      ['ad-hearth-refresh', 'Hearth & Home', 'Refresh your workspace', 'Warm, practical pieces for a calmer study corner.', '/seed/desk.jpg', 'home_banner', '/store/st-hearth', 0, 0, 'pending'],
    ];
    for (const [id, advertiser, title, body, image, placement, target, impressions, clicks, status] of ads) {
      await db
        .prepare(
          'INSERT INTO advertisements (id, advertiser_name, title, body, image_url, placement, target_url, starts_at, ends_at, status, impressions, clicks, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(id, advertiser, title, body, image, placement, target, daysAgoDate(7), daysFromNow(21), status, impressions, clicks, now, now)
        .run();
    }

    await db
      .prepare(
        'INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status, admin_note, created_at, resolved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind('rep-1', 'u-buyer', 'product', 'p-leather-loafers', 'Misleading availability', 'The listing says in stock, but the seller has not replied to my enquiry for four days.', 'open', '', daysAgoDate(1), null)
      .run();
    await db
      .prepare(
        'INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status, admin_note, created_at, resolved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind('rep-2', 'u-buyer', 'product', 'p-sat-bundle', 'Suspicious pricing', 'The price looked unusually low, so I wanted to check the listing.', 'resolved', 'Checked with the seller. The bundle is correctly priced and marked out of stock.', daysAgoDate(6), daysAgoDate(4))
      .run();

    await db
      .prepare('INSERT INTO contact_messages (id, name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind('msg-1', 'Ada Nwosu', 'ada@example.com', 'Seller account question', 'Can a student seller upgrade to Premium later? I want to start with the free plan.', 'new', daysAgoDate(1))
      .run();
    await db
      .prepare('INSERT INTO contact_messages (id, name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind('msg-2', 'Samuel Idris', 'samuel@example.com', 'Reporting a listing', 'How do I report a product that looks suspicious? I found the report button on the product page.', 'read', daysAgoDate(4))
      .run();

    // Private seller records for Nova Tech (used by Premium AI Insights).
    const sales: Array<[string, string, string | null, string, number, number, number, string, string]> = [
      ['sale-1', 'p-iphone-13', 'iPhone 13 · 128GB', 1, 60000, 48000, daysAgoDate(5), 'Buyer collected in Lagos. Payment made outside AutoStore.'],
      ['sale-2', 'p-macbook-air', 'MacBook Air M1 · 8GB / 256GB', 1, 76000, 61000, daysAgoDate(14), 'Bank transfer confirmed. Delivered by courier.'],
      ['sale-3', null, 'iPhone 12 · 64GB (offline sale)', 1, 59000, 48000, daysAgoDate(40), 'Sold to a returning customer before listing it here.'],
    ];
    for (const [id, productId, name, qty, price, cost, date, notes] of sales) {
      await db
        .prepare(
          'INSERT INTO sales (id, seller_id, product_id, product_name, quantity, sale_price_cents, cost_cents, sale_date, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(id, 'u-nova', productId, name, qty, price, cost, date, notes, now)
        .run();
    }
    const expenses: Array<[string, string, number, string, string, string]> = [
      ['exp-1', 'Courier and delivery', 4500, 'Logistics', daysAgoDate(10), 'Lagos mainland delivery for laptop sale.'],
      ['exp-2', 'Packaging supplies', 3000, 'Supplies', daysAgoDate(20), 'Boxes, bubble wrap and tape.'],
      ['exp-3', 'Listing photography', 4000, 'Marketing', daysAgoDate(42), 'Lightbox and backdrop for product photos.'],
    ];
    for (const [id, title, amount, category, date, notes] of expenses) {
      await db
        .prepare(
          'INSERT INTO expenses (id, seller_id, title, amount_cents, category, expense_date, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(id, 'u-nova', title, amount, category, date, notes, now)
        .run();
    }

    const enquiries: Array<[string, string, string, string | null, string, string, string, string]> = [
      ['enq-1', 'p-iphone-13', 'u-nova', 'u-buyer', 'Tola Adeyemi', 'buyer@autostore.test', 'Is the battery health still 89%? Can I inspect it in Yaba on Saturday?', daysAgoDate(1)],
      ['enq-2', 'p-iphone-13', 'u-nova', null, 'Chidi O.', 'chidi@example.com', 'Would you consider a lower offer, or is the price fixed?', daysAgoDate(3)],
      ['enq-3', 'p-iphone-13', 'u-nova', null, 'Mary A.', 'mary@example.com', 'Does it come with a case and charger?', daysAgoDate(6)],
      ['enq-4', 'p-macbook-air', 'u-nova', 'u-buyer', 'Tola Adeyemi', 'buyer@autostore.test', 'Can you share the cycle count? I am interested this week.', daysAgoDate(2)],
      ['enq-5', 'p-macbook-air', 'u-nova', null, 'Femi B.', 'femi@example.com', 'Is local pickup available on Friday?', daysAgoDate(9)],
      ['enq-6', 'p-iphone-13', 'u-nova', null, 'Grace U.', 'grace@example.com', 'Is this still available?', daysAgoDate(36)],
      ['enq-7', 'p-ankara-dress', 'u-lagos', 'u-buyer', 'Tola Adeyemi', 'buyer@autostore.test', 'Do you have the dress in a UK 12?', daysAgoDate(2)],
      ['enq-8', 'p-ankara-dress', 'u-lagos', null, 'Bisi O.', 'bisi@example.com', 'Can it be delivered to Ikeja?', daysAgoDate(37)],
      ['enq-9', 'p-leather-loafers', 'u-lagos', null, 'Ada K.', 'ada.k@example.com', 'Are sizes 42 and 43 available?', daysAgoDate(1)],
      ['enq-10', 'p-oak-desk', 'u-hearth', null, 'Jide A.', 'jide@example.com', 'What are the exact dimensions?', daysAgoDate(2)],
      ['enq-11', 'p-skincare-set', 'u-glow', null, 'Ruth E.', 'ruth@example.com', 'Is this suitable for sensitive skin?', daysAgoDate(1)],
    ];
    for (const [id, productId, sellerId, buyerId, buyerName, buyerEmail, message, date] of enquiries) {
      await db
        .prepare(
          'INSERT INTO enquiries (id, product_id, seller_id, buyer_id, buyer_name, buyer_email, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(id, productId, sellerId, buyerId, buyerName, buyerEmail, message, 'new', date)
        .run();
      await db
        .prepare('INSERT INTO product_events (id, product_id, type, created_at) VALUES (?, ?, ?, ?)')
        .bind(`evt-${id}`, productId, 'enquiry', date)
        .run();
    }

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const currentViews = 6 + (i % 4);
      const previousViews = 3 + (i % 3);
      for (let j = 0; j < currentViews; j += 1) {
        await db
          .prepare('INSERT INTO product_events (id, product_id, type, created_at) VALUES (?, ?, ?, ?)')
          .bind(`evt-${item.id}-vc-${j}`, item.id, 'view', daysAgoDate(1 + ((i * 3 + j * 5) % 27)))
          .run();
      }
      for (let j = 0; j < previousViews; j += 1) {
        await db
          .prepare('INSERT INTO product_events (id, product_id, type, created_at) VALUES (?, ?, ?, ?)')
          .bind(`evt-${item.id}-vp-${j}`, item.id, 'view', daysAgoDate(31 + ((i * 4 + j * 6) % 27)))
          .run();
      }
    }
  }
}
