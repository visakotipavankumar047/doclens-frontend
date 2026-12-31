import * as React from 'react';
import { Card } from '../ui/primitives';
import { cn } from '../../utils/cn';

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className,
  heightClass = 'h-64',
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  heightClass?: string;
}) {
  return (
    <Card className={cn('p-4', className)}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-(--fg)">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-(--fg-muted)">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className={cn('w-full', heightClass)}>{children}</div>
    </Card>
  );
}
