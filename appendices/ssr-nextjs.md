# Server-Side Rendering (SSR) & Modern React Frameworks

Finance companies increasingly use Next.js and Remix for customer portals due to SEO, performance, and security requirements. Expect SSR questions in 70%+ of senior interviews at companies like Wise, Revolut, and modern banks.

---

## Table of Contents

1. [SSR vs CSR vs SSG — The Rendering Spectrum](#1-ssr-vs-csr-vs-ssg--the-rendering-spectrum)
2. [Next.js Data Fetching Patterns](#2-nextjs-data-fetching-patterns)
3. [React Server Components (RSC)](#3-react-server-components-rsc)
4. [Hydration & Common Issues](#4-hydration--common-issues)
5. [Streaming & Suspense](#5-streaming--suspense)
6. [SEO & Meta Tags](#6-seo--meta-tags)
7. [Authentication in SSR](#7-authentication-in-ssr)
8. [API Routes & BFF Pattern](#8-api-routes--bff-pattern)
9. [Performance Optimization](#9-performance-optimization)
10. [Common Interview Questions](#10-common-interview-questions)

---

## 1. SSR vs CSR vs SSG — The Rendering Spectrum

### Client-Side Rendering (CSR)

```tsx
// Traditional React SPA
function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/api/accounts').then(res => res.json()).then(setData);
  }, []);

  if (!data) return <Spinner />;
  return <div>{data.balance}</div>;
}
```

**Timeline:**
1. Server sends empty HTML + JS bundle
2. Browser downloads & executes JS
3. React renders loading state
4. API call fetches data
5. React re-renders with data

**Pros:** Simple, interactive immediately after load  
**Cons:** Slow TTFB, poor SEO, visible loading states

---

### Server-Side Rendering (SSR)

```tsx
// Next.js App Router
async function Dashboard() {
  const data = await fetch('/api/accounts').then(res => res.json());
  return <div>{data.balance}</div>;
}
```

**Timeline:**
1. Server fetches data
2. Server renders HTML with data
3. Browser receives complete HTML (FCP is fast!)
4. Browser downloads JS (hydration)
5. React attaches event handlers

**Pros:** Fast FCP, SEO-friendly, no loading states  
**Cons:** Slower TTFB (server waits for data), more complex

---

### Static Site Generation (SSG)

```tsx
// Next.js Pages Router
export async function getStaticProps() {
  const products = await fetch('/api/products').then(res => res.json());
  return { props: { products }, revalidate: 3600 }; // Re-generate hourly
}

export default function ProductsPage({ products }: { products: Product[] }) {
  return <ProductGrid products={products} />;
}
```

**Timeline:**
1. Build time: fetch data & render HTML
2. Runtime: serve pre-rendered HTML instantly (CDN)

**Pros:** Fastest possible (CDN), cheap hosting  
**Cons:** Build time scales with pages, stale data until rebuild

---

### Incremental Static Regeneration (ISR)

```tsx
export async function getStaticProps() {
  const rates = await fetch('/api/exchange-rates').then(res => res.json());
  return {
    props: { rates },
    revalidate: 60, // Re-generate every 60s in background
  };
}
```

Combines SSG's speed with SSR's freshness. First user after 60s triggers regeneration in the background.

---

### Decision Matrix

| Use Case | Best Approach |
|----------|--------------|
| Marketing pages, blog | SSG |
| Product listings (updated hourly) | ISR |
| User dashboard (personalised) | SSR or RSC |
| Admin panel (low traffic) | SSR |
| Public API docs | SSG |
| Stock ticker (real-time) | CSR with WebSocket |
| Search results | SSR (SEO) + CSR (filters) |

---

## 2. Next.js Data Fetching Patterns

### App Router (React 18+) — Server Components by Default

```tsx
// app/dashboard/page.tsx — This is a SERVER component
async function DashboardPage() {
  // Runs on SERVER only — never sent to client
  const accounts = await db.account.findMany({
    where: { userId: session.userId },
  });

  return (
    <div>
      <h1>Your Accounts</h1>
      {accounts.map(acc => (
        <AccountCard key={acc.id} account={acc} />
      ))}
    </div>
  );
}
```

**Key benefits:**
- Zero JavaScript sent for static content
- Direct database access (no API layer needed)
- Secret keys safe (never exposed to client)

---

### Pages Router (Legacy but Still Common)

```tsx
// pages/dashboard.tsx
export async function getServerSideProps(context: GetServerSidePropsContext) {
  const session = await getSession(context);
  if (!session) {
    return { redirect: { destination: '/login', permanent: false } };
  }

  const accounts = await fetchAccounts(session.userId);

  return {
    props: { accounts },
  };
}

export default function Dashboard({ accounts }: { accounts: Account[] }) {
  return <AccountList accounts={accounts} />;
}
```

---

### Client-Side Fetching in Server Components

```tsx
// Server Component
async function DashboardPage() {
  const staticData = await fetchStaticContent(); // Server

  return (
    <div>
      <StaticSection data={staticData} />
      <InteractiveWidget /> {/* Client Component for dynamic data */}
    </div>
  );
}

// app/components/InteractiveWidget.tsx
'use client'; // Mark as Client Component

export function InteractiveWidget() {
  const { data } = useSWR('/api/live-rates', fetcher, {
    refreshInterval: 5000,
  });
  return <div>{data?.rate}</div>;
}
```

---

## 3. React Server Components (RSC)

### The Rules

| Server Components | Client Components |
|------------------|-------------------|
| ✅ Direct database access | ❌ Cannot access server-only APIs |
| ✅ Use secret env vars | ❌ Env vars exposed to client |
| ✅ Zero JS to client | ✅ Can use hooks (useState, useEffect) |
| ❌ No hooks | ✅ Can use browser APIs (localStorage) |
| ❌ No event handlers | ✅ Event handlers |
| ✅ async/await at component level | ❌ Cannot be async |
| ✅ Import server-only packages | ✅ Import client-side libraries |

### Composing Server & Client Components

```tsx
// ✅ Correct — Server Component passes data to Client Component
async function ProductPage({ id }: { id: string }) {
  const product = await db.product.findUnique({ where: { id } });
  return <AddToCartButton product={product} />;
}

// Client Component
'use client';
function AddToCartButton({ product }: { product: Product }) {
  const [loading, setLoading] = useState(false);
  const handleClick = () => {
    setLoading(true);
    fetch('/api/cart', { method: 'POST', body: JSON.stringify(product) });
  };
  return <button onClick={handleClick}>Add to Cart</button>;
}
```

```tsx
// ❌ Wrong — Cannot pass Server Component as prop to Client Component
'use client';
function Layout({ children }: { children: React.ReactNode }) {
  // This marks the ENTIRE tree as client-side — children are client too!
}

// ✅ Correct — Use composition via `children`
// Layout.tsx (Server Component)
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ServerSidebar /> {/* Server Component */}
      {children}         {/* Can be Server or Client Components */}
    </div>
  );
}
```

---

## 4. Hydration & Common Issues

### What Is Hydration?

1. Server renders `<div>3</div>` and sends HTML
2. Client downloads React bundle
3. React renders `<Counter initial={3} />` in memory
4. React **compares** its output to existing DOM
5. If they match, React attaches event handlers to existing DOM
6. If they **don't match** → **hydration mismatch** → React discards server HTML and re-renders from scratch

### Classic Hydration Mismatch

```tsx
// ❌ Wrong — Date.now() different on server vs client
function Timestamp() {
  return <div>{Date.now()}</div>;
}
// Server renders: <div>1709040000000</div>
// Client renders: <div>1709040123456</div> — MISMATCH!
```

```tsx
// ✅ Fix 1: useEffect (client-only)
function Timestamp() {
  const [time, setTime] = useState<number | null>(null);
  useEffect(() => { setTime(Date.now()); }, []);
  return <div>{time ?? 'Loading...'}</div>;
}

// ✅ Fix 2: Suppress hydration warning (if mismatch is expected)
function Timestamp() {
  return <div suppressHydrationWarning>{Date.now()}</div>;
}
```

### localStorage Hydration Trap

```tsx
// ❌ Wrong — localStorage doesn't exist on server
function Theme() {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  // ❌ ReferenceError: localStorage is not defined (server)
}

// ✅ Correct — Check for window existence
function Theme() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light'; // Server default
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    localStorage.setItem('theme', theme);
  }, [theme]);
}
```

### Random Values Cause Mismatches

```tsx
// ❌ Wrong
function RandomBackground() {
  const color = `hsl(${Math.random() * 360}, 70%, 80%)`;
  return <div style={{ backgroundColor: color }}>Content</div>;
}

// ✅ Fix: Use `useId()` for stable IDs across server/client
import { useId } from 'react';
function UniqueElement() {
  const id = useId(); // Same on server and client!
  return <div id={id}>Content</div>;
}
```

---

## 5. Streaming & Suspense

### Streaming SSR (React 18+)

Traditional SSR: server waits for ALL data before sending HTML.  
Streaming SSR: server sends HTML incrementally as components resolve.

```tsx
// app/dashboard/page.tsx
import { Suspense } from 'react';

export default function Dashboard() {
  return (
    <div>
      <h1>Dashboard</h1>

      {/* Fast content renders immediately */}
      <AccountSummary />

      {/* Slow content streams in later */}
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionList />
      </Suspense>

      <Suspense fallback={<ChartSkeleton />}>
        <SpendingChart />
      </Suspense>
    </div>
  );
}

// This component can be slow — won't block the page
async function TransactionList() {
  const txns = await fetchTransactions(); // 2 seconds
  return <div>{txns.map(...)}</div>;
}
```

**Result:**  
1. Server sends `<h1>`, `<AccountSummary>`, skeletons instantly
2. Browser shows partial page immediately (fast TTFB)
3. Server continues fetching slow data
4. Server streams `<TransactionList>` HTML when ready
5. Client replaces skeleton with real content

### Parallel Data Fetching

```tsx
// ❌ Sequential — 3 seconds total
async function Dashboard() {
  const user = await fetchUser();       // 1s
  const accounts = await fetchAccounts(user.id); // 1s
  const txns = await fetchTransactions();        // 1s
  return <div>...</div>;
}

// ✅ Parallel — 1 second total
async function Dashboard() {
  const [user, accounts, txns] = await Promise.all([
    fetchUser(),
    fetchAccounts(userId), // If userId is available
    fetchTransactions(),
  ]);
  return <div>...</div>;
}
```

---

## 6. SEO & Meta Tags

### Next.js App Router Metadata

```tsx
// app/products/[id]/page.tsx
import { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const product = await fetchProduct(params.id);

  return {
    title: `${product.name} | BankShop`,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: [{ url: product.imageUrl }],
    },
    twitter: {
      card: 'summary_large_image',
    },
  };
}

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = await fetchProduct(params.id);
  return <ProductDetails product={product} />;
}
```

**Generates:**
```html
<head>
  <title>iPhone 15 | BankShop</title>
  <meta name="description" content="Latest iPhone with..." />
  <meta property="og:title" content="iPhone 15" />
  <meta property="og:image" content="https://..." />
</head>
```

### Pages Router (next/head)

```tsx
import Head from 'next/head';

export default function ProductPage({ product }: { product: Product }) {
  return (
    <>
      <Head>
        <title>{product.name} | BankShop</title>
        <meta name="description" content={product.description} />
        <meta property="og:title" content={product.name} />
        <meta property="og:image" content={product.imageUrl} />
      </Head>
      <ProductDetails product={product} />
    </>
  );
}
```

### Structured Data (JSON-LD) for Rich Snippets

```tsx
export default function ProductPage({ product }: { product: Product }) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'GBP',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <ProductDetails product={product} />
    </>
  );
}
```

---

## 7. Authentication in SSR

### Session Validation on Server

```tsx
// app/dashboard/page.tsx
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

async function DashboardPage() {
  const session = await validateSession(cookies().get('session')?.value);

  if (!session) {
    redirect('/login');
  }

  const accounts = await db.account.findMany({
    where: { userId: session.userId },
  });

  return <AccountList accounts={accounts} />;
}
```

### Middleware for Route Protection

```tsx
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('session')?.value;

  // Protected routes
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // Public-only routes (redirect logged-in users)
  if (request.nextUrl.pathname.startsWith('/login')) {
    if (token) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/signup'],
};
```

### Passing Auth Context to Client Components

```tsx
// Server Component
async function Layout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <SessionProvider session={session}>
      {children}
    </SessionProvider>
  );
}

// Client Component
'use client';
function ProfileMenu() {
  const { user } = useSession();
  return <div>{user?.name}</div>;
}
```

---

## 8. API Routes & BFF Pattern

### Next.js API Route (Backend for Frontend)

```tsx
// app/api/transactions/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const session = await validateSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('accountId');

  // Call internal microservice (not exposed to internet)
  const transactions = await fetch(`http://internal-api/accounts/${accountId}/txns`, {
    headers: { 'X-Internal-Key': process.env.INTERNAL_API_KEY! },
  }).then(res => res.json());

  return NextResponse.json(transactions);
}

export async function POST(request: NextRequest) {
  const session = await validateSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();

  // Validate input
  if (!body.amount || body.amount <= 0) {
    return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
  }

  // Business logic
  const result = await processTransaction(body);
  return NextResponse.json(result);
}
```

### Why BFF Pattern?

- Aggregate multiple microservices into one client request
- Hide internal service structure
- Add caching, rate limiting, auth
- Transform data for frontend needs

---

## 9. Performance Optimization

### Image Optimization

```tsx
import Image from 'next/image';

// ❌ Wrong
<img src="/profile.jpg" alt="Profile" />

// ✅ Correct — automatic optimization, lazy loading, WebP
<Image
  src="/profile.jpg"
  alt="Profile"
  width={200}
  height={200}
  priority // For LCP images
/>
```

### Font Optimization

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body>{children}</body>
    </html>
  );
}
// Fonts are self-hosted, subset, and optimized automatically
```

### Route Prefetching

```tsx
import Link from 'next/link';

// Next.js automatically prefetches visible <Link> components
<Link href="/dashboard">Dashboard</Link>

// Disable prefetch for less important routes
<Link href="/settings" prefetch={false}>Settings</Link>
```

### Static Assets via CDN

```tsx
// next.config.js
module.exports = {
  images: {
    domains: ['cdn.bank.com'],
  },
  assetPrefix: process.env.NODE_ENV === 'production' ? 'https://cdn.bank.com' : '',
};
```

---

## 10. Common Interview Questions

### Q1: "Explain the difference between SSR and SSG."

**Answer:**  
SSR renders HTML on-demand for each request, always showing fresh data but with slower TTFB. SSG pre-renders HTML at build time, serving it instantly from a CDN but with potentially stale data. ISR (Incremental Static Regeneration) combines both: serves stale content immediately while regenerating in the background.

For a banking app, I'd use SSR for user dashboards (personalised), SSG for marketing pages, and ISR for product listings updated hourly.

---

### Q2: "What causes hydration mismatches?"

**Answer:**  
Server renders HTML with one value, but client renders with a different value during hydration. Common causes:

1. `Date.now()`, `Math.random()` — different on server vs client
2. `localStorage` — doesn't exist on server
3. Browser-only APIs (`window`, `navigator.userAgent`)
4. Conditional rendering based on client state

**Fix:** Use `useEffect` to defer client-only rendering, or `suppressHydrationWarning` if the mismatch is expected.

---

### Q3: "How would you handle authentication in Next.js?"

**Answer:**  
1. **Middleware** for route protection (redirects unauthenticated users)
2. **Server Components** validate session on each request (no stale auth state)
3. **HTTP-only cookies** for session tokens (XSS-safe)
4. **API routes** as BFF layer (hide internal APIs, add auth checks)

For client-side nav, I'd use a context provider to share session state across Client Components, validated once on the server.

---

### Q4: "When would you use Server Components vs Client Components?"

**Answer:**  

| Use Server Component | Use Client Component |
|---------------------|---------------------|
| Fetching data | User interactions (onClick, onChange) |
| Accessing database | Browser APIs (localStorage, geolocation) |
| Keeping secrets safe | Hooks (useState, useEffect) |
| Large dependencies (stay on server) | Animation libraries (Framer Motion) |
| Static content (no interactivity) | Forms, modals, dropdowns |

Default to Server Components for better performance, only add `'use client'` when needed.

---

### Q5: "How does streaming SSR improve performance?"

**Answer:**  
Traditional SSR: server waits for ALL data before sending any HTML (slow TTFB).  
Streaming SSR: server sends HTML incrementally as components resolve.

With `<Suspense>`, fast content (header, nav) renders immediately while slow content (heavy DB query) streams in later. Browser shows partial page faster (better FCP), and slow data doesn't block fast data.

---

### Q6: "How would you implement SEO for dynamic product pages?"

**Answer:**  
1. Use `generateMetadata` (App Router) to dynamically set title, description, OG tags
2. Add structured data (JSON-LD) for rich snippets in search results
3. Generate sitemap with all product URLs
4. Use SSR or ISR (not CSR) so crawlers see content immediately
5. Ensure fast Core Web Vitals (LCP, CLS, FID)

For e-commerce, I'd use ISR with hourly revalidation — products don't change every second but should be findable by Google.

---

### Q7: "What's the BFF pattern and why use it?"

**Answer:**  
Backend for Frontend — API routes that aggregate/transform microservices for the frontend's needs.

**Benefits:**
- Hide internal service URLs and structure
- Add auth, rate limiting, caching in one place
- Reduce client-side requests (1 BFF call vs 5 microservice calls)
- Transform data to match UI needs (backend sends `snake_case`, BFF converts to `camelCase`)

For a banking dashboard, I'd use a BFF route that calls 3 services (accounts, transactions, notifications) and returns a single combined response.

---

### Q8: "How do you handle environment variables in Next.js?"

**Answer:**  
- `NEXT_PUBLIC_*` prefix → exposed to client (use sparingly!)
- No prefix → server-only (safe for secrets)
- Never commit `.env.local` to git
- Use Vercel/AWS Secrets Manager for production

```bash
# .env.local
DATABASE_URL=postgres://...        # Server-only (safe)
API_SECRET=abc123                   # Server-only (safe)
NEXT_PUBLIC_API_URL=https://api.bank.com # Client-exposed
```

---

## Quick Reference: SSR Checklist

| Feature | Next.js Pattern |
|---------|-----------------|
| SSR page | App Router: Server Component by default |
| Static page | `export const dynamic = 'force-static'` |
| Client-side interaction | `'use client'` directive |
| Auth check | Middleware + Server Component session validation |
| SEO meta tags | `generateMetadata` (App Router) |
| API endpoint | `app/api/[route]/route.ts` |
| Streaming | `<Suspense fallback={<Skeleton />}>` |
| Image optimization | `<Image>` from `next/image` |
| Font optimization | `next/font/google` |
| Prevent hydration mismatch | `useEffect` for client-only code |
| Environment variables | `NEXT_PUBLIC_*` for client, no prefix for server |
| Route protection | Middleware with cookie check |

---

## Resources

- [Next.js Docs](https://nextjs.org/docs)
- [React Server Components RFC](https://github.com/reactjs/rfcs/blob/main/text/0188-server-components.md)
- [Remix Docs](https://remix.run/docs)
- [Web.dev: Rendering Patterns](https://web.dev/rendering-on-the-web/)
