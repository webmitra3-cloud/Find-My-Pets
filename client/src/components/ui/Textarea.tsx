import React from 'react';
import clsx from 'clsx';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={clsx(
        'w-full rounded-xl border border-black/10 bg-white/80 px-4 py-2 text-sm outline-none transition focus:border-primary dark:border-white/10 dark:bg-white/5',
        className
      )}
      {...props}
    />
  )
);

Textarea.displayName = 'Textarea';

export default Textarea;
