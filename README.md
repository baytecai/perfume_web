# Aura Perfumery: aurafragrance.in

A perfume store (EDP, EDT, parfum, attars, roll-ons, body mists, deodorants, gift sets and more) built with Next.js 15 (App Router, JavaScript), PostgreSQL and Prisma. Every product page has a realistic spray demo (real spray video, or a photo-real mist from the nozzle of the product photo) and an AI-assisted admin panel powered by NVIDIA NIM.

## Highlights

- **Spray demo on every product page.** Tapping *Spray* plays the product's own spray video. If it has none, a photo-real mist leaves the nozzle on the product photo. The style depends on the format:
  - Spray bottles: a fine cone of mist.
  - Body mists: a wide cloud. Hair mists: a soft veil.
  - Deodorants: a continuous jet.
  - Attars, roll-ons and solid perfumes: an oil sheen.

  Distance, pulse points and a tip for each format are shown next to the photo.
- **Perfume catalogue model.** Fields: concentration, format, family, ml, bottle shape and colour, longevity, sillage, season, origin, occasions, traits, and a top/heart/base notes pyramid. Every field is filterable, with faceted counts.
- **Home page:**
  - Full-screen cinematic video/photo banner carousel.
  - Fragrance-family tiles.
  - "Scent studio" that compares how each format sprays.
  - Gender cards and occasion tiles.
  - EDP/EDT/Parfum strength guide.
  - Deals, best-sellers, new arrivals, brands, gift sets and attars.
- **Same commerce and admin features as PremiumShopy:**
  - COD orders with a timeline.
  - Coupons, banners, collections, reviews and customers.
  - Inventory, CSV import/export and settings.
  - Shiprocket.
  - Razorpay, behind a switch.

## Structure

```
src/
  app/
    (store)/            storefront: home, perfumes, PDP (/perfumes/[slug]), men, women, brands, categories, collections, cart, checkout, account…
    admin/              admin panel
    api/                public APIs (orders, auth, reviews, search, AI concierge…)
    api/admin/          admin APIs (all require ADMIN/STAFF)
  components/
    product/MistCanvas  photo-real spray / oil-sheen effect;  lib/perfume-config.js: format guides, family themes
    home/ product/ listing/ layout/ cart/ ai/ admin/ seo/
  lib/                  db, auth, settings, catalog, pricing, storage, ai, admin-ai, utils (PERFUME_ATTRS)
prisma/  schema.prisma, seed.mjs, perfume-art.mjs (procedural product/category/banner artwork)
scripts/make-brand.mjs  logo, icons and OG image
deploy/vps/  production compose + nginx + guide       k8s/  scale-out manifests
```

### AI features (NVIDIA NIM)
- **Product from photo:** the vision model reads the brand, name, concentration, ml, format and family from a bottle or box photo. The text model writes the title, copy, notes, SEO and alt text.
- **AI Studio:** photo drafts, SEO fixer, review moderation, homepage copy, and store analytics Q&A.
- **CSV import** with AI enrichment, including filling in notes. **COD risk scoring.**
- **Scent Concierge** chat. It understands family, format, occasion, season, notes and budget, and recommends only from the live catalogue.

## Local development

```bash
cp .env.example .env              # add NVIDIA_API_KEY, AUTH_SECRET
docker compose up -d db           # PostgreSQL 16 on :5432
npm install
npx prisma migrate dev --name init
npm run db:seed                   # admin user, 11 brands, 15 categories, 36 perfumes with artwork, banners, coupons
npm run dev                       # http://localhost:3000   admin: /admin
```

On Windows keep `DATABASE_URL` on `127.0.0.1`, not `localhost`.

`node scripts/make-brand.mjs` regenerates the logo, icons and default social share image.

### Real photos, spray videos and cinematic banners

The demo catalogue uses drawn placeholder images. Replace them with real media:

- **Admin panel:**
  - *Products → edit*: photos, an optional **spray video** (plays when the shopper taps *Spray*), and a click on the photo to aim the nozzle for the mist effect.
  - *Banners → Home · Cinematic hero*: full-screen photo or video slides with a phone crop.
- **In bulk:**
  1. `node scripts/media.mjs prompts` writes `media/PROMPTS.md`, with the folder name and AI prompts for every product and banner.
  2. Drop the files into `media/`.
  3. Run `node scripts/media.mjs import`.

Use the brands' official photos for branded products. Use AI only for your own products, backgrounds and banners.

Default admin: `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`. **Change the password after first login.**

## Production deploy

See **[deploy/vps/README.md](deploy/vps/README.md)**. The stack publishes on `127.0.0.1:3610`, so it can share a server with another store on 3600. GitHub Actions builds the images and deploys on every push to `main`.

```bash
docker compose --profile app up -d --build   # local Docker run
```
