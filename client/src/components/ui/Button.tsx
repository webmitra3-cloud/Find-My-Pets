import React from 'react';
import clsx from 'clsx';

type Variant = 'primary' | 'ghost' | 'outline';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const Button = ({ variant = 'primary', className, ...props }: ButtonProps) => {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition',
        variant === 'primary' && 'bg-primary text-black shadow hover:brightness-95',
        variant === 'outline' &&
          'border border-black/10 text-black hover:border-black/40 dark:border-white/10 dark:text-white',
        variant === 'ghost' && 'text-black/70 hover:text-black dark:text-white/70',
        className
      )}
      {...props}
    />
  );
};

export default Button;
