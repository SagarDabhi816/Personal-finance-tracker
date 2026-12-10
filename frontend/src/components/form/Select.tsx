import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { Info } from "lucide-react";
import { useDebounce } from "../../hooks/useDebounce";

/** Above Modal (z-[999999]) so portaled menus are never clipped by cards. */
const DROPDOWN_Z_INDEX = 1_000_000;
const DROPDOWN_GAP_PX = 6;
const DROPDOWN_PREFERRED_MAX_PX = 224; // ~max-h-56

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface Option {
  value: string;
  label: string;
  subLabel?: React.ReactNode;
}

interface MenuPosition {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
}

interface SelectProps {
  options: Option[];
  placeholder?: string;
  label?: React.ReactNode;
  labelClassName?: string;
  onChange?: (value: string | string[]) => void;
  className?: string;
  triggerClassName?: string;
  value?: string | string[];
  defaultValue?: string | string[];
  required?: boolean;
  disabled?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string;
  multi?: boolean;
  asterisk?: boolean;
  size?: "sm" | "md" | "lg";
  showSearch?: boolean;
  clearable?: boolean;
  "data-testid"?: string;
  dropdownMaxHeightClass?: string;
  tooltipDescription?: string;
  tooltipExamples?: string[];
}

const Select: React.FC<SelectProps> = ({
  options,
  label,
  placeholder = "Select an option",
  onChange,
  className = "",
  triggerClassName = "",
  labelClassName = "",
  value,
  defaultValue,
  required = false,
  disabled = false,
  success = false,
  error = false,
  hint = "",
  multi = false,
  asterisk = true,
  size = "md",
  showSearch = true,
  clearable,
  "data-testid": dataTestId,
  dropdownMaxHeightClass = "max-h-56",
  tooltipDescription,
  tooltipExamples,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listBoxRef = useRef<HTMLUListElement | null>(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);

  const [internalSelected, setInternalSelected] = useState<string[]>(() => {
    if (value !== undefined) {
      return Array.isArray(value) ? value : [value];
    }
    if (defaultValue !== undefined) {
      return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
    }
    return [];
  });

  useEffect(() => {
    if (value !== undefined) {
      setInternalSelected(Array.isArray(value) ? value : value ? [value] : []);
    }
  }, [value]);

  const selectedValues = internalSelected;

  const filteredOptions = useMemo(() => {
    const normalized = debouncedSearch.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(normalized) ||
        (typeof o.subLabel === "string" &&
          o.subLabel.toLowerCase().includes(normalized)) ||
        o.value.toLowerCase().includes(normalized),
    );
  }, [options, debouncedSearch]);

  const toggleOption = useCallback(
    (optValue: string) => {
      if (disabled) return;

      if (multi) {
        const exists = selectedValues.includes(optValue);
        const next = exists
          ? selectedValues.filter((v) => v !== optValue)
          : [...selectedValues, optValue];
        setInternalSelected(next);
        onChange?.(next);
      } else {
        const next = [optValue];
        setInternalSelected(next);
        onChange?.(optValue);
        setOpen(false);
        setSearch("");
        setActiveIndex(-1);
        setMenuPosition(null);
      }
    },
    [disabled, multi, selectedValues, onChange],
  );

  const clearSelection = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (disabled) return;
      setInternalSelected([]);
      onChange?.(multi ? [] : "");
    },
    [disabled, onChange, multi],
  );

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - DROPDOWN_GAP_PX;
    const spaceAbove = rect.top - DROPDOWN_GAP_PX;
    const placeAbove =
      spaceBelow < DROPDOWN_PREFERRED_MAX_PX && spaceAbove > spaceBelow;
    const available = placeAbove ? spaceAbove : spaceBelow;
    const minWidth = size === "sm" ? 180 : 0;
    const computedWidth = Math.max(rect.width, minWidth);
    const left = Math.min(rect.left, window.innerWidth - computedWidth - 8);

    setMenuPosition({
      left: Math.max(8, left),
      width: computedWidth,
      maxHeight: Math.max(120, Math.min(DROPDOWN_PREFERRED_MAX_PX, available)),
      ...(placeAbove
        ? { bottom: window.innerHeight - rect.top + DROPDOWN_GAP_PX }
        : { top: rect.bottom + DROPDOWN_GAP_PX }),
    });
  }, [size]);

  const openDropdown = useCallback(() => {
    if (disabled) return;
    setOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 0);
  }, [disabled]);

  const closeDropdown = useCallback(() => {
    setOpen(false);
    setSearch("");
    setActiveIndex(-1);
    setMenuPosition(null);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, updateMenuPosition, filteredOptions.length, search]);

  useEffect(() => {
    if (!open) return;

    const onReposition = () => updateMenuPosition();
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;

    const onDocumentClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      closeDropdown();
    };
    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, [open, closeDropdown]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        e.preventDefault();
        openDropdown();
      }
      return;
    }

    const max = filteredOptions.length - 1;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(max, i + 1));
      scrollIntoView(activeIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(-1, i - 1));
      scrollIntoView(activeIndex - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && filteredOptions[activeIndex]) {
        toggleOption(filteredOptions[activeIndex].value);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
    }
  };

  const scrollIntoView = (index: number) => {
    const list = listBoxRef.current;
    if (!list || index < 0) return;
    const item = list.children[index] as HTMLElement | undefined;
    if (item) {
      const itemTop = item.offsetTop;
      const itemBottom = itemTop + item.offsetHeight;
      if (itemTop < list.scrollTop) list.scrollTop = itemTop;
      else if (itemBottom > list.scrollTop + list.clientHeight)
        list.scrollTop = itemBottom - list.clientHeight;
    }
  };

  const displayLabel = useMemo(() => {
    if (!selectedValues || selectedValues.length === 0) {
      return "";
    }
    if (!multi) {
      const found = options.find((o) => o.value === selectedValues[0]);
      return found ? found.label : "";
    }
    if (selectedValues.length > 3) return `${selectedValues.length} selected`;
    return selectedValues
      .map((v) => options.find((o) => o.value === v)?.label)
      .filter((label): label is string => Boolean(label))
      .join(", ");
  }, [selectedValues, options, multi]);

  const selectedSingleOption = useMemo(() => {
    if (multi || !selectedValues || selectedValues.length === 0) return null;
    return options.find((o) => o.value === selectedValues[0]) ?? null;
  }, [multi, selectedValues, options]);

  const isSelected = (val: string) => selectedValues.includes(val);

  const Tag: React.FC<{ label: string; onRemove?: () => void }> = ({
    label,
    onRemove,
  }) => (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF0] dark:border-white/[0.08] px-2.5 py-0.5 text-xs mr-1 mb-1 bg-[#F8F9FB] dark:bg-slate-800 text-[#18181B] dark:text-white font-medium">
      <span className="truncate max-w-[8rem]">{label}</span>
      <span
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          onRemove?.();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            onRemove?.();
          }
        }}
        aria-label={`Remove ${label}`}
        className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded text-xs text-[#6B7280] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white cursor-pointer"
      >
        ×
      </span>
    </span>
  );

  return (
    <div className="w-full min-w-0" ref={containerRef}>
      {label && (
        <label
          className={clsx(
            "mb-1.5 flex min-w-0 flex-wrap items-center gap-1 text-xs font-bold text-[#18181B] dark:text-white tracking-[0.08em]",
            labelClassName,
          )}
        >
          {label}
          {(required || asterisk) && (
            <sup className="text-[#EF4444] ml-0.5 font-bold">*</sup>
          )}

          {(tooltipDescription || tooltipExamples?.length) && (
            <div className="relative group ml-1">
              <Info
                size={14}
                tabIndex={0}
                className="cursor-pointer text-[#9CA3AF] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white"
              />

              <div
                className="absolute z-50 hidden group-hover:block group-focus-within:block top-full left-0 mt-2 w-72 max-w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-[#E8EAF0] bg-white p-3.5 text-xs text-[#18181B] shadow-xl dark:border-white/[0.08] dark:bg-[#182032] dark:text-white"
              >
                {tooltipDescription && (
                  <p className="mb-2 text-[#6B7280] dark:text-gray-300 leading-snug">
                    {tooltipDescription}
                  </p>
                )}

                {tooltipExamples && tooltipExamples.length > 0 && (
                  <>
                    <p className="font-bold text-[#18181B] dark:text-white mb-1">
                      Example:
                    </p>
                    <ul className="list-disc list-inside space-y-0.5 font-mono text-[11px]">
                      {tooltipExamples.map((ex, idx) => (
                        <li
                          key={idx}
                          className="text-[#6B7280] dark:text-gray-400"
                        >
                          {ex}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          )}
        </label>
      )}

      <div className={clsx("relative w-full min-w-0 max-w-full", className)} onKeyDown={onKeyDown}>
        <button
          ref={triggerRef}
          type="button"
          data-testid={dataTestId}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => (open ? closeDropdown() : openDropdown())}
          className={clsx(
            "w-full min-w-0 max-w-full border text-left bg-white dark:bg-[#111726] text-[#18181B] dark:text-white focus:outline-none transition-all shadow-xs cursor-pointer overflow-hidden",
            size === "sm"
              ? "h-8.5 rounded-xl px-3 text-xs"
              : "h-11 rounded-[14px] px-4 text-sm",
            {
              "cursor-not-allowed bg-gray-100 dark:bg-slate-900 text-[#9CA3AF] dark:text-gray-500 border-[#E8EAF0] dark:border-slate-800 opacity-60":
                disabled,
              "border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20":
                error,
              "border-[#22C55E] focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/20":
                success,
              "border-[#E8EAF0] dark:border-white/[0.08] focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/30":
                !error && !success && !disabled,
            },
            triggerClassName,
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {multi &&
                selectedValues.length > 0 &&
                selectedValues.length <= 3 ? (
                <div className="flex flex-wrap items-center justify-center min-w-0 mt-0.5">
                  {selectedValues.map((val) => {
                    const opt = options.find((o) => o.value === val);
                    if (!opt) return null;
                    return (
                      <Tag
                        key={val}
                        label={opt.label}
                        onRemove={() => toggleOption(val)}
                      />
                    );
                  })}
                </div>
              ) : (
                <div
                  className={clsx(
                    "min-w-0 text-[#18181B] dark:text-white",
                    size === "sm" ? "text-xs font-medium" : "text-sm",
                  )}
                >
                  {selectedValues.length === 0 ||
                  (!multi && !selectedSingleOption) ||
                  (multi && !displayLabel) ? (
                    <span className="text-[#9CA3AF] dark:text-gray-500 truncate block">
                      {placeholder}
                    </span>
                  ) : !multi && selectedSingleOption?.subLabel ? (
                    <div className="flex flex-col min-w-0 text-left leading-none py-0.5">
                      <span className="truncate font-semibold text-[#18181B] dark:text-white text-[10px]">
                        {selectedSingleOption.label}
                      </span>
                      <span className="truncate text-[9px] text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                        {selectedSingleOption.subLabel}
                      </span>
                    </div>
                  ) : (
                    <span className="truncate block">
                      {multi && selectedValues.length > 3
                        ? `${selectedValues.length} selected`
                        : displayLabel}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(clearable ?? multi) && selectedValues.length > 0 && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    clearSelection(e);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      clearSelection(e as unknown as React.MouseEvent);
                    }
                  }}
                  aria-label="Clear selection"
                  className="h-5 w-5 rounded text-xs text-[#9CA3AF] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  ×
                </span>
              )}

              <svg
                className={clsx(
                  "text-[#9CA3AF] dark:text-gray-400 transition-transform",
                  size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4",
                  {
                    "rotate-180 text-[var(--color-accent)]": open,
                  },
                )}
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden
              >
                <path
                  d="M5 8.5L10 13.5L15 8.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </button>

        <select
          aria-hidden="true"
          tabIndex={-1}
          disabled={disabled}
          value={
            multi
              ? undefined
              : selectedSingleOption
                ? selectedValues[0] || ""
                : ""
          }
          onChange={() => undefined}
          className="hidden"
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {typeof opt.subLabel === "string"
                ? `${opt.label}  ${opt.subLabel}`
                : opt.label}
            </option>
          ))}
        </select>

        {open &&
          menuPosition &&
          createPortal(
            <div
              ref={dropdownRef}
              style={{
                position: "fixed",
                left: menuPosition.left,
                width: menuPosition.width,
                top: menuPosition.top ?? "auto",
                bottom: menuPosition.bottom ?? "auto",
                zIndex: DROPDOWN_Z_INDEX,
                maxHeight: menuPosition.maxHeight,
              }}
              className="flex flex-col rounded-2xl border border-[#E8EAF0] dark:border-white/[0.08] bg-white dark:bg-[#182032] text-[#18181B] dark:text-white shadow-xl overflow-hidden"
              role="dialog"
              aria-modal="false"
              onKeyDown={onKeyDown}
            >
              {showSearch && (
                <div className="shrink-0 p-2.5 border-b border-[#E8EAF0] dark:border-white/[0.08] bg-[#F8F9FB] dark:bg-[#090D16]">
                  <input
                    ref={searchInputRef}
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setActiveIndex(-1);
                    }}
                    placeholder="Search options..."
                    className="h-8.5 w-full rounded-xl border border-[#E8EAF0] dark:border-slate-700 bg-white dark:bg-[#111726] px-3 text-xs text-[#18181B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#64748B] focus:outline-none focus:border-[var(--color-accent)]"
                  />
                </div>
              )}

              <ul
                ref={listBoxRef}
                role="listbox"
                aria-multiselectable={multi ? true : undefined}
                className={clsx(
                  "min-h-0 flex-1 p-1.5",
                  dropdownMaxHeightClass,
                  "overflow-y-auto custom-scrollbar",
                )}
                style={{ maxHeight: menuPosition.maxHeight - 52 }}
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-[#6B7280] dark:text-gray-400 italic">
                    No results found
                  </li>
                ) : (
                  filteredOptions.map((opt, idx) => {
                    const selected = isSelected(opt.value);
                    const active = idx === activeIndex;
                    return (
                      <li
                        key={opt.value}
                        role="option"
                        aria-selected={selected}
                        tabIndex={-1}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onMouseLeave={() => setActiveIndex(-1)}
                        onClick={() => toggleOption(opt.value)}
                        className={clsx(
                          "flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-xs transition-colors",
                          {
                            "bg-[#F8F9FB] dark:bg-white/[0.08] font-bold text-[#18181B] dark:text-white":
                              active || selected,
                            "text-[#6B7280] dark:text-gray-300 hover:bg-[#F8F9FB] dark:hover:bg-white/[0.05] hover:text-[#18181B] dark:hover:text-white":
                              !active && !selected,
                          },
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {multi && (
                            <input
                              type="checkbox"
                              readOnly
                              checked={selected}
                              className="h-3.5 w-3.5 cursor-pointer rounded border-[#E8EAF0] dark:border-slate-700 accent-[var(--color-accent)] shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            />
                          )}
                          <div className="min-w-0 flex-1 text-left leading-tight">
                            <div className="truncate font-medium">
                              {opt.label}
                            </div>
                            {opt.subLabel && (
                              <div className="truncate text-[10px] text-slate-500 dark:text-slate-400 font-normal mt-0.5">
                                {opt.subLabel}
                              </div>
                            )}
                          </div>
                        </div>

                        {!multi && selected && (
                          <svg
                            className="h-4 w-4 text-[var(--color-accent)]"
                            viewBox="0 0 20 20"
                            fill="none"
                          >
                            <path
                              d="M5 10l3 3 7-7"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            </div>,
            document.body,
          )}
      </div>

      {hint && (
        <p
          className={clsx("mt-1.5 text-xs font-semibold", {
            "text-[#EF4444]": error,
            "text-[#22C55E]": success,
            "text-[#6B7280] dark:text-gray-400": !error && !success,
          })}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default Select;
