import { cn } from '../../utils/helpers';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}

export function Card({ children, className, padding = 'md', hover }: CardProps) {
  const paddings = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  };

  return (
    <div className={cn(
      'bg-white border border-sier-border rounded-xl',
      paddings[padding],
      hover && 'transition-colors hover:border-sier-gray cursor-pointer',
      className
    )}>
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, action, className }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-4 mb-4', className)}>
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-sier-gray">{title}</h3>
        {subtitle && <p className="text-sm text-sier-dark mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

interface KPICardProps {
  label: string;
  value: string | number;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
  className?: string;
}

export function KPICard({ label, value, trend, icon, className }: KPICardProps) {
  return (
    <Card className={cn('min-w-[150px]', className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-2xl font-bold text-sier-dark">{value}</p>
          <p className="text-xs text-sier-gray mt-0.5">{label}</p>
        </div>
        {icon && <div className="text-sier-tealLight">{icon}</div>}
      </div>
      {trend && (
        <div className={cn('mt-2 text-xs font-medium', trend === 'up' ? 'text-sier-green' : trend === 'down' ? 'text-sier-red' : 'text-sier-gray')}>
          {trend === 'up' && '↑'} {trend === 'down' && '↓'} {trend === 'neutral' && '→'}
        </div>
      )}
    </Card>
  );
}