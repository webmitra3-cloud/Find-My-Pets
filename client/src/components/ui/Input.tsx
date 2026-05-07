import React from 'react';
import clsx from 'clsx';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={clsx(
        'w-full rounded-xl border border-black/10 bg-white/80 px-4 py-2 text-sm outline-none transition focus:border-primary dark:border-white/10 dark:bg-white/5',
        className
      )}
      {...props}
    />
  )
);

Input.displayName = 'Input';

export default Input;
