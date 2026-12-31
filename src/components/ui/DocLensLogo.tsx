import logoPng from '../../assets/logo.png';
import { cn } from '../../utils/cn';

export function DocLensLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-(--border) bg-warm-white p-1',
          className,
        )}
        aria-label="DocLens"
      >
        <svg viewBox="0 0 32 32" className="h-full w-full" aria-hidden="true">
          <path d="M2 10V2h8M22 2h8v8M30 22v8h-8M10 30H2v-8" fill="none" stroke="#B45309" strokeWidth="2.8" strokeLinecap="square" />
          <circle cx="16" cy="16" r="7.5" fill="none" stroke="#21211F" strokeWidth="2.4" />
          <line x1="12.5" y1="13.5" x2="19.5" y2="13.5" stroke="#21211F" strokeWidth="1.8" />
          <line x1="12.5" y1="16.5" x2="18" y2="16.5" stroke="#21211F" strokeWidth="1.8" />
          <line x1="12.5" y1="19.5" x2="16" y2="19.5" stroke="#21211F" strokeWidth="1.8" />
        </svg>
      </div>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md dark:bg-warm-white dark:px-2 dark:py-0.5',
        className,
      )}
    >
      <img
        src={logoPng}
        alt="DocLens"
        className="h-7 w-auto object-contain select-none"
      />
    </span>
  );
}
