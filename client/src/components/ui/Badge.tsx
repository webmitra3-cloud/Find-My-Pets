import clsx from 'clsx';

const Badge = ({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'success' | 'warning' }) => {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
        tone === 'neutral' && 'bg-black/5 text-black dark:bg-white/10 dark:text-white',
        tone === 'success' && 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
        tone === 'warning' && 'bg-amber-400/20 text-amber-700 dark:text-amber-300'
      )}
    >
      {children}
    </span>
  );
};

export default Badge;
