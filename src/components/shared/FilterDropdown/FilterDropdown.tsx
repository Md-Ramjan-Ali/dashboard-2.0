"use client";

import React, { ReactNode, useState, useMemo } from "react";
import { SlidersHorizontal, Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface FilterOption {
  label: string;
  value: string;
  description?: string;
}

interface FilterDropdownProps {
  options: FilterOption[];
  selectedValue?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: ReactNode;
  align?: "start" | "center" | "end";
  className?: string;
  contentClassName?: string;
  showChevron?: boolean;
  chevronClassName?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  fullWidthContent?: boolean;
  activeVariant?: "solid" | "subtle";
  wrapOptions?: boolean;
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({
  options,
  selectedValue = "",
  onChange,
  placeholder = "All Status",
  icon = <SlidersHorizontal className="w-3 h-3 text-text-muted" />,
  align = "end",
  className = "",
  contentClassName = "",
  showChevron = false,
  chevronClassName = "",
  disabled = false,
  searchable = false,
  searchPlaceholder = "Search...",
  fullWidthContent = false,
  activeVariant = "solid",
  wrapOptions = false,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  const currentLabel =
    options.find((opt) => opt.value === selectedValue)?.label || placeholder;

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase().trim();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(term) ||
        (opt.description && opt.description.toLowerCase().includes(term)),
    );
  }, [options, searchable, searchTerm]);

  return (
    <DropdownMenu onOpenChange={(open) => { if (!open) setSearchTerm(""); }}>
      <DropdownMenuTrigger
        disabled={disabled}
        className={cn(
          "px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap bg-surface-hover/40 border-border-primary/70 hover:border-border-accent/40 text-text-secondary hover:text-text-primary outline-none disabled:opacity-50 disabled:cursor-not-allowed",
          className
        )}
      >
        <div className="flex items-center gap-2 truncate">
          {icon}
          <span
            className={
              !selectedValue
                ? "text-text-muted font-normal"
                : "text-text-primary font-medium"
            }
          >
            {currentLabel}
          </span>
        </div>
        {showChevron && (
          <ChevronDown className={cn("w-3.5 h-3.5 text-text-muted ml-auto shrink-0", chevronClassName)} />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        sideOffset={4}
        className={`bg-surface-card border border-border-primary/90 rounded-xl shadow-xl p-1 z-200 text-text-primary flex flex-col ${
          contentClassName ||
          (fullWidthContent
            ? "w-(--anchor-width) min-w-70"
            : "w-48")
        }`}
      >
        {searchable && (
          <div className="p-1 pb-1.5 border-b border-border-primary/60 sticky top-0 bg-surface-card z-10">
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-surface-hover/70 border border-border-primary text-xs">
              <Search className="w-3.5 h-3.5 text-text-muted shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-text-primary text-xs placeholder:text-text-muted focus:outline-none"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchTerm("");
                  }}
                  className="text-text-muted hover:text-text-primary cursor-pointer p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="max-h-60 overflow-y-auto flex flex-col gap-0.5 pt-1">
          {filteredOptions.length === 0 ? (
            <div className="py-3 px-2 text-center text-xs text-text-muted">
              No results found
            </div>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = selectedValue === opt.value;
              return (
                <DropdownMenuItem
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setSearchTerm("");
                  }}
                  className={cn(
                    "flex items-center justify-between w-full px-2.5 py-1.5 text-xs rounded-lg transition-colors text-left cursor-pointer outline-none font-medium",
                    activeVariant === "solid"
                      ? isSelected
                        ? "bg-surface-accent! text-text-inverse! font-bold"
                        : "text-text-secondary hover:bg-surface-accent! hover:text-text-inverse! focus:bg-surface-accent! focus:text-text-inverse! data-highlighted:bg-surface-accent! data-highlighted:text-text-inverse!"
                      : isSelected
                        ? "bg-surface-accent/15 text-text-accent font-semibold"
                        : "text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block",
                        wrapOptions
                          ? "whitespace-normal wrap-break-word leading-snug"
                          : "truncate",
                      )}
                    >
                      {opt.label}
                    </span>
                    {opt.description && (
                      <span
                        className={cn(
                          "block text-[11px] font-normal mt-0.5 opacity-80",
                          wrapOptions
                            ? "whitespace-normal wrap-break-word leading-snug"
                            : "truncate",
                        )}
                      >
                        {opt.description}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <Check
                      className={cn(
                        "w-3.5 h-3.5 shrink-0 ml-1.5",
                        activeVariant === "solid" ? "text-text-inverse!" : "text-text-accent"
                      )}
                    />
                  )}
                </DropdownMenuItem>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
