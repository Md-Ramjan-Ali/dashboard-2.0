"use client";

import React, { ReactNode, useState } from "react";
import { EllipsisVertical, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface DropdownItem {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  className?: string;
  showDivider?: boolean;
  disabled?: boolean;
}

interface ActionDropdownProps {
  items: DropdownItem[];
  trigger?: ReactNode;
  title?: string;
  align?: "start" | "center" | "end";
}

export const ActionDropdown: React.FC<ActionDropdownProps> = ({
  items,
  trigger,
  title = "Actions",
  align = "end",
}) => {
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger className="p-1.5 hover:bg-surface-hover rounded-lg transition-colors text-text-muted hover:text-text-primary hover:cursor-pointer outline-none flex items-center justify-center">
        {trigger || <EllipsisVertical className="w-5 h-5" />}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        className="w-52 bg-surface-card rounded-2xl shadow-2xl border border-border-primary/80 p-1.5 text-text-primary"
      >
        {title && (
          <div className="flex items-center justify-between px-3 py-2 border-b border-border-primary/50 mb-1">
            <span className="text-xs font-semibold text-text-primary">
              {title}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
              className="text-text-muted hover:text-text-primary p-0.5 rounded-md hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-0.5">
          {items.map((item, index) => (
            <React.Fragment key={index}>
              {item.showDivider && (
                <DropdownMenuSeparator className="my-1 border-t border-border-primary/50" />
              )}
              <DropdownMenuItem
                onClick={() => {
                  item.onClick();
                  setOpen(false);
                }}
                disabled={item.disabled}
                className={`flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer focus:bg-surface-hover outline-none disabled:opacity-50 disabled:cursor-not-allowed ${item.className || "text-text-secondary hover:text-text-primary"}`}
              >
                {item.icon && (
                  <span className="w-4 h-4 flex items-center justify-center shrink-0">
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
              </DropdownMenuItem>
            </React.Fragment>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
