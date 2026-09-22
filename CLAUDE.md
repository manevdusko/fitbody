# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

FitBody.mk is a Next.js 14 (Pages Router) e-commerce storefront for supplements, statically exported (`output: 'export'`) and deployed to GitHub Pages. It is a **headless frontend only** — there is no server runtime in production. All data (products, cart, orders, auth, blog) comes from a separate WordPress/WooCommerce backend at `api.fitbody.mk`, accessed entirely client-side via REST.

The `wordpress-theme/` and `wordpress-integration/` directories contain the PHP backend code (WordPress theme + REST API extensions) that this frontend talks to. They are a separate deployment target (uploaded to the WordPress host, not built by Next.js) but live in this repo for convenience.

## Commands

```bash
npm run dev              # Start dev server (localhost:3000)
npm run build            # Production build -> static export in out/
npm run type-check       # tsc --noEmit
npm run lint              # next lint
npm run lint:fix          # next lint --fix
npm run verify            # scripts/verify-deployment-ready.js — sanity-checks the out/ build before deploy
npm run deploy:test       # type-check + build, for a full pre-deploy dry run
npm run clean              # remove .next, out, node_modules/.cache
```

There is no test runner configured in this repo (no `test` script, no test files) — do not assume Jest/Vitest exist.

Note: `next.config.js` sets `typescript.ignoreBuildErrors: true` and `eslint.ignoreDuringBuilds: true`, so `npm run build` alone will NOT catch type or lint errors. Always run `npm run type-check` and `npm run lint` explicitly when verifying changes.

## Architecture

### Static export + headless WordPress

The app builds to static HTML/JS (`output: 'export'`, `images.unoptimized: true`, `trailingSlash: true`) and is deployed via `.github/workflows/deploy.yml` to GitHub Pages on every push to `main`. Because there's no Node server at runtime, **all data fetching happens client-side in the browser** — there are no `getServerSideProps`, and any `getStaticProps` usage only affects build-time output, not live data. Product/cart/auth state loads after hydration via `react-query` and the context providers.

Two backend base URLs are derived from `API_DOMAIN` (default `api.fitbody.mk`):
- `WORDPRESS_API_URL` → `/wp-json/wp/v2` (posts, pages, users)
- `WOOCOMMERCE_API_URL` → `/wp-json/wc/v3`, but the frontend actually talks to a **custom proxy** at `/wp-json/fitbody/v1` (see `WOOCOMMERCE_PROXY_URL` in `src/utils/api.ts`) — this custom `fitbody/v1` namespace is implemented in `wordpress-theme/functions.php` and wraps WooCommerce for cart/order/dealer endpoints not exposed by stock WooCommerce REST.

### API client (`src/utils/api.ts`)

Single source of truth for all backend calls, organized as domain sub-clients: `productsApi`, `authApi`, `cartApi`, `orderApi`, `dealerApi`, `contactApi`. Two shared axios instances (`wpApi`, `wcApi`) carry common interceptor logic:
- Request interceptor attaches `Authorization: Bearer <token>` from the `auth_token` cookie, and a generated `X-Cart-Session` id (persisted in a `cart_session` cookie) so the guest cart survives across requests without a logged-in user.
- Response interceptor persists any `X-Cart-Session` the server rotates in, and clears `auth_token` on 401.

When adding a new backend integration, add a method to the relevant sub-client here rather than calling axios directly from components/hooks.

### State layering

Three React contexts wrap the app in `pages/_app.tsx`, each backed by a corresponding hook that owns the actual state logic (contexts are thin `createContext`/provider wrappers):
- `LanguageContext` (`src/contexts/LanguageContext.tsx`) — active locale (`mk` default, plus `en`/`es`/`sq`), dynamically `import()`s the matching `src/translations/<lang>.json`, and exposes a dotted-key `t()` lookup function with `{{param}}` interpolation. Falls back to `mk` on load failure.
- `AuthContext` / `useAuthState` (`src/hooks/useAuth.ts`) — user session backed by the `auth_token` cookie.
- `CartContext` / `useCartState` (`src/hooks/useCart.ts`) — cart backed by the `cart_session` cookie, independent of login state (guest carts are supported).

Provider order in `_app.tsx` matters: `LanguageProvider` → `NotificationProvider` → `AuthProvider` → `CartProvider`. `RouteHandler` and a global `LoadingScreen` (driven by `usePageLoading`) sit alongside `Layout` at the app root.

### Translations

`src/translations/{mk,en,es,sq}.json` must be kept in sync — the four files are expected to have matching key structures since `t()` falls back to `mk` for any file that fails to load, and to the raw key string if a key is missing within a loaded file. When adding new UI text, add the key to all four files, not just one.

### Path aliases

`tsconfig.json` defines `@/*` plus specific aliases (`@/components/*`, `@/utils/*`, `@/types/*`, `@/contexts/*`, `@/hooks/*`, `@/translations/*`, `@/styles/*`) rooted at `src/`. Use these instead of relative imports crossing directories.

### Pages structure (Pages Router, not App Router)

`pages/` is a standard Next.js Pages Router tree: `pages/products/[slug].tsx`, `pages/blog/[slug].tsx`, `pages/dealer/*` (a self-serve dealer portal: login/register/dashboard/orders/products/profile, gated by `AuthContext`), `pages/api/sitemap.xml.ts` (the only API route — note this still runs at build time only under static export). `pages/_error.tsx` and `pages/404.tsx` provide custom error pages.

### SEO

`src/components/SEO/SEOHead.tsx` and `StructuredData.tsx` + `src/utils/seoUtils.ts` centralize per-page meta tags and JSON-LD; use these rather than hand-rolling `<Head>` blocks in new pages.

## Environment configuration

Copy `.env.example` → `.env.local` for local dev. Key variables: `WORDPRESS_API_URL`, `WOOCOMMERCE_API_URL`, `API_DOMAIN`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_API_DOMAIN`. Production values are injected directly as env vars in `.github/workflows/deploy.yml`, not read from a committed `.env.production`. `.env.local.example` documents additional local-only overrides.
