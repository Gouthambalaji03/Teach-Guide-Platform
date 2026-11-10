import React from 'react';
import {
  FileEdit,
  Send,
  Eye,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RotateCcw
} from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const normStatus = (status || 'draft').toLowerCase();

  const configs: Record<
    string,
    { label: string; icon: React.ComponentType<{ className?: string }>; bg: string; text: string; border: string }
  > = {
    draft: {
      label: 'Draft',
      icon: FileEdit,
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-200'
    },
    submitted: {
      label: 'Submitted for Review',
      icon: Send,
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      border: 'border-blue-200'
    },
    in_review: {
      label: 'In Review',
      icon: Eye,
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      border: 'border-indigo-200'
    },
    changes_requested: {
      label: 'Changes Requested',
      icon: AlertCircle,
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-300'
    },
    approved: {
      label: 'Approved & Official',
      icon: CheckCircle2,
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-300'
    },
    rejected: {
      label: 'Rejected',
      icon: XCircle,
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200'
    },
    withdrawn: {
      label: 'Withdrawn',
      icon: RotateCcw,
      bg: 'bg-zinc-100',
      text: 'text-zinc-600',
      border: 'border-zinc-200'
    }
  };

  const config = configs[normStatus] || configs.draft;
  const Icon = config.icon;

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs gap-1.5'
      : 'px-2.5 py-1 text-xs font-medium gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-full border shadow-2xs whitespace-nowrap font-medium ${config.bg} ${config.text} ${config.border} ${sizeClasses}`}
      title={`Workflow state: ${config.label}`}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{config.label}</span>
    </span>
  );
};

