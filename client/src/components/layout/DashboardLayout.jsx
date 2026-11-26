// import { useEffect, useState } from 'react';
// import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
// import { useDispatch, useSelector } from 'react-redux';
// import {
//   BarChart3, Bell, Boxes, CreditCard, FileText, Layers, LayoutDashboard, LogOut, Menu, Percent, Receipt, RotateCcw, Settings, ShoppingBag,
//   Store, Tag, UserCog, Users, Warehouse, X, ScanBarcode, User, ExternalLink,
// } from 'lucide-react';
// import { logout, selectUser } from '../../features/auth/authSlice';
// import { selectStore } from '../../features/products/settingsSlice';
// import { Avatar } from '../common/ProductImage';
// import { adminService } from '../../services/adminService';
// import { formatDateTime } from '../../utils/format';
// import { StatusBadgeInline } from './parts';

// const ADMIN_NAV = [
//   { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
//   { group: 'Masters' },
//   { to: '/admin/categories', label: 'Categories', icon: Layers },
//   { to: '/admin/products', label: 'Products', icon: Tag },
//   { to: '/admin/counters', label: 'Counters', icon: Store },
//   { to: '/admin/customers', label: 'Customers', icon: Users },
//   { to: '/admin/offers', label: 'Offers & Coupons', icon: Percent },
//   { to: '/admin/staff', label: 'Staff', icon: UserCog },
//   { group: 'Operations' },
//   { to: '/admin/inventory', label: 'Inventory', icon: Warehouse },
//   { to: '/admin/sales', label: 'Sales', icon: Receipt },
//   { to: '/admin/orders', label: 'Online Orders', icon: ShoppingBag },
//   { to: '/admin/payments', label: 'Payments', icon: CreditCard },
//   { to: '/admin/returns', label: 'Returns', icon: RotateCcw },
//   { group: 'Insights' },
//   { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
//   { to: '/admin/settings', label: 'Settings', icon: Settings },
// ];

// const SELLER_NAV = [
//   { to: '/seller', label: 'Dashboard', icon: LayoutDashboard, end: true },
//   { to: '/seller/pos', label: 'POS Billing', icon: ScanBarcode },
//   { to: '/seller/sales', label: 'My Sales', icon: FileText },
//   { to: '/seller/products', label: 'Products & Stock', icon: Boxes },
//   { to: '/seller/profile', label: 'My Profile', icon: User },
// ];

// export default function DashboardLayout({ role }) {
//   const [open, setOpen] = useState(false);
//   const location = useLocation();
//   const store = useSelector(selectStore);
//   const nav = role === 'ADMIN' ? ADMIN_NAV : SELLER_NAV;

//   useEffect(() => setOpen(false), [location.pathname]);

//   const sidebar = (
//     <div className="flex h-full flex-col bg-slate-900 text-slate-300">
//       <div className="flex h-16 items-center gap-2 px-5">
//         <div className="rounded-lg bg-brand-600 p-1.5 text-white"><ShoppingBag className="h-5 w-5" /></div>
//         <span className="truncate text-sm font-semibold text-white">{store.storeName}</span>
//       </div>
//       <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
//         {nav.map((n, i) =>
//           n.group ? (
//             <p key={n.group} className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 ${i === 0 ? '' : 'pt-4'}`}>{n.group}</p>
//           ) : (
//             <NavLink
//               key={n.to}
//               to={n.to}
//               end={n.end}
//               className={({ isActive }) =>
//                 `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-700 text-white' : 'hover:bg-slate-800 hover:text-white'}`
//               }
//             >
//               <n.icon className="h-4 w-4" aria-hidden="true" />
//               {n.label}
//             </NavLink>
//           )
//         )}
//       </nav>
//       <div className="border-t border-slate-800 p-3">
//         <Link to="/" target="_blank" className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-white">
//           <ExternalLink className="h-3.5 w-3.5" /> View online store
//         </Link>
//       </div>
//     </div>
//   );

//   return (
//     <div className="min-h-screen bg-slate-50">
//       <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
//       {open && (
//         <div className="fixed inset-0 z-40 lg:hidden">
//           <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} aria-hidden="true" />
//           <aside className="relative h-full w-64">
//             {sidebar}
//             <button type="button" onClick={() => setOpen(false)} className="absolute right-2 top-4 rounded-lg p-1.5 text-slate-300 hover:bg-slate-800" aria-label="Close menu">
//               <X className="h-5 w-5" />
//             </button>
//           </aside>
//         </div>
//       )}
//       <div className="lg:pl-64">
//         <Topbar role={role} onMenu={() => setOpen(true)} />
//         <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
//           <Outlet />
//         </main>
//       </div>
//     </div>
//   );
// }

// function Topbar({ role, onMenu }) {
//   const user = useSelector(selectUser);
//   const dispatch = useDispatch();
//   const navigate = useNavigate();
//   const [menu, setMenu] = useState(false);

//   const signOut = async () => {
//     await dispatch(logout());
//     navigate('/login', { replace: true });
//   };

//   return (
//     <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
//       <button type="button" onClick={onMenu} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
//         <Menu className="h-5 w-5" />
//       </button>
//       <div className="hidden lg:block" />
//       <div className="flex items-center gap-2">
//         {role === 'ADMIN' && <NotificationBell />}
//         <div className="relative">
//           <button type="button" onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100" aria-haspopup="menu" aria-expanded={menu}>
//             <Avatar name={user?.name} src={user?.profileImage} />
//             <span className="hidden text-left sm:block">
//               <span className="block text-sm font-medium leading-tight text-slate-900">{user?.name}</span>
//               <span className="block text-xs leading-tight text-slate-500">{user?.role === 'ADMIN' ? 'Administrator' : 'Seller'}</span>
//             </span>
//           </button>
//           {menu && (
//             <>
//               <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} aria-hidden="true" />
//               <div className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-lg" role="menu">
//                 <Link to={role === 'ADMIN' ? '/admin/profile' : '/seller/profile'} onClick={() => setMenu(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem">
//                   <User className="h-4 w-4" /> My profile
//                 </Link>
//                 <button type="button" onClick={signOut} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50" role="menuitem">
//                   <LogOut className="h-4 w-4" /> Sign out
//                 </button>
//               </div>
//             </>
//           )}
//         </div>
//       </div>
//     </header>
//   );
// }

// function NotificationBell() {
//   const [open, setOpen] = useState(false);
//   const [data, setData] = useState({ items: [], unread: 0 });

//   const load = () =>
//     adminService
//       .notifications({ limit: 8 })
//       .then(setData)
//       .catch(() => {});

//   useEffect(() => {
//     load();
//     const t = setInterval(load, 60000);
//     return () => clearInterval(t);
//   }, []);

//   const toggle = () => {
//     setOpen((o) => !o);
//     if (!open) load();
//   };
//   const markRead = () => adminService.markNotificationsRead().then(load).catch(() => {});

//   return (
//     <div className="relative">
//       <button type="button" onClick={toggle} className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label={`Notifications (${data.unread} unread)`}>
//         <Bell className="h-5 w-5" />
//         {data.unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">{data.unread > 9 ? '9+' : data.unread}</span>}
//       </button>
//       {open && (
//         <>
//           <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
//           <div className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-lg">
//             <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
//               <p className="text-sm font-semibold text-slate-900">Notifications</p>
//               {data.unread > 0 && <button type="button" onClick={markRead} className="text-xs font-medium text-brand-700 hover:underline">Mark all read</button>}
//             </div>
//             <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
//               {data.items.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">You are all caught up.</li>}
//               {data.items.map((n) => (
//                 <li key={n._id} className={`px-4 py-3 ${n.read ? '' : 'bg-brand-50/50'}`}>
//                   <p className="text-sm font-medium text-slate-800"><StatusBadgeInline kind={n.kind} /> {n.title}</p>
//                   {n.message && <p className="text-xs text-slate-500">{n.message}</p>}
//                   <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</p>
//                 </li>
//               ))}
//             </ul>
//           </div>
//         </>
//       )}
//     </div>
//   );
// }





//-------------------------------------------------------------------------------------------



import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  Receipt,
  RotateCcw,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  UserCog,
  Users,
  Warehouse,
  X,
  ScanBarcode,
  User,
  ExternalLink,
} from "lucide-react";
import { logout, selectUser } from "../../features/auth/authSlice";
import { selectStore } from "../../features/products/settingsSlice";
import { Avatar } from "../common/ProductImage";
import { adminService } from "../../services/adminService";
import { formatDateTime } from "../../utils/format";
import { StatusBadgeInline } from "./parts";

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { group: "Masters" },
  { to: "/admin/categories", label: "Categories", icon: Layers },
  { to: "/admin/products", label: "Products", icon: Tag },
  { to: "/admin/counters", label: "Counters", icon: Store },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/offers", label: "Offers & Coupons", icon: Percent },
  { to: "/admin/staff", label: "Staff", icon: UserCog },
  { group: "Operations" },
  { to: "/admin/inventory", label: "Inventory", icon: Warehouse },
  { to: "/admin/sales", label: "Sales", icon: Receipt },
  { to: "/admin/orders", label: "Online Orders", icon: ShoppingBag },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/returns", label: "Returns", icon: RotateCcw },
  { group: "Insights" },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

const SELLER_NAV = [
  { to: "/seller", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/seller/pos", label: "POS Billing", icon: ScanBarcode },
  { to: "/seller/sales", label: "My Sales", icon: FileText },
  { to: "/seller/products", label: "Products & Stock", icon: Boxes },
  { to: "/seller/profile", label: "My Profile", icon: User },
];

export default function DashboardLayout({ role }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const store = useSelector(selectStore);
  const nav = role === "ADMIN" ? ADMIN_NAV : SELLER_NAV;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const sidebar = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 items-center gap-2 px-5">
        <div className="rounded-lg bg-brand-600 p-1.5 text-white">
          <ShoppingBag className="h-5 w-5" />
        </div>
        <span className="truncate text-sm font-semibold text-white">{store.storeName}</span>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {nav.map((n, i) =>
          n.group ? (
            <p
              key={n.group}
              className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 ${i === 0 ? "" : "pt-4"}`}
            >
              {n.group}
            </p>
          ) : (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? "bg-brand-700 text-white" : "hover:bg-slate-800 hover:text-white"}`
              }
            >
              <n.icon className="h-4 w-4" aria-hidden="true" />
              {n.label}
            </NavLink>
          ),
        )}
      </nav>
      <div className="border-t border-slate-800 p-3">
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <ExternalLink className="h-3.5 w-3.5" /> View online store
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative h-full w-64">
            {sidebar}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-2 top-4 rounded-lg p-1.5 text-slate-300 hover:bg-slate-800"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <Topbar role={role} onMenu={() => setOpen(true)} />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Topbar({ role, onMenu }) {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);

  const signOut = async () => {
    await dispatch(logout());
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onMenu}
        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="hidden lg:block" />
      <div className="flex items-center gap-2">
        {role === "ADMIN" && <NotificationBell />}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100"
            aria-haspopup="menu"
            aria-expanded={menu}
          >
            <Avatar name={user?.name} src={user?.profileImage} />
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-tight text-slate-900">
                {user?.name}
              </span>
              <span className="block text-xs leading-tight text-slate-500">
                {user?.role === "ADMIN" ? "Administrator" : "Seller"}
              </span>
            </span>
          </button>
          {menu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenu(false)}
                aria-hidden="true"
              />
              <div
                className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
                role="menu"
              >
                <Link
                  to={role === "ADMIN" ? "/admin/profile" : "/seller/profile"}
                  onClick={() => setMenu(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  role="menuitem"
                >
                  <User className="h-4 w-4" /> My profile
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  role="menuitem"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ items: [], unread: 0 });

  const load = () =>
    adminService
      .notifications({ limit: 8 })
      .then(setData)
      .catch(() => {});

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  const toggle = () => {
    setOpen((o) => !o);
    if (!open) load();
  };
  const markRead = () =>
    adminService
      .markNotificationsRead()
      .then(load)
      .catch(() => {});

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        aria-label={`Notifications (${data.unread} unread)`}
      >
        <Bell className="h-5 w-5" />
        {data.unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
            {data.unread > 9 ? "9+" : data.unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              {data.unread > 0 && (
                <button
                  type="button"
                  onClick={markRead}
                  className="text-xs font-medium text-brand-700 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {data.items.length === 0 && (
                <li className="px-4 py-8 text-center text-sm text-slate-500">
                  You are all caught up.
                </li>
              )}
              {data.items.map((n) => (
                <li key={n._id} className={`px-4 py-3 ${n.read ? "" : "bg-brand-50/50"}`}>
                  <p className="text-sm font-medium text-slate-800">
                    <StatusBadgeInline kind={n.kind} /> {n.title}
                  </p>
                  {n.message && <p className="text-xs text-slate-500">{n.message}</p>}
                  <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
