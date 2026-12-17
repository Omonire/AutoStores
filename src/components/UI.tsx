import { useEffect, type ReactNode } from 'react';
import { Armchair, BookOpen, Briefcase, Dumbbell, Loader2, Shirt, Smartphone, Sparkles, Tag, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="page-loader">
      <Loader2 size={26} className="spin" />
      <span>{label}</span>
    </div>
  );
}

export function InlineLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <span className="inline-loader">
      <Loader2 size={16} className="spin" /> {label}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon ? <div className="empty-icon">{icon}</div> : null}
      <h3>{title}</h3>
      {children ? <div className="empty-copy">{children}</div> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function ErrorNotice({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div className="notice notice-error" role="alert">
      {message}
    </div>
  );
}

export function InfoNotice({ children }: { children: ReactNode }) {
  return <div className="notice notice-info">{children}</div>;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className={`modal-panel ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  shirt: Shirt,
  armchair: Armchair,
  'book-open': BookOpen,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  briefcase: Briefcase,
  tag: Tag,
};

export function CategoryIcon({ name, size = 22 }: { name: string; size?: number }) {
  const Icon = CATEGORY_ICONS[name] || Tag;
  return <Icon size={size} strokeWidth={1.8} />;
}

export function StatusPill({ status }: { status: string }) {
  const label =
    status === 'active'
      ? 'Active'
      : status === 'inactive'
        ? 'Paused'
        : status === 'sold'
          ? 'Sold'
          : status === 'removed'
            ? 'Removed'
            : status === 'approved'
              ? 'Approved'
              : status === 'pending'
                ? 'Pending'
                : status === 'rejected'
                  ? 'Rejected'
                  : status === 'open'
                    ? 'Open'
                    : status === 'resolved'
                      ? 'Resolved'
                      : status === 'dismissed'
                        ? 'Dismissed'
                        : status === 'cancelled'
                          ? 'Cancelled'
                          : status === 'expired'
                            ? 'Expired'
                            : status;
  const tone =
    ['active', 'approved', 'resolved', 'replied'].includes(status)
      ? 'success'
      : ['inactive', 'pending', 'open', 'expired', 'new'].includes(status)
        ? 'warning'
        : ['removed', 'rejected', 'suspended', 'cancelled'].includes(status)
          ? 'danger'
          : 'neutral';
  return <span className={`status-pill status-${tone}`}>{label}</span>;
}
