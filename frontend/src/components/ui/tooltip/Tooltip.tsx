import React from "react";

export type TooltipPosition = "top" | "bottom" | "left" | "right";
export type TooltipAlign = "start" | "center" | "end";

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: TooltipPosition;
  align?: TooltipAlign;
  disabled?: boolean;
  className?: string;
  wrapperClassName?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = "top",
  align = "start",
  disabled = false,
  className = "",
  wrapperClassName = "",
}) => {
  if (disabled || !content) {
    return <>{children}</>;
  }

  const getPositionClasses = () => {
    switch (position) {
      case "bottom":
        switch (align) {
          case "center":
            return "top-full mt-1.5 left-1/2 -translate-x-1/2";
          case "end":
            return "top-full mt-1.5 right-0";
          case "start":
          default:
            return "top-full mt-1.5 left-0";
        }
      case "left":
        return "right-full mr-1.5 top-1/2 -translate-y-1/2";
      case "right":
        return "left-full ml-1.5 top-1/2 -translate-y-1/2";
      case "top":
      default:
        switch (align) {
          case "center":
            return "bottom-full mb-1.5 left-1/2 -translate-x-1/2";
          case "end":
            return "bottom-full mb-1.5 right-0";
          case "start":
          default:
            return "bottom-full mb-1.5 left-0";
        }
    }
  };

  return (
    <div
      className={`group/tooltip relative inline-flex min-w-0 max-w-full items-center ${wrapperClassName}`}
    >
      {children}
      <div
        role="tooltip"
        className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-medium tracking-normal text-slate-800 shadow-lg shadow-black/5 backdrop-blur-md transition-all duration-150 ease-out opacity-0 scale-95 group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:scale-100 dark:border-white/15 dark:bg-[#182032]/95 dark:text-white dark:shadow-2xl dark:shadow-black/70 ${getPositionClasses()} ${className}`}
      >
        {content}
      </div>
    </div>
  );
};

export default Tooltip;
