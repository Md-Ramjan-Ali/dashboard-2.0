"use client";

import React, { forwardRef, SelectHTMLAttributes, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FormSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FormSelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  labelIcon?: ReactNode;
  icon?: ReactNode;
  required?: boolean;
  error?: string;
  options?: FormSelectOption[];
  placeholder?: string;
  isLoading?: boolean;
  loadingText?: string;
  containerClassName?: string;
  children?: ReactNode;
}

export const FormSelect = forwardRef<HTMLSelectElement, FormSelectProps>(
  (
    {
      label,
      labelIcon,
      icon,
      required,
      error,
      options,
      placeholder,
      isLoading,
      loadingText,
      disabled,
      className,
      containerClassName,
      children,
      id,
      ...props
    },
    ref
  ) => {
    const inputId =
      id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    const renderedLabelIcon = labelIcon ?? icon;

    return (
      <div className={cn("w-full", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="flex items-center gap-1.5 text-text-muted text-[11px] font-bold tracking-wider uppercase mb-1.5 select-none"
          >
            {renderedLabelIcon && (
              <span className="text-text-accent shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5">
                {renderedLabelIcon}
              </span>
            )}
            <span>{label}</span>
            {required && <span className="text-status-error ml-0.5">*</span>}
          </label>
        )}

        <div className="relative">
          {icon && (
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none flex items-center justify-center shrink-0 [&>svg]:w-4 [&>svg]:h-4">
              {icon}
            </div>
          )}

          <select
            ref={ref}
            id={inputId}
            disabled={disabled || isLoading}
            className={cn(
              "w-full h-10 pr-9 bg-surface-input border rounded-xl text-xs text-text-primary appearance-none focus:outline-none transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
              icon ? "pl-10" : "px-3.5",
              error
                ? "border-status-error focus:border-status-error focus:ring-1 focus:ring-status-error/30"
                : "border-border-input hover:border-border-secondary focus:border-border-accent focus:ring-1 focus:ring-border-accent/30",
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" className="bg-surface-card text-text-muted">
                {isLoading ? loadingText || "Loading..." : placeholder}
              </option>
            )}

            {options?.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className="bg-surface-card text-text-primary py-2"
              >
                {opt.label}
              </option>
            ))}

            {children}
          </select>

          <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none transition-colors" />
        </div>

        {error && (
          <p className="text-[11px] text-status-error mt-1 flex items-center gap-1 animate-in fade-in duration-150">
            {error}
          </p>
        )}
      </div>
    );
  }
);

FormSelect.displayName = "FormSelect";
