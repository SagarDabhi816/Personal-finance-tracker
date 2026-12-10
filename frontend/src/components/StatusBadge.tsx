interface StatusBadgeProps {
  isActive: boolean;
}

export const StatusBadge = ({ isActive }: StatusBadgeProps) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
      isActive
        ? "bg-[#96EEF0] text-[#006E70] dark:bg-[#03C6B2] dark:text-[#004D44]"
        : "bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A] dark:text-[#FFB4AB]"
    }`}
  >
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 rounded-full ${
        isActive
          ? "bg-[#00696B] dark:bg-[#004D44]"
          : "bg-[#93000A] dark:bg-[#FFB4AB]"
      }`}
    />
    {isActive ? "Active" : "Inactive"}
  </span>
);
