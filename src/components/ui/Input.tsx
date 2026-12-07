import { forwardRef, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/helpers';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => (
    <div className="w-full">
      <input
        ref={ref}
        className={cn(
          'w-full px-3 py-2 text-sm bg-white border rounded-lg',
          'placeholder:text-sier-gray',
          'focus:outline-none focus:ring-2 focus:ring-sier-teal focus:border-transparent',
          'disabled:bg-sier-card disabled:cursor-not-allowed',
          error ? 'border-sier-red focus:ring-sier-red' : 'border-sier-border',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-sier-red">{error}</p>}
    </div>
  )
);

Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <div className="w-full">
      <textarea
        ref={ref}
        className={cn(
          'w-full px-3 py-2 text-sm bg-white border rounded-lg resize-y min-h-[80px]',
          'placeholder:text-sier-gray',
          'focus:outline-none focus:ring-2 focus:ring-sier-teal focus:border-transparent',
          'disabled:bg-sier-card disabled:cursor-not-allowed',
          error ? 'border-sier-red focus:ring-sier-red' : 'border-sier-border',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-sier-red">{error}</p>}
    </div>
  )
);

Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, ...props }, ref) => (
    <div className="w-full">
      <select
        ref={ref}
        className={cn(
          'w-full px-3 py-2 text-sm bg-white border rounded-lg appearance-none',
          'focus:outline-none focus:ring-2 focus:ring-sier-teal focus:border-transparent',
          'disabled:bg-sier-card disabled:cursor-not-allowed',
          error ? 'border-sier-red focus:ring-sier-red' : 'border-sier-border',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-sier-red">{error}</p>}
    </div>
  )
);

Select.displayName = 'Select';

export const Label = ({ className, children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn('block text-xs font-semibold text-sier-dark mb-1', className)} {...props}>
    {children}
  </label>
);