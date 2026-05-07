import { NavLink } from 'react-router-dom';
import ThemeToggle from '../ui/ThemeToggle';
import { useCartStore } from '../../stores/cartStore';

const UserLayout = ({ children }: { children: React.ReactNode }) => {
  const cartCount = useCartStore((state) => state.itemCount());
  const links = [
    { to: '/home', label: 'Home' },
    { to: '/adoption', label: 'Adoption' },
    { to: '/store', label: 'Store' },
    { to: '/store/orders', label: 'Orders' },
    { to: '/find-my', label: 'Find My' },
    { to: '/lost-pets', label: 'Lost Pets' },
    { to: '/messages', label: 'Messages' },
    { to: '/faq', label: 'FAQ' },
    { to: '/profile', label: 'Profile' }
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-white/70 backdrop-blur dark:border-white/10 dark:bg-black/30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <NavLink to="/home" className="text-xl font-semibold tracking-tight">
            <span className="font-display text-2xl text-primary">Paw</span>Portal
          </NavLink>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `transition ${isActive ? 'text-primary' : 'text-black/70 hover:text-black dark:text-white/70'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/store/cart"
              className={({ isActive }) =>
                `rounded-full border px-3 py-2 text-xs uppercase tracking-[0.25em] transition ${
                  isActive
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-black/10 text-black/70 hover:border-black/30 dark:border-white/10 dark:text-white/70'
                }`
              }
            >
              Cart {cartCount}
            </NavLink>
          </nav>
          <div className="flex items-center gap-3">
            <NavLink
              to="/store"
              className="rounded-full border border-black/10 px-3 py-2 text-xs uppercase tracking-[0.25em] text-black/70 dark:border-white/10 dark:text-white/70 md:hidden"
            >
              Store
            </NavLink>
            <NavLink
              to="/store/cart"
              className="rounded-full border border-black/10 px-3 py-2 text-xs uppercase tracking-[0.25em] text-black/70 dark:border-white/10 dark:text-white/70 md:hidden"
            >
              Cart {cartCount}
            </NavLink>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
    </div>
  );
};

export default UserLayout;
