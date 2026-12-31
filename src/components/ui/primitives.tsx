import { IS_MOCK_MODE } from '../../lib/api';
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Info, FlaskConical } from 'lucide-react';
import { cn } from '../../utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--brand) disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-brand text-white hover:bg-brand-hover shadow-xs dark:bg-warning dark:hover:bg-brand',
        secondary: 'bg-(--bg-secondary) text-(--fg) border border-(--border) hover:bg-(--border)/60',
        outline: 'border border-(--border-strong) bg-(--bg-surface) text-(--fg) hover:bg-(--bg-secondary)',
        ghost: 'text-(--fg) hover:bg-(--bg-secondary)',
        danger: 'bg-error text-white hover:bg-[#B91C1C]',
      },
      size: {
        xs: 'h-7 px-2 text-xs',
        sm: 'h-8 px-2.5 text-xs',
        md: 'h-9 px-3.5 text-sm',
        lg: 'h-10 px-5 text-sm',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium leading-4 border whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'bg-(--bg-secondary) text-(--fg-muted) border-(--border)',
        brand: 'bg-amber-500/10 text-brand border-amber-500/25 dark:text-amber-400',
        success: 'bg-emerald-500/10 text-[#15803D] border-emerald-500/25 dark:text-emerald-400',
        warning: 'bg-amber-500/10 text-brand border-amber-500/30 dark:text-amber-300',
        error: 'bg-red-500/10 text-[#B91C1C] border-red-500/25 dark:text-red-400',
        info: 'bg-blue-500/10 text-[#1D4ED8] border-blue-500/25 dark:text-blue-400',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export function SimulatedBadge({ label = 'Simulated Demo Data' }: { label?: string }) {
  if (!IS_MOCK_MODE) return null;
  return (
    <Badge variant="brand" title="Values are synthetic demonstration data, not real backend AI outputs.">
      <FlaskConical className="h-3 w-3" />
      {label}
    </Badge>
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-lg border border-(--border) bg-(--bg-surface) shadow-[0_1px_2px_rgba(33,33,31,0.03)]',
        className,
      )}
      {...props}
    />
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-md border border-(--border) bg-(--bg-surface) px-3 py-1 text-sm text-(--fg) placeholder:text-(--fg-muted) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--brand) disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-21 w-full rounded-md border border-(--border) bg-(--bg-surface) px-3 py-2 text-sm text-(--fg) placeholder:text-(--fg-muted) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--brand) disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 rounded-md border border-(--border) bg-(--bg-surface) px-2.5 py-1 text-sm text-(--fg) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--brand) disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50',
        checked
          ? 'border-brand bg-brand dark:border-warning dark:bg-warning'
          : 'border-(--border-strong) bg-(--bg-secondary)',
      )}
    >
      <span
        className={cn(
          'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0.5',
        )}
      />
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-(--bg-secondary)', className)}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-(--border-strong) bg-(--bg-surface) px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-(--bg-secondary) text-(--fg-muted)">
        {icon}
      </div>
      <p className="text-sm font-medium text-(--fg)">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-(--fg-muted)">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  badge,
  actions,
}: {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-(--border) pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-xl font-semibold text-(--fg)">{title}</h1>
          {badge}
        </div>
        {description && (
          <p className="mt-1 text-xs text-(--fg-muted) sm:text-sm">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  hint,
  icon,
}: {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  hint?: string;
  icon?: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-(--fg-muted)">{label}</p>
        {icon && <span className="text-(--fg-muted)">{icon}</span>}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono text-xl font-semibold tabular-nums text-(--fg)">
          {value}
        </span>
        {delta && (
          <span
            className={cn(
              'text-[11px] font-medium tabular-nums',
              deltaTone === 'positive' && 'text-success',
              deltaTone === 'negative' && 'text-error',
              deltaTone === 'neutral' && 'text-(--fg-muted)',
            )}
          >
            {delta}
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-[11px] text-(--fg-muted)">{hint}</p>}
    </Card>
  );
}

export function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center align-middle">
      <Info className="h-3.5 w-3.5 text-(--fg-muted) hover:text-(--fg)" aria-label={text} />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden w-56 -translate-x-1/2 rounded-md border border-(--border) bg-charcoal px-2.5 py-1.5 text-[11px] font-normal leading-snug text-warm-white shadow-md group-hover:block">
        {text}
      </span>
    </span>
  );
}
