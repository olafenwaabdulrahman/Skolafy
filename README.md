# Skolafy - AI-Powered Learning Platform

Skolafy is built with **React 19 + Vite 8**, **Tailwind CSS v4**, **Firebase**, and a secure **server-side `/api/*` proxy** (`server.ts` for Node/AI Studio and `netlify/functions/api.ts` for Netlify serverless hosting).

## Security Architecture

```text
User Browser (dist/)  -->  Serverless / Backend Proxy (/api/*)  -->  Gemini / Paystack
```

- **Zero secret keys in the frontend:** `GEMINI_API_KEY`, `PAYSTACK_SECRET_KEY`, `GEMMA_API_KEY`, `GROQ_API_KEY`, and `OPENROUTER_API_KEY` are read **only** on the server/serverless runtime (`process.env.*`), never prefixed with `VITE_`, and never bundled into `dist/`.
- **Strict origin & abuse protections:** Allowlisted CORS origins, per-IP rate limiting on AI/payment endpoints, request payload limits, safe Paystack callback URL validation, and security headers.

---

## Deploying to Netlify (Frontend + Built-in Serverless `/api/*` Proxy)

1. Push this repository to **GitHub** (`.gitignore` excludes `.env*`, `node_modules/`, `dist/`, `.netlify/`, `.vercel/`, and local scratch key files).
2. In **Netlify**, click **Add new site → Import an existing project** and select your GitHub repo.
3. Netlify reads `netlify.toml` automatically:
   - **Build command:** `npm run build:client`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions` (automatically serves `/api/*` serverlessly so your secret keys stay off the browser)
4. In **Netlify → Site configuration → Environment variables**, add your **server-side** secrets (do **not** add `VITE_` prefixes to secrets):
   - `GEMINI_API_KEY`
   - `PAYSTACK_SECRET_KEY`
   - `APP_URL` = your live Netlify URL (e.g. `https://your-site.netlify.app`)
   - Optional: `GEMMA_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `ALLOWED_ORIGINS`
   - *(Optional)* Only set `VITE_API_BASE_URL` if you want the frontend to call a separate external HTTPS backend (`server.ts`) instead of Netlify's built-in serverless `/api/*` function.
5. In **Firebase Console → Authentication → Settings → Authorized domains**, add your Netlify domain so Google Sign-In works.

---

## Full-Stack Node.js Hosting (Render / Railway / Cloud Run)

- **Build command:** `npm run build`
- **Start command:** `npm run start`
- **Port:** Uses `process.env.PORT` (defaults to `3000`)

---

## Local Development

```bash
cp .env.example .env
npm install
npm run dev
```

Visit `http://localhost:3000`.
