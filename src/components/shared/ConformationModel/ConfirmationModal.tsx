"use client";

import React from "react";
import { HelpCircle, Loader2, AlertTriangle } from "lucide-react";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  icon?: React.ReactNode;
  isLoading?: boolean;
  variant?: "default" | "destructive";
}

const ConfirmationModal = ({
  isOpen,
  onClose,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  icon,
  isLoading = false,
  variant,
}: ConfirmationModalProps) => {
  const isDestructive =
    variant === "destructive" ||
    confirmText.toLowerCase().includes("delete") ||
    confirmText.toLowerCase().includes("remove");

  const handleConfirm = () => {
    onConfirm();
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 lg:left-66 z-50 flex items-center justify-center p-4 sm:p-6 bg-surface-main/80 backdrop-blur-sm overflow-y-auto">
      {/* Backdrop overlay */}
      <div className="fixed inset-0 -z-10" onClick={handleCancel} />

      {/* Modal Card */}
      <div className="relative w-full max-w-md bg-surface-card rounded-2xl shadow-2xl border border-border-primary p-6 sm:p-7 space-y-4 my-auto animate-in fade-in zoom-in-95 duration-200">
        <div className="flex flex-col items-center text-center space-y-3 pt-2">
          {/* Top Icon Badge */}
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition-colors shadow-xs ${
              isDestructive
                ? "bg-status-error/10 border-status-error/30 text-status-error"
                : "bg-surface-hover border-border-accent/30 text-text-accent"
            }`}
          >
            {icon ||
              (isDestructive ? (
                <AlertTriangle className="h-7 w-7 text-status-error" />
              ) : (
                <HelpCircle className="h-7 w-7 text-text-accent" />
              ))}
          </div>

          <div className="space-y-1 text-center">
            <h3 className="text-lg sm:text-xl font-semibold text-text-primary text-center">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed text-center">
              {description}
            </p>
          </div>
        </div>

        <div className="flex flex-row items-center gap-3 pt-4 border-t border-border-primary justify-center">
          <button
            type="button"
            disabled={isLoading}
            onClick={handleCancel}
            className="flex-1 rounded-xl border border-border-secondary bg-surface-hover hover:bg-surface-card py-2.5 px-4 text-xs sm:text-sm font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={handleConfirm}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 px-4 text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs disabled:opacity-50 ${
              isDestructive
                ? "bg-status-error hover:bg-status-error/90 text-white"
                : "bg-surface-accent hover:bg-surface-accent/90 text-text-inverse"
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;
