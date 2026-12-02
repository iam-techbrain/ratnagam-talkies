# Ratnagam Talkies

The portfolio, blog, and Studio Admin run on Next.js using JSON storage and WebP image uploads via **Vercel Blob** (with local `uploads/` fallback in development). No external database is required.

## Deploy on Vercel

1. Push this repository to GitHub and import it in **Vercel**.
2. In your Vercel project, go to **Storage → Create Database → Blob** (create a **Public** Blob store) and connect it to the project. Vercel will automatically set `BLOB_READ_WRITE_TOKEN`.
3. In **Settings → Environment Variables**, add:
   - `ADMIN_PASSWORD`: an 8–128 character password for Studio Admin (`/admin`, username `admin`).
   - *(Optional)* `AUTH_SECRET`: a random secret string for signing admin session cookies.
4. Redeploy the project and open `/admin` to sign in, write blog posts, manage services/profiles, and upload images (JPG, PNG, or WebP under **2 MB**, automatically converted to **WebP**).

## Run locally

Use Node.js 22.13 or newer. Copy `.env.example` to `.env.local` and set `ADMIN_PASSWORD`. Without `BLOB_READ_WRITE_TOKEN`, local JSON data and converted WebP images are saved in the ignored `uploads/` directory.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. To test the production build locally, run `npm run build` followed by `npm start`.
