type TaskStatus = 'PENDING' | 'COMPLETED_MANUAL' | 'COMPLETED_AUTO' | 'FAILED';
type TaskFormat = 'VIDEO' | 'IMAGE' | 'CAROUSEL';

interface StatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

interface FormatBadgeProps {
  format: TaskFormat;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const config: Record<TaskStatus, { label: string; cls: string }> = {
    PENDING:          { label: 'Pending',      cls: 'badge badge--pending' },
    COMPLETED_MANUAL: { label: '✓ Done',       cls: 'badge badge--done' },
    COMPLETED_AUTO:   { label: '✓ Verified',   cls: 'badge badge--auto' },
    FAILED:           { label: 'Missed',        cls: 'badge badge--missed' },
  };

  const { label, cls } = config[status] ?? config.PENDING;

  return (
    <span className={`${cls} ${className}`}>
      {label}
    </span>
  );
}

export function FormatBadge({ format, className = '' }: FormatBadgeProps) {
  const config: Record<TaskFormat, { label: string; cls: string }> = {
    VIDEO:    { label: 'Reel', cls: 'badge badge--video' },
    IMAGE:    { label: 'Post', cls: 'badge badge--image' },
    CAROUSEL: { label: 'Carousel', cls: 'badge badge--carousel' },
  };

  const { label, cls } = config[format] ?? config.IMAGE;

  return (
    <span className={`${cls} ${className}`}>
      {label}
    </span>
  );
}
