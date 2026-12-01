"use client";

import React, { ReactNode } from "react";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionText?: string;
  actionIcon?: ReactNode;
  onAction?: () => void;
  className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionText,
  actionIcon,
  onAction,
  className = "",
}) => {
  return (
    <div
      className={`rounded-2xl sm:rounded-3xl border border-border-primary bg-surface-card p-8 sm:p-12 text-center shadow-xs space-y-4 ${className}`}
    >
      {icon && (
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-hover border border-border-secondary text-text-accent">
          {icon}
        </div>
      )}

      <div className="space-y-1">
        <h3 className="text-base font-semibold text-text-primary tracking-tight">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-text-muted max-w-sm mx-auto leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-secondary bg-surface-hover hover:bg-surface-hover/80 px-4 py-2 text-xs font-semibold text-text-primary transition-all shadow-xs cursor-pointer"
        >
          {actionIcon}
          <span>{actionText}</span>
        </button>
      )}
    </div>
  );
};

export default EmptyState;
