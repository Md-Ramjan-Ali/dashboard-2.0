"use client";

import React, { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";

export interface NotFoundStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  backHref?: string;
  backText?: string;
  onBack?: () => void;
  onRetry?: () => void;
  retryText?: string;
  className?: string;
}

export default function NotFoundState({
  title = "Item Not Found",
  description = "The item you are looking for does not exist or may have been removed.",
  icon,
  backHref,
  backText = "Back to List",
  onBack,
  onRetry,
  retryText = "Retry",
  className = "",
}: NotFoundStateProps) {
  const showBackAction = Boolean(backHref || onBack);

  return (
    <div className={`w-full space-y-6 pb-12 ${className}`}>
      {/* Top Back Navigation Link */}
      {showBackAction && (
        <div>
          {backHref ? (
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-card border border-border-secondary text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backText}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-card border border-border-secondary text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backText}</span>
            </button>
          )}
        </div>
      )}

      {/* Not Found Center Card */}
      <div className="rounded-2xl border border-border-secondary bg-surface-card p-10 sm:p-14 flex flex-col items-center justify-center gap-3 text-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-status-error/10 border border-status-error/25 flex items-center justify-center text-status-error mb-1">
          {icon || <AlertCircle className="w-7 h-7 text-status-error" />}
        </div>

        <h3 className="text-lg font-bold text-text-primary tracking-tight">
          {title}
        </h3>

        {description && (
          <p className="text-xs text-text-muted max-w-md leading-relaxed">
            {description}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-3 mt-4">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-hover hover:bg-surface-input border border-border-secondary text-xs font-semibold text-text-primary transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{retryText}</span>
            </button>
          )}

          {backHref ? (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-accent hover:bg-surface-accent/90 text-text-inverse text-xs font-bold transition-colors cursor-pointer shadow-sm"
            >
              <span>{backText}</span>
            </Link>
          ) : onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-accent hover:bg-surface-accent/90 text-text-inverse text-xs font-bold transition-colors cursor-pointer shadow-sm"
            >
              <span>{backText}</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
