// import { Link } from 'react-router-dom';
// import { useSelector } from 'react-redux';
// import { ArrowRight, BadgePercent, ShieldCheck, Truck } from 'lucide-react';
// import ProductCard from '../../components/common/ProductCard';
// import ProductImage from '../../components/common/ProductImage';
// import ErrorState from '../../components/common/ErrorState';
// import { SkeletonCards } from '../../components/ui/Skeleton';
// import useAsync from '../../hooks/useAsync';
// import useDocumentTitle from '../../hooks/useDocumentTitle';
// import { productService } from '../../services/productService';
// import { selectStore } from '../../features/products/settingsSlice';
// import { formatMoney } from '../../utils/format';

// export default function Home() {
//   const store = useSelector(selectStore);
//   useDocumentTitle('Home');
//   const cats = useAsync(() => productService.categories({ limit: 12 }), []);
//   const trending = useAsync(() => productService.trending(8), []);
//   const offers = useAsync(() => productService.publicOffers(), []);

//   return (
//     <>
//       <section className="bg-gradient-to-br from-brand-800 to-brand-600 text-white">
//         <div className="mx-auto max-w-7xl px-4 py-14 sm:py-20">
//           <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">Everything you need, from {store.storeName}</h1>
//           <p className="mt-4 max-w-xl text-brand-50">Shop online and pick up the same great prices you get at our counters.</p>
//           <Link to="/shop" className="btn mt-6 bg-white text-brand-800 hover:bg-brand-50">Shop now <ArrowRight className="h-4 w-4" /></Link>
//         </div>
//       </section>

//       <div className="mx-auto max-w-7xl space-y-12 px-4 py-10">
//         <ul className="grid gap-4 sm:grid-cols-3">
//           {[
//             { icon: Truck, title: 'Doorstep delivery', text: store.freeDeliveryThreshold > 0 ? `Free delivery above ${formatMoney(store.freeDeliveryThreshold)}` : 'Delivered to your address' },
//             { icon: BadgePercent, title: 'Offers & coupons', text: 'Apply coupon codes at checkout' },
//             { icon: ShieldCheck, title: 'Easy returns', text: store.returnWindowDays ? `${store.returnWindowDays}-day return window` : 'Simple return process' },
//           ].map(({ icon: Icon, title, text }) => (
//             <li key={title} className="card flex items-center gap-3 p-4">
//               <span className="rounded-lg bg-brand-50 p-2 text-brand-700"><Icon className="h-5 w-5" /></span>
//               <div><p className="text-sm font-semibold text-slate-900">{title}</p><p className="text-xs text-slate-500">{text}</p></div>
//             </li>
//           ))}
//         </ul>

//         {offers.data && offers.data.items.length > 0 && (
//           <section aria-labelledby="offers-h">
//             <h2 id="offers-h" className="mb-3 text-lg font-semibold text-slate-900">Current offers</h2>
//             <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
//               {offers.data.items.slice(0, 3).map((o) => (
//                 <li key={o._id} className="rounded-xl border border-dashed border-brand-400 bg-brand-50 p-4">
//                   <p className="font-mono text-sm font-bold text-brand-800">{o.couponCode}</p>
//                   <p className="text-sm font-medium text-slate-900">{o.name}</p>
//                   <p className="text-xs text-slate-600">{o.discountType === 'PERCENTAGE' ? `${o.discountValue}% off` : `${formatMoney(o.discountValue)} off`}{o.minimumOrderAmount > 0 ? ` on orders above ${formatMoney(o.minimumOrderAmount)}` : ''}</p>
//                 </li>
//               ))}
//             </ul>
//           </section>
//         )}

//         <section aria-labelledby="cats-h">
//           <div className="mb-3 flex items-end justify-between"><h2 id="cats-h" className="text-lg font-semibold text-slate-900">Shop by category</h2><Link to="/shop" className="text-sm font-medium text-brand-700 hover:underline">All products</Link></div>
//           {cats.error ? <ErrorState message={cats.error} onRetry={cats.reload} /> : cats.loading && !cats.data ? <SkeletonCards count={6} className="h-32" /> : (
//             <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
//               {cats.data.items.map((c) => (
//                 <li key={c._id}>
//                   <Link to={`/category/${c.categoryCode}`} className="card block overflow-hidden text-center transition hover:border-brand-400">
//                     <ProductImage src={c.image} alt="" className="h-24 w-full" />
//                     <p className="p-2 text-sm font-medium text-slate-800">{c.categoryName}</p>
//                   </Link>
//                 </li>
//               ))}
//             </ul>
//           )}
//         </section>

//         <section aria-labelledby="trend-h">
//           <h2 id="trend-h" className="mb-3 text-lg font-semibold text-slate-900">Trending products</h2>
//           {trending.error ? <ErrorState message={trending.error} onRetry={trending.reload} /> : trending.loading && !trending.data ? <SkeletonCards count={4} className="h-64" /> : trending.data.items.length === 0 ? <p className="text-sm text-slate-500">No products yet. Check back soon.</p> : (
//             <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
//               {trending.data.items.map((p) => <li key={p._id}><ProductCard product={p} /></li>)}
//             </ul>
//           )}
//         </section>
//       </div>
//     </>
//   );
// }








//----------------------------------------------------------------



import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowRight,
  BadgePercent,
  Check,
  Copy,
  Gift,
  Headphones,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Flame,
} from 'lucide-react';

import ProductCard from '../../components/common/ProductCard';
import ProductImage from '../../components/common/ProductImage';
import ErrorState from '../../components/common/ErrorState';
import { SkeletonCards } from '../../components/ui/Skeleton';

import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';

import { productService } from '../../services/productService';
import { selectStore } from '../../features/products/settingsSlice';
import { formatMoney } from '../../utils/format';

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

/** Fades + slides children in when they scroll into view. */
function Reveal({ as: Tag = 'div', delay = 0, className = '', children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition duration-700 ease-out motion-reduce:transition-none ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

function CouponButton({ code, dark }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard not available */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy coupon code ${code}`}
      className={`inline-flex items-center gap-2 rounded-lg border border-dashed px-3 py-1.5 font-mono text-sm font-bold tracking-widest transition ${
        dark
          ? 'border-slate-900/40 bg-slate-900/5 text-slate-900 hover:bg-slate-900/10'
          : 'border-white/60 bg-white/10 text-white hover:bg-white/20'
      }`}
    >
      {code}
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function SectionHead({ eyebrow, title, sub, linkText, linkTo = '/shop', icon: Icon }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
          {Icon && <Icon className="h-4 w-4" />}
          {eyebrow}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
        {sub && <p className="mt-1.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {linkText && (
        <Link
          to={linkTo}
          className="group hidden shrink-0 items-center gap-2 text-sm font-semibold text-emerald-700 transition hover:text-emerald-900 sm:flex"
        >
          {linkText}
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Home() {
  const store = useSelector(selectStore);
  useDocumentTitle('Home');

  const cats = useAsync(() => productService.categories({ limit: 12 }), []);
  const trending = useAsync(() => productService.trending(8), []);
  const offers = useAsync(() => productService.publicOffers(), []);

  const storeName = store?.storeName || 'VENDORA';
  const heroCats = (cats.data?.items || []).filter((c) => c.image).slice(0, 3);
  const topOffer = offers.data?.items?.[0];

  const services = [
    {
      icon: Truck,
      title: 'Doorstep Delivery',
      text: store?.freeDeliveryThreshold > 0 ? `Free delivery above ${formatMoney(store.freeDeliveryThreshold)}` : 'Delivered to your address',
    },
    { icon: BadgePercent, title: 'Offers & Coupons', text: 'Save more on every purchase' },
    { icon: ShieldCheck, title: 'Easy Returns', text: `${store?.returnWindowDays || 7}-day return window` },
    { icon: Headphones, title: 'Customer Support', text: 'We are here to help you' },
  ];

  const offerStyles = [
    { bg: 'from-[#0b6248] to-[#16885e]', text: 'text-white', dark: false },
    { bg: 'from-[#f4e6c9] to-[#e8c88f]', text: 'text-slate-900', dark: true },
    { bg: 'from-[#103b2e] to-[#07271e]', text: 'text-white', dark: false },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f7f5ef] text-slate-900">
      {/* Animations (scoped, no Tailwind config needed) */}
      <style>{`
        @keyframes hm-float { 0%, 100% { transform: translateY(0) rotate(var(--r, 0deg)); } 50% { transform: translateY(-14px) rotate(var(--r, 0deg)); } }
        @keyframes hm-fade-up { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }
        @keyframes hm-shimmer { to { background-position: 200% center; } }
        @keyframes hm-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes hm-spin-slow { to { transform: rotate(360deg); } }
        .hm-float { animation: hm-float 6s ease-in-out infinite; }
        .hm-float-2 { animation: hm-float 7.5s ease-in-out infinite .8s; }
        .hm-float-3 { animation: hm-float 6.8s ease-in-out infinite 1.6s; }
        .hm-up { opacity: 0; animation: hm-fade-up .8s ease-out forwards; }
        .hm-shimmer-text { background-size: 200% auto; animation: hm-shimmer 6s linear infinite; }
        .hm-marquee { animation: hm-marquee 28s linear infinite; }
        .hm-spin-slow { animation: hm-spin-slow 22s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .hm-float, .hm-float-2, .hm-float-3, .hm-up, .hm-shimmer-text, .hm-marquee, .hm-spin-slow { animation: none !important; opacity: 1 !important; }
        }
      `}</style>

      {/* ============ HERO ============ */}
      <section className="relative px-3 pt-3 sm:px-5">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#062f25] via-[#075b46] to-[#087e68]">
          <div className="hm-spin-slow pointer-events-none absolute -right-24 -top-32 h-[450px] w-[450px] rounded-full border border-dashed border-emerald-200/20" />
          <div className="pointer-events-none absolute -right-12 -top-20 h-[350px] w-[350px] rounded-full border border-emerald-200/20" />
          <div className="pointer-events-none absolute -bottom-44 right-[25%] h-[400px] w-[400px] rounded-full bg-emerald-300/10 blur-3xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)', backgroundSize: '26px 26px' }}
          />

          <div className="relative grid items-center gap-6 lg:min-h-[480px] lg:grid-cols-2">
            {/* LEFT */}
            <div className="z-10 px-6 pb-4 pt-12 sm:px-12 lg:px-16 lg:py-16">
              <div className="hm-up mb-6 inline-flex items-center gap-2 rounded-full border border-yellow-300/30 bg-yellow-300/10 px-4 py-2 text-sm font-semibold text-yellow-100 backdrop-blur-sm">
                <Sparkles className="h-4 w-4 text-yellow-300" />
                {topOffer ? `Use code ${topOffer.couponCode}` : 'Fresh styles just landed'}
              </div>

              <h1 className="hm-up max-w-2xl text-4xl font-extrabold leading-[1.1] tracking-tight text-white [animation-delay:120ms] sm:text-5xl lg:text-6xl">
                Upgrade Your
                <br />
                <span className="hm-shimmer-text bg-gradient-to-r from-[#a7f3b4] via-[#f5e7c8] to-[#a7f3b4] bg-clip-text text-transparent">
                  Style with {storeName}
                </span>
              </h1>

              <p className="hm-up mt-5 max-w-xl text-base leading-7 text-emerald-50 [animation-delay:240ms] sm:text-lg">
                Discover premium products, trending styles and unbeatable prices. Everything you love, all in one place.
              </p>

              <div className="hm-up mt-8 flex flex-wrap gap-3 [animation-delay:360ms]">
                <Link
                  to="/shop"
                  className="group inline-flex items-center gap-3 rounded-full bg-[#f5e7c8] px-7 py-3.5 font-semibold text-[#123d30] shadow-lg transition hover:-translate-y-1 hover:bg-white"
                >
                  Shop Now
                  <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
                </Link>
                <a
                  href="#trending"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
                >
                  See Trending
                </a>
              </div>

              <div className="hm-up mt-9 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-sm text-emerald-100 [animation-delay:480ms]">
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-green-300" />Premium Quality</span>
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-yellow-300" />Best Prices</span>
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-sky-300" />Secure Payments</span>
              </div>
            </div>

            {/* RIGHT: floating collage from real category images */}
            <div className="relative flex items-center justify-center px-6 pb-12 pt-2 lg:py-12">
              <div className="absolute h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl sm:h-96 sm:w-96" />

              {heroCats.length > 0 ? (
                <div className="relative flex w-full max-w-md items-end justify-center gap-3 sm:gap-4">
                  {heroCats.map((c, i) => {
                    const style = [
                      { cls: 'hm-float-2', rot: '-6deg', size: 'h-44 w-28 sm:h-56 sm:w-36', pad: 'mb-0' },
                      { cls: 'hm-float', rot: '3deg', size: 'h-56 w-32 sm:h-72 sm:w-44', pad: 'mb-6 sm:mb-8' },
                      { cls: 'hm-float-3', rot: '7deg', size: 'h-40 w-24 sm:h-52 sm:w-32', pad: 'mb-0' },
                    ][i];
                    return (
                      <Link
                        key={c._id}
                        to={`/category/${c.categoryCode}`}
                        style={{ '--r': style.rot }}
                        className={`${style.cls} ${style.pad} group relative block ${style.size} overflow-hidden rounded-3xl border-4 border-white/20 bg-emerald-950 shadow-2xl shadow-black/40`}
                      >
                        <ProductImage src={c.image} alt={c.categoryName} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        <span className="absolute bottom-2.5 left-2.5 right-2.5 truncate rounded-full bg-white/90 px-2.5 py-1 text-center text-[11px] font-semibold text-slate-900 sm:text-xs">
                          {c.categoryName}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="hm-float relative grid h-56 w-full max-w-sm place-items-center rounded-3xl border border-white/15 bg-white/5 text-center backdrop-blur">
                  <div>
                    <ShoppingBag className="mx-auto h-12 w-12 text-[#f5e7c8]" />
                    <p className="mt-3 text-sm font-semibold text-emerald-50">Fresh styles coming soon</p>
                  </div>
                </div>
              )}

              {topOffer && (
                <div className="hm-float absolute right-3 top-3 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-[#f5e7c8] bg-[#f5e7c8] text-center shadow-xl sm:right-10 sm:top-8 sm:h-32 sm:w-32">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 sm:text-xs">Save</span>
                  <span className="text-xl font-black leading-tight text-emerald-950 sm:text-3xl">
                    {topOffer.discountType === 'PERCENTAGE' ? `${topOffer.discountValue}%` : formatMoney(topOffer.discountValue)}
                  </span>
                  <span className="text-xs font-bold text-emerald-900 sm:text-sm">OFF</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ============ MARQUEE STRIP ============ */}
      <div className="mt-4 overflow-hidden border-y border-[#e8e5dc] bg-white py-3" aria-hidden="true">
        <div className="hm-marquee flex w-max gap-12 whitespace-nowrap text-sm font-semibold text-emerald-900">
          {[...services, ...services, ...services, ...services].map((s, i) => (
            <span key={i} className="flex items-center gap-2">
              <s.icon className="h-4 w-4 text-emerald-600" />
              {s.title}
              <span className="font-normal text-slate-500">· {s.text}</span>
            </span>
          ))}
        </div>
      </div>

      {/* ============ SERVICE FEATURES ============ */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 80} className="group flex items-center gap-4 rounded-2xl border border-[#e8e5dc] bg-white p-4 shadow-sm hover:-translate-y-1 hover:shadow-md">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e5f3eb] text-[#08765b] transition group-hover:bg-[#08765b] group-hover:text-white">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-slate-900">{title}</p>
                <p className="mt-0.5 text-sm text-slate-500">{text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* ============ TRENDING PRODUCTS (listing) ============ */}
      <section id="trending" className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-14 sm:px-6 lg:px-8">
        <SectionHead
          icon={Flame}
          eyebrow="Customer Favorites"
          title="Trending Products"
          sub="Popular picks everyone is loving right now"
          linkText="View All"
        />

        {trending.error ? (
          <ErrorState message={trending.error} onRetry={trending.reload} />
        ) : trending.loading && !trending.data ? (
          <SkeletonCards count={4} className="h-64" />
        ) : trending.data?.items?.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 font-semibold text-slate-700">No products yet</p>
            <p className="mt-1 text-sm text-slate-500">Check back soon for exciting products.</p>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {trending.data?.items?.map((p, i) => (
                <Reveal
                  as="li"
                  key={p._id}
                  delay={(i % 4) * 90}
                  className="group relative rounded-2xl transition hover:-translate-y-1.5 hover:shadow-xl hover:shadow-emerald-900/10"
                >
                  {i < 3 && (
                    <span className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-300 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-900 shadow sm:text-xs">
                      <Flame className="h-3 w-3" /> Top pick
                    </span>
                  )}
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </ul>

            <div className="mt-8 text-center">
              <Link
                to="/shop"
                className="group inline-flex items-center gap-2 rounded-full bg-[#08765b] px-8 py-3.5 font-semibold text-white shadow-lg shadow-emerald-900/20 transition hover:-translate-y-1 hover:bg-[#065f49]"
              >
                Explore all products
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* ============ CURRENT OFFERS ============ */}
      {offers.data && offers.data.items.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
          <SectionHead icon={Gift} eyebrow="Save more" title="Current Offers" sub="Exclusive deals specially picked for you" linkText="View All" />

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {offers.data.items.slice(0, 3).map((o, index) => {
              const s = offerStyles[index % offerStyles.length];
              return (
                <Reveal
                  key={o._id}
                  delay={index * 100}
                  className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${s.bg} p-6 shadow-sm hover:-translate-y-1 hover:shadow-lg`}
                >
                  <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10" />
                  <div className="absolute -bottom-16 -right-4 h-40 w-40 rounded-full bg-white/10" />
                  <div className={`relative z-10 ${s.text}`}>
                    <span className="inline-flex rounded-full bg-white/25 px-3 py-1 text-xs font-semibold backdrop-blur">Special Deal</span>
                    <h3 className="mt-4 text-3xl font-extrabold tracking-tight">
                      {o.discountType === 'PERCENTAGE' ? `${o.discountValue}% OFF` : `${formatMoney(o.discountValue)} OFF`}
                    </h3>
                    <p className="mt-1 text-sm opacity-90">{o.name}</p>
                    <p className="mt-1 min-h-[1rem] text-xs opacity-80">
                      {o.minimumOrderAmount > 0 ? `On orders above ${formatMoney(o.minimumOrderAmount)}` : 'No minimum order'}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <CouponButton code={o.couponCode} dark={s.dark} />
                      <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-[#f5e7c8]"
                      >
                        Shop Now <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* ============ SHOP BY CATEGORY ============ */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Explore Collection" title="Shop by Category" sub="Find everything you need in one place" linkText="All Categories" />

        {cats.error ? (
          <ErrorState message={cats.error} onRetry={cats.reload} />
        ) : cats.loading && !cats.data ? (
          <SkeletonCards count={6} className="h-48" />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {cats.data?.items?.map((c, i) => (
              <Reveal as="li" key={c._id} delay={(i % 6) * 70}>
                <Link
                  to={`/category/${c.categoryCode}`}
                  className="group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-[#e8e5dc] bg-[#f2f3ee] shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <ProductImage
                    src={c.image}
                    alt={c.categoryName}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#04251c]/85 via-[#04251c]/10 to-transparent" />
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-white">
                    <p className="text-sm font-semibold leading-tight">{c.categoryName}</p>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/25 backdrop-blur transition group-hover:bg-white group-hover:text-emerald-800">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </ul>
        )}
      </section>

      {/* ============ BRAND BANNER ============ */}
      <Reveal className="mx-3 mb-5 overflow-hidden rounded-3xl bg-gradient-to-r from-[#063c2e] to-[#08775b] sm:mx-5">
        <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-10 text-center sm:flex-row sm:px-12 sm:text-left">
          <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-emerald-300/10 blur-2xl" />
          <div className="relative">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Shop smarter. Live better.</h2>
            <p className="mt-2 text-sm text-emerald-50">Quality products, great prices and convenient shopping.</p>
          </div>
          <Link
            to="/shop"
            className="group relative inline-flex shrink-0 items-center gap-3 rounded-full bg-[#f5e7c8] px-7 py-3 font-semibold text-[#123d30] transition hover:-translate-y-1 hover:bg-white"
          >
            Start Shopping
            <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
