import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import ThemeToggle from '../ui/ThemeToggle';

const DashboardLayout = ({ role }: { role: 'VENDOR' | 'ADMIN' }) => {
  const { user, logout } = useAuth();
  const base = role === 'ADMIN' ? '/admin' : '/vendor';

  const links =
    role === 'ADMIN'
      ? [
          { to: `${base}`, label: 'Dashboard' },
          { to: `${base}/vendors`, label: 'Vendor Approvals' },
          { to: `${base}/users`, label: 'Users' },
          { to: `${base}/products`, label: 'Products' },
          { to: `${base}/listings/lost`, label: 'Lost Listings' },
          { to: `${base}/listings/adopt`, label: 'Adopt Listings' },
          { to: `${base}/chat`, label: 'Chat' },
          { to: `${base}/settings`, label: 'Settings' }
        ]
      : [
          { to: `${base}`, label: 'Dashboard' },
          { to: `${base}/listings`, label: 'Adopt Listings' },
          { to: `${base}/store`, label: 'Store' },
          { to: `${base}/messages`, label: 'Messages' },
          { to: `${base}/location`, label: 'Live Location' },
          { to: `${base}/reports`, label: 'Reports' },
          { to: `${base}/profile`, label: 'Profile' }
        ];

  return (
    <div className="min-h-screen md:flex">
      <aside className="w-full border-b border-black/5 bg-white/80 px-6 py-6 md:w-64 md:border-b-0 md:border-r md:border-black/10 dark:border-white/10 dark:bg-black/40">
        <div className="flex items-center justify-between md:block">
          <div className="text-lg font-semibold">
            <span className="font-display text-2xl text-primary">{role === 'ADMIN' ? 'Admin' : 'Vendor'}</span>{' '}
            Panel
          </div>
          <div className="md:hidden">
            <ThemeToggle />
          </div>
        </div>
        {role === 'VENDOR' && user && !user.isApprovedVendor && (
          <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
            Pending admin approval. You can draft listings but they won&apos;t go live yet.
          </div>
        )}
        <nav className="mt-6 grid gap-2 text-sm font-medium">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `rounded-xl px-4 py-2 transition ${
                  isActive ? 'bg-primary text-black' : 'text-black/70 hover:bg-black/5 dark:text-white/70'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 hidden md:block">
          <ThemeToggle />
        </div>
        <button
          onClick={logout}
          className="mt-6 w-full rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold hover:border-black/40 dark:border-white/10"
        >
          Logout
        </button>
      </aside>
      <div className="flex-1 px-4 py-10 md:px-10">
        <Outlet />
      </div>
    </div>
  );
};

export default DashboardLayout;
