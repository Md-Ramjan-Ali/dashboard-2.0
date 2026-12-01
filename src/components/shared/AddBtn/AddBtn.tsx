import React, { ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddBtnProps {
  text: string;
  icon?: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

const AddBtn: React.FC<AddBtnProps> = ({
  text,
  icon,
  onClick,
  className = "",
  disabled = false,
  type = "button",
}) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 px-5 py-2.5",
        "bg-surface-accent hover:bg-surface-accent/90 text-text-inverse",
        "font-semibold rounded-sm transition-all duration-200",
        "active:scale-95 cursor-pointer px-4 py-2.5 text-xs shadow-xs",
        "disabled:opacity-40 disabled:pointer-events-none disabled:cursor-not-allowed",
        className,
      )}
    >
      {icon ? (
        <span className="flex items-center justify-center">{icon}</span>
      ) : (
        <Plus className="w-4 h-4" />
      )}
      <span className="whitespace-nowrap">{text}</span>
    </button>
  );
};

export default AddBtn;