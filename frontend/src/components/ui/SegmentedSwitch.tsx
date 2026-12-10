import clsx from "clsx";

export type SegmentedSwitchOption<T extends string> = {
  value: T;
  label: string;
};

export default function SegmentedSwitch<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  ariaLabel,
  getOptionTestId,
}: {
  options: readonly SegmentedSwitchOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  ariaLabel?: string;
  getOptionTestId?: (value: T) => string | undefined;
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const count = options.length || 1;

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="relative inline-flex w-full max-w-md rounded-xl border border-[#E8EAF0] bg-[#F8F9FB] p-1 dark:border-white/[0.08] dark:bg-[#111726]"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-1 bottom-1 rounded-lg bg-white shadow-sm ring-1 ring-[var(--color-accent)]/35 transition-transform duration-300 ease-out dark:bg-[#182032]"
        style={{
          width: `calc((100% - 0.5rem) / ${count})`,
          left: "0.25rem",
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            data-testid={getOptionTestId?.(option.value)}
            disabled={disabled}
            onClick={() => {
              if (!disabled) onChange(option.value);
            }}
            className={clsx(
              "relative z-10 flex-1 cursor-pointer rounded-lg px-3 py-2 text-center text-sm transition-colors duration-200",
              selected
                ? "font-bold text-[#18181B] dark:text-white"
                : "font-semibold text-[#6B7280] hover:text-[#18181B] dark:text-gray-400 dark:hover:text-white",
              disabled && "cursor-not-allowed opacity-50",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
