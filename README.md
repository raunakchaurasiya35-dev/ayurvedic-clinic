# Shri Baidyanath Ayurvedic: online shop

Next.js 16, MongoDB, ImageKit. No payment gateway: customers pay cash on delivery or agree payment by phone.

## 1. See it in two minutes (no accounts needed)

You need Node.js 20.19 or newer (22 is best).

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without a database the shop shows the starter content. Orders, forms and the admin stay switched off until step 2.

## 2. Connect the database and admin

1. Create a free cluster at MongoDB Atlas. Add a database user. Under Network Access, allow your IP (and `0.0.0.0/0` if you host on Render, which has no fixed IP on the free plan).
2. Copy `.env.example` to `.env.local` and fill it in:

| Name | What to put |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` now, `https://your-domain` when live |
| `MONGODB_URI` | The connection string from Atlas |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Your first login. 12 or more characters with letters and numbers |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit > Developer options > API keys |

3. Run:

```bash
npm run seed
npm run dev
```

4. Sign in at http://localhost:3000/admin, then delete `ADMIN_PASSWORD` from `.env.local`.

`npm run seed` only fills empty sections, so running it again never overwrites your work.

## 3. Go live on Render (or any Node host)

1. Push this folder to a private GitHub repository. `.env.local` is ignored and must stay out of it.
2. Render > New > Web Service. Build: `npm ci && npm run build`. Start: `npm start`. Health check: `/api/health`.
3. Add the same environment variables there, with `NEXT_PUBLIC_SITE_URL` set to the real `https://` address. It is used for the sitemap, canonical links and login cookie. Rebuild after changing it.
4. Run `npm run seed` once from your computer with the live `MONGODB_URI`.

Run one instance. Saved changes appear at once on that instance; with several, the others catch up within an hour.

## 4. Before you accept orders

- Settings: registered name, licence number, GSTIN, grievance officer, PIN code, delivery charge, cash limit, return period.
- Products: real photos, true stock (starter stock is 50 each), manufacturer and licence number from each pack.
- Check every ingredient, dose and caution against the actual label.
- Read the policy pages and change anything you don't do.
- Discounts: `WELCOME10` is an example and is switched off.

## 5. After launch, for search engines

1. Google Search Console: add the site, paste the code in Settings > Search engines, submit `/sitemap.xml`.
2. Google Business Profile: list the Varanasi shop with exactly the same name, address and phone.
3. Google Merchant Center: add `/google-products.xml` as a scheduled feed for free product listings. Use real photos first.
4. Bing Webmaster Tools: import from Search Console.
5. Publish useful blog posts regularly, and ask real customers for reviews.

## Where things are

| Path | What it is |
| --- | --- |
| `src/app/(store)` | Shop pages |
| `src/app/(store)/actions.ts` | Cart prices, orders, forms |
| `src/app/admin` | Admin pages and `actions.ts`, which checks the login on every change |
| `src/lib/admin/resources.ts` | Every admin form. Add a field here and it appears in the form with checks |
| `src/lib/pricing.ts` | The only place totals and discounts are worked out |
| `src/lib/seo.ts` | Titles, canonical links and structured data |
| `src/seed` | Starter content |
| `src/app/globals.css` | Colours, fonts, buttons |

## Good to know

- Forgot the password? Set `ADMIN_EMAIL` and a new `ADMIN_PASSWORD` in `.env.local`, then run `npm run reset-password`.
- Changing a product's web address creates the redirect for you. Addresses from the previous website also redirect.
- A review goes live only after you approve it. Star ratings reach Google only when approved reviews exist.
- Backups: Atlas free clusters are not backed up. Use a paid tier or `mongodump` once you have orders.
