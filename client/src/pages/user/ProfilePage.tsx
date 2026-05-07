import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';

const ProfilePage = () => {
  const { user, logout } = useAuth();

  const cards = [
    { label: 'Add Pets', to: '/my-pets', desc: 'Manage your own pet listings.' },
    { label: 'Store', to: '/store', desc: 'Browse approved shelter products.' },
    { label: 'Cart', to: '/store/cart', desc: 'Review items before checkout.' },
    { label: 'Orders', to: '/store/orders', desc: 'Track store orders and delivery.' },
    { label: 'Lost Pets', to: '/lost-pets', desc: 'See lost pet listings and updates.' },
    { label: 'Message', to: '/messages', desc: 'Open your conversations.' },
    { label: 'Track', to: '/tracking', desc: 'Follow adoption tracking in real time.' },
    { label: 'Setting', to: '/settings', desc: 'Update your profile and theme.' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Profile</h1>
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">{user?.email}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="rounded-3xl border border-black/5 bg-white/80 p-6 transition hover:-translate-y-1 dark:border-white/10 dark:bg-white/5"
          >
            <p className="text-lg font-semibold">{card.label}</p>
            <p className="mt-2 text-sm text-black/60 dark:text-white/60">{card.desc}</p>
          </Link>
        ))}
      </div>
      <Button variant="outline" onClick={logout}>
        Logout
      </Button>
    </div>
  );
};

export default ProfilePage;
