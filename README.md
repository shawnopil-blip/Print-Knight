# Print Knight Vercel Site

Deployable Print Knight storefront, receiver panel, and zero-dependency Node API.

## Local Run

```bash
npm run dev
```

Open `http://localhost:3000`.

## Vercel Deploy

1. Push this folder as its own Git repository.
2. Import the repository in Vercel.
3. Keep the framework preset as **Other**.
4. Add environment variables from `.env.example`.
5. Deploy.

`vercel.json` sends every request to `api/index.js`, which reuses `server.js` for both the API and static storefront.

## Security Controls

- API requests are rate-limited per IP.
- Failed staff sign-ins still get a stricter lockout after repeated bad PINs.
- Customer forms, staff CRUD, order IDs, payment IDs, filenames, MIME labels, product options, offer codes, and statuses are sanitized server-side.
- Prices and totals are recomputed on the server; client totals are ignored.
- Staff file downloads require a valid bearer token.

## Data Storage Note

The app includes a JSON seed store and bundled product images. On Vercel, runtime writes use `/tmp/print-knight-data` so the function can run without write errors, but `/tmp` is not durable across cold starts or redeploys.

For real production orders, uploads, and product edits, move persistence to durable services such as Vercel Postgres/KV plus Vercel Blob, then adapt the small persistence helpers in `server.js`.
