import React from 'react';
import clsx from 'clsx';

const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={clsx(
        'w-full rounded-xl border border-black/10 bg-white/80 px-4 py-2 text-sm outline-none transition focus:border-primary dark:border-white/10 dark:bg-white/5',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);

Select.displayName = 'Select';

export default Select;
