// import { useEffect, useState } from 'react';
// import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
// import { useDispatch, useSelector } from 'react-redux';
// import { ChevronDown, LogOut, MapPin, Menu, Package, Search, ShoppingBag, ShoppingCart, User, X, LayoutDashboard } from 'lucide-react';
// import { logout, selectUser } from '../../features/auth/authSlice';
// import { selectCartCount } from '../../features/cart/cartSlice';
// import { selectStore } from '../../features/products/settingsSlice';
// import { productService } from '../../services/productService';
// import { homeForRole } from '../../utils/constants';

// export default function StoreLayout() {
//   const store = useSelector(selectStore);
//   const [categories, setCategories] = useState([]);
//   const location = useLocation();

//   useEffect(() => {
//     productService.categories({ limit: 50 }).then((d) => setCategories(d.items)).catch(() => {});
//   }, []);
//   useEffect(() => window.scrollTo(0, 0), [location.pathname]);

//   return (
//     <div className="flex min-h-screen flex-col bg-stone-50">
//       <Header store={store} categories={categories} />
//       <main className="flex-1">
//         <Outlet />
//       </main>
//       <Footer store={store} categories={categories} />
//     </div>
//   );
// }

// function Header({ store, categories }) {
//   const user = useSelector(selectUser);
//   const count = useSelector(selectCartCount);
//   const dispatch = useDispatch();
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [term, setTerm] = useState('');
//   const [mobileOpen, setMobileOpen] = useState(false);
//   const [account, setAccount] = useState(false);

//   useEffect(() => {
//     setMobileOpen(false);
//     setAccount(false);
//   }, [location.pathname]);

//   const submit = (e) => {
//     e.preventDefault();
//     navigate(`/shop${term.trim() ? `?q=${encodeURIComponent(term.trim())}` : ''}`);
//     setMobileOpen(false);
//   };
//   const signOut = async () => {
//     await dispatch(logout());
//     navigate('/', { replace: true });
//   };

//   const linkCls = ({ isActive }) => `text-sm font-medium transition ${isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;

//   return (
//     <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
//       <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
//         <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu">
//           {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
//         </button>
//         <Link to="/" className="flex items-center gap-2" aria-label={`${store.storeName} home`}>
//           <span className="rounded-lg bg-brand-700 p-1.5 text-white"><ShoppingBag className="h-5 w-5" /></span>
//           <span className="font-display text-xl text-slate-900">{store.storeName}</span>
//         </Link>

//         <nav className="ml-6 hidden items-center gap-6 lg:flex" aria-label="Store navigation">
//           <NavLink to="/" end className={linkCls}>Home</NavLink>
//           <NavLink to="/shop" className={linkCls}>Shop</NavLink>
//           {categories.slice(0, 4).map((c) => (
//             <NavLink key={c._id} to={`/category/${c.categoryCode}`} className={linkCls}>{c.categoryName}</NavLink>
//           ))}
//         </nav>

//         <form onSubmit={submit} className="relative ml-auto hidden max-w-xs flex-1 md:block" role="search">
//           <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
//           <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search products..." aria-label="Search products" className="input rounded-full pl-9" />
//         </form>

//         <div className="ml-auto flex items-center gap-1 md:ml-0">
//           <Link to="/cart" className="relative rounded-lg p-2 text-slate-700 hover:bg-slate-100" aria-label={`Cart, ${count} items`}>
//             <ShoppingCart className="h-5 w-5" />
//             {count > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-semibold text-white">{count}</span>}
//           </Link>
//           {user ? (
//             <div className="relative">
//               <button type="button" onClick={() => setAccount((a) => !a)} className="flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-slate-700 hover:bg-slate-100" aria-haspopup="menu" aria-expanded={account}>
//                 <User className="h-5 w-5" />
//                 <span className="hidden max-w-24 truncate sm:inline">{user.name.split(' ')[0]}</span>
//                 <ChevronDown className="h-3.5 w-3.5" />
//               </button>
//               {account && (
//                 <>
//                   <div className="fixed inset-0 z-10" onClick={() => setAccount(false)} aria-hidden="true" />
//                   <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1 shadow-lg" role="menu">
//                     {user.role !== 'CUSTOMER' ? (
//                       <Link to={homeForRole(user.role)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><LayoutDashboard className="h-4 w-4" /> Go to dashboard</Link>
//                     ) : (
//                       <>
//                         <Link to="/account/orders" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><Package className="h-4 w-4" /> My orders</Link>
//                         <Link to="/account/profile" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><User className="h-4 w-4" /> My profile</Link>
//                         <Link to="/account/addresses" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><MapPin className="h-4 w-4" /> Addresses</Link>
//                       </>
//                     )}
//                     <button type="button" onClick={signOut} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50" role="menuitem"><LogOut className="h-4 w-4" /> Sign out</button>
//                   </div>
//                 </>
//               )}
//             </div>
//           ) : (
//             <div className="flex items-center gap-2">
//               <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
//               <Link to="/signup" className="btn btn-primary btn-sm hidden sm:inline-flex">Sign up</Link>
//             </div>
//           )}
//         </div>
//       </div>

//       {mobileOpen && (
//         <div className="border-t border-stone-200 bg-white px-4 py-4 lg:hidden">
//           <form onSubmit={submit} className="relative mb-4" role="search">
//             <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
//             <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search products..." aria-label="Search products" className="input rounded-full pl-9" />
//           </form>
//           <nav className="grid gap-1" aria-label="Mobile navigation">
//             <NavLink to="/" end className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Home</NavLink>
//             <NavLink to="/shop" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Shop all</NavLink>
//             {categories.map((c) => (
//               <NavLink key={c._id} to={`/category/${c.categoryCode}`} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">{c.categoryName}</NavLink>
//             ))}
//           </nav>
//         </div>
//       )}
//     </header>
//   );
// }

// function Footer({ store, categories }) {
//   return (
//     <footer className="mt-16 border-t border-stone-200 bg-white">
//       <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
//         <div>
//           <p className="font-display text-xl text-slate-900">{store.storeName}</p>
//           <p className="mt-2 text-sm text-slate-500">Quality clothing and footwear, in store and online.</p>
//         </div>
//         <div>
//           <h4 className="text-sm font-semibold text-slate-900">Shop</h4>
//           <ul className="mt-3 space-y-2 text-sm text-slate-500">
//             <li><Link to="/shop" className="hover:text-slate-900">All products</Link></li>
//             {categories.slice(0, 5).map((c) => <li key={c._id}><Link to={`/category/${c.categoryCode}`} className="hover:text-slate-900">{c.categoryName}</Link></li>)}
//           </ul>
//         </div>
//         <div>
//           <h4 className="text-sm font-semibold text-slate-900">Account</h4>
//           <ul className="mt-3 space-y-2 text-sm text-slate-500">
//             <li><Link to="/account/orders" className="hover:text-slate-900">My orders</Link></li>
//             <li><Link to="/account/profile" className="hover:text-slate-900">Profile</Link></li>
//             <li><Link to="/cart" className="hover:text-slate-900">Cart</Link></li>
//           </ul>
//         </div>
//         <div>
//           <h4 className="text-sm font-semibold text-slate-900">Contact</h4>
//           <ul className="mt-3 space-y-2 text-sm text-slate-500">
//             {store.address && <li>{store.address}</li>}
//             {store.phone && <li>{store.phone}</li>}
//             {store.email && <li>{store.email}</li>}
//           </ul>
//         </div>
//       </div>
//       {store.returnPolicy && <p className="border-t border-stone-100 px-4 py-3 text-center text-xs text-slate-500">{store.returnPolicy}</p>}
//       <p className="border-t border-stone-100 px-4 py-4 text-center text-xs text-slate-400">&copy; {new Date().getFullYear()} {store.storeName}. All rights reserved.</p>
//     </footer>
//   );
// }






//-------------------------------------------------------------------

import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronDown, LogOut, MapPin, Menu, Package, Search, ShoppingBag, ShoppingCart, User, X, LayoutDashboard } from 'lucide-react';
import { logout, selectUser } from '../../features/auth/authSlice';
import { selectCartCount } from '../../features/cart/cartSlice';
import { selectStore } from '../../features/products/settingsSlice';
import { productService } from '../../services/productService';
import { homeForRole } from '../../utils/constants';

export default function StoreLayout() {
  const store = useSelector(selectStore);
  const [categories, setCategories] = useState([]);
  const location = useLocation();

  useEffect(() => {
    productService.categories({ limit: 50 }).then((d) => setCategories(d.items)).catch(() => {});
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-stone-50">
      <Header store={store} categories={categories} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer store={store} categories={categories} />
    </div>
  );
}

function Header({ store, categories }) {
  const user = useSelector(selectUser);
  const count = useSelector(selectCartCount);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [term, setTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [account, setAccount] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    setAccount(false);
  }, [location.pathname]);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/shop${term.trim() ? `?q=${encodeURIComponent(term.trim())}` : ''}`);
    setMobileOpen(false);
  };
  const signOut = async () => {
    await dispatch(logout());
    navigate('/', { replace: true });
  };

  const linkCls = ({ isActive }) => `text-sm font-medium transition ${isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Link to="/" className="flex items-center gap-2" aria-label={`${store.storeName} home`}>
          <span className="rounded-lg bg-brand-700 p-1.5 text-white"><ShoppingBag className="h-5 w-5" /></span>
          <span className="font-display text-xl text-slate-900">{store.storeName}</span>
        </Link>

        <nav className="ml-6 hidden items-center gap-6 lg:flex" aria-label="Store navigation">
          <NavLink to="/" end className={linkCls}>Home</NavLink>
          <NavLink to="/shop" className={linkCls}>Shop</NavLink>
          {categories.slice(0, 4).map((c) => (
            <NavLink key={c._id} to={`/category/${c.categoryCode}`} className={linkCls}>{c.categoryName}</NavLink>
          ))}
        </nav>

        <form onSubmit={submit} className="relative ml-auto hidden max-w-xs flex-1 md:block" role="search">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search products..." aria-label="Search products" className="input rounded-full pl-9" />
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link to="/cart" className="relative rounded-lg p-2 text-slate-700 hover:bg-slate-100" aria-label={`Cart, ${count} items`}>
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-semibold text-white">{count}</span>}
          </Link>
          {user ? (
            <div className="relative">
              <button type="button" onClick={() => setAccount((a) => !a)} className="flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-slate-700 hover:bg-slate-100" aria-haspopup="menu" aria-expanded={account}>
                <User className="h-5 w-5" />
                <span className="hidden max-w-24 truncate sm:inline">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {account && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setAccount(false)} aria-hidden="true" />
                  <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1 shadow-lg" role="menu">
                    {user.role !== 'CUSTOMER' ? (
                      <Link to={homeForRole(user.role)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><LayoutDashboard className="h-4 w-4" /> Go to dashboard</Link>
                    ) : (
                      <>
                        <Link to="/account/orders" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><Package className="h-4 w-4" /> My orders</Link>
                        <Link to="/account/profile" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><User className="h-4 w-4" /> My profile</Link>
                        <Link to="/account/addresses" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem"><MapPin className="h-4 w-4" /> Addresses</Link>
                      </>
                    )}
                    <button type="button" onClick={signOut} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50" role="menuitem"><LogOut className="h-4 w-4" /> Sign out</button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/signup" className="btn btn-primary btn-sm hidden sm:inline-flex">Sign up</Link>
            </div>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-4 lg:hidden">
          <form onSubmit={submit} className="relative mb-4" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search products..." aria-label="Search products" className="input rounded-full pl-9" />
          </form>
          <nav className="grid gap-1" aria-label="Mobile navigation">
            <NavLink to="/" end className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Home</NavLink>
            <NavLink to="/shop" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Shop all</NavLink>
            {categories.map((c) => (
              <NavLink key={c._id} to={`/category/${c.categoryCode}`} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">{c.categoryName}</NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer({ store, categories }) {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="font-display text-xl text-slate-900">{store.storeName}</p>
          <p className="mt-2 text-sm text-slate-500">Quality clothing and footwear, in store and online.</p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-900">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li><Link to="/shop" className="hover:text-slate-900">All products</Link></li>
            {categories.slice(0, 5).map((c) => <li key={c._id}><Link to={`/category/${c.categoryCode}`} className="hover:text-slate-900">{c.categoryName}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-900">Account</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            <li><Link to="/account/orders" className="hover:text-slate-900">My orders</Link></li>
            <li><Link to="/account/profile" className="hover:text-slate-900">Profile</Link></li>
            <li><Link to="/cart" className="hover:text-slate-900">Cart</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-900">Contact</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500">
            {store.address && <li>{store.address}</li>}
            {store.phone && <li>{store.phone}</li>}
            {store.email && <li>{store.email}</li>}
          </ul>
        </div>
      </div>
      {store.returnPolicy && <p className="border-t border-stone-100 px-4 py-3 text-center text-xs text-slate-500">{store.returnPolicy}</p>}
      <p className="border-t border-stone-100 px-4 py-4 text-center text-xs text-slate-400">&copy; {new Date().getFullYear()} {store.storeName}. All rights reserved.</p>
    </footer>
  );
}
