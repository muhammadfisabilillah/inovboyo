import { cn } from '../../utils/helpers';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'normal' | 'waspada' | 'gangguan' | 'padam' | 'terdeteksi' | 'terverifikasi' | 'ditugaskan' | 'dalam' | 'menunggu' | 'selesai';
  size?: 'sm' | 'md';
  className?: string;
}

const variants = {
  default: 'bg-sier-card text-sier-dark',
  success: 'bg-sier-green text-white',
  warning: 'bg-sier-amber text-white',
  danger: 'bg-sier-red text-white',
  info: 'bg-blue-500 text-white',
  normal: 'bg-green-100 text-green-800',
  waspada: 'bg-amber-100 text-amber-800',
  gangguan: 'bg-orange-100 text-orange-800',
  padam: 'bg-red-100 text-red-800',
  terdeteksi: 'bg-red-50 text-red-600',
  terverifikasi: 'bg-orange-50 text-orange-600',
  ditugaskan: 'bg-amber-50 text-amber-600',
  dalam: 'bg-blue-50 text-blue-600',
  menunggu: 'bg-purple-50 text-purple-600',
  selesai: 'bg-green-50 text-green-600',
};

const sizes = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
};

export function Badge({ children, variant = 'default', size = 'md', className }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center font-semibold rounded-full whitespace-nowrap',
      variants[variant],
      sizes[size],
      className
    )}>
      {children}
    </span>
  );
}

interface SeverityBadgeProps {
  level: string;
  size?: 'sm' | 'md';
}

export function SeverityBadge({ level, size = 'md' }: SeverityBadgeProps) {
  const config: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    LOW: { label: 'LOW', variant: 'warning' },
    MEDIUM: { label: 'MEDIUM', variant: 'danger' },
    HIGH: { label: 'HIGH', variant: 'danger' },
    Lancar: { label: 'Lancar', variant: 'success' },
    Padat: { label: 'Padat', variant: 'warning' },
    Macet: { label: 'Macet', variant: 'danger' },
    NORMAL: { label: 'Normal', variant: 'success' },
  };

  const cfg = config[level] || { label: level, variant: 'default' };
  return <Badge variant={cfg.variant} size={size}>{cfg.label}</Badge>;
}