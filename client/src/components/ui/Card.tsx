import clsx from 'clsx';

const Card = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={clsx('rounded-3xl border border-black/5 bg-white/80 p-6 shadow-lg dark:border-white/10 dark:bg-white/5', className)}>
    {children}
  </div>
);

export default Card;
