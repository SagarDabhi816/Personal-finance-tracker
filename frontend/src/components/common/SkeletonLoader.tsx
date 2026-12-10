import React from "react";

interface SkeletonLoaderProps {
  type?: "table" | "card" | "text";
  rows?: number;
  columns?: number;
  className?: string;
  variant?: "default" | "finflow";
}

const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = "text",
  rows = 5,
  columns = 6,
  className = "",
  variant = "default",
}) => {
  const isFinflow = variant === "finflow";

  if (type === "table") {
    return (
      <div className={`w-full space-y-2.5 animate-pulse ${className}`}>
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className={`flex items-center gap-4 rounded-xl px-4 py-3 ${
              isFinflow
                ? "border border-[#C5C5D4]/30 bg-white dark:border-[#2D3A54] dark:bg-[#080D1D]"
                : "border border-[#E8EAF0] bg-gray-50 dark:border-white/[0.04] dark:bg-[#090D16]/60"
            }`}
          >
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div
                key={cIdx}
                className={`h-4 flex-1 rounded ${
                  isFinflow
                    ? "bg-[#E2E7FF] dark:bg-[#25293A]"
                    : "bg-gray-200 dark:bg-slate-800"
                }`}
                style={{ width: `${Math.floor(Math.random() * 40) + 60}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (type === "card") {
    return (
      <div
        className={`animate-pulse space-y-4 p-6 ${
          isFinflow
            ? "rounded-xl border border-[#C5C5D4]/30 bg-white shadow-sm dark:border-[#2D3A54] dark:bg-[#080D1D]"
            : "rounded-2xl border border-[#E8EAF0] bg-white shadow-xs dark:border-white/[0.08] dark:bg-[#111726]"
        } ${className}`}
      >
        <div         className={`h-4 w-1/3 rounded ${
          isFinflow ? "bg-[#E2E7FF] dark:bg-[#25293A]" : "bg-gray-200 dark:bg-slate-800"
        }`} />
        <div         className={`h-8 w-1/2 rounded ${
          isFinflow ? "bg-[#E2E7FF] dark:bg-[#25293A]" : "bg-gray-300 dark:bg-slate-700"
        }`} />
        <div         className={`h-3 w-2/3 rounded ${
          isFinflow ? "bg-[#E2E7FF] dark:bg-[#25293A]" : "bg-gray-200 dark:bg-slate-800"
        }`} />
      </div>
    );
  }

  return (
    <div className={`space-y-2 animate-pulse ${className}`}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className={`h-4 rounded ${
            isFinflow ? "bg-[#E2E7FF] dark:bg-[#25293A]" : "bg-gray-200 dark:bg-slate-800"
          }`}
          style={{ width: `${100 - idx * 10}%` }}
        />
      ))}
    </div>
  );
};

export default SkeletonLoader;
