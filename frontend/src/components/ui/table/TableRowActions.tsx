import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { MoreVertical } from "lucide-react";

export type TableRowActionTone = "default" | "danger" | "warning" | "success";

export type TableRowAction = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: TableRowActionTone;
};

type MenuState = {
  rowId: string;
  x: number;
  y: number;
  actions: TableRowAction[];
};

export type TableRowActionsMenuController = {
  state: MenuState | null;
  openAt: (
    rowId: string,
    actions: TableRowAction[],
    x: number,
    y: number,
  ) => void;
  close: () => void;
  getRowProps: (
    rowId: string,
    actions: TableRowAction[],
  ) => {
    onContextMenu: (event: React.MouseEvent) => void;
  };
  isOpen: (rowId: string) => boolean;
};

const MENU_WIDTH = 200;
const MENU_PAD = 8;

function clampMenuPosition(
  x: number,
  y: number,
  menuHeight: number,
): { left: number; top: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = x;
  let top = y;

  if (left + MENU_WIDTH + MENU_PAD > vw) {
    left = Math.max(MENU_PAD, vw - MENU_WIDTH - MENU_PAD);
  }
  if (left < MENU_PAD) left = MENU_PAD;

  if (top + menuHeight + MENU_PAD > vh) {
    top = Math.max(MENU_PAD, y - menuHeight);
  }
  if (top < MENU_PAD) top = MENU_PAD;

  return { left, top };
}

const TONE_CLASS: Record<TableRowActionTone, string> = {
  default:
    "text-[#18181B] dark:text-white hover:bg-gray-100 dark:hover:bg-slate-800",
  danger:
    "text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-950/30",
  warning:
    "text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30",
  success:
    "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30",
};

/** Table-level controller: one open menu at a time; row right-click opens it. */
export function useTableRowActionsMenu(): TableRowActionsMenuController {
  const [state, setState] = useState<MenuState | null>(null);

  const close = useCallback(() => setState(null), []);

  const openAt = useCallback(
    (rowId: string, actions: TableRowAction[], x: number, y: number) => {
      if (!actions.length) return;
      setState({ rowId, x, y, actions });
    },
    [],
  );

  const getRowProps = useCallback(
    (rowId: string, actions: TableRowAction[]) => ({
      onContextMenu: (event: React.MouseEvent) => {
        if (!actions.length) return;
        event.preventDefault();
        openAt(rowId, actions, event.clientX, event.clientY);
      },
    }),
    [openAt],
  );

  const isOpen = useCallback(
    (rowId: string) => state?.rowId === rowId,
    [state],
  );

  return { state, openAt, close, getRowProps, isOpen };
}

type TableRowActionsProps = {
  rowId: string;
  actions: TableRowAction[];
  menu: TableRowActionsMenuController;
  disabled?: boolean;
};

/**
 * Kebab trigger for table row actions. Open via click or row right-click
 * (see `menu.getRowProps`). Menu is fixed-position portaled to avoid overflow clip.
 */
export const TableRowActions: React.FC<TableRowActionsProps> = ({
  rowId,
  actions,
  menu,
  disabled = false,
}) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [coords, setCoords] = useState({ left: 0, top: 0 });

  const isOpen = menu.isOpen(rowId);
  const openActions = isOpen && menu.state ? menu.state.actions : actions;

  useLayoutEffect(() => {
    if (!isOpen || !menu.state) return;
    const height = menuRef.current?.offsetHeight ?? openActions.length * 36 + 8;
    setCoords(clampMenuPosition(menu.state.x, menu.state.y, height));
  }, [isOpen, menu.state, openActions.length]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        menu.close();
        triggerRef.current?.focus();
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setFocusedIndex((i) => (i + 1) % openActions.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setFocusedIndex(
          (i) => (i - 1 + openActions.length) % openActions.length,
        );
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        const action = openActions[focusedIndex];
        if (!action || action.disabled) return;
        event.preventDefault();
        menu.close();
        action.onClick();
      }
    };

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      menu.close();
    };

    const onScroll = () => menu.close();

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [isOpen, menu, openActions, focusedIndex]);

  useEffect(() => {
    if (isOpen) setFocusedIndex(0);
  }, [isOpen, menu.state?.rowId]);

  if (!actions.length) return null;

  const handleTriggerClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (disabled) return;
    if (isOpen) {
      menu.close();
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    menu.openAt(rowId, actions, rect.right - MENU_WIDTH, rect.bottom + 4);
  };

  const menuNode =
    isOpen && menu.state
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="menu"
            aria-orientation="vertical"
            style={{ left: coords.left, top: coords.top, width: MENU_WIDTH }}
            className="fixed z-[100] rounded-xl border border-[#E8EAF0] dark:border-white/[0.08] bg-white dark:bg-[#111726] py-1 shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
          >
            {openActions.map((action, index) => {
              const tone = action.tone ?? "default";
              const isFocused = index === focusedIndex;
              return (
                <button
                  key={action.id}
                  type="button"
                  role="menuitem"
                  disabled={action.disabled}
                  tabIndex={-1}
                  onMouseEnter={() => setFocusedIndex(index)}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (action.disabled) return;
                    menu.close();
                    action.onClick();
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${TONE_CLASS[tone]} ${
                    isFocused ? "bg-gray-100 dark:bg-slate-800" : ""
                  }`}
                >
                  {action.icon ? (
                    <span className="inline-flex shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5">
                      {action.icon}
                    </span>
                  ) : null}
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        title="Row actions"
        onClick={handleTriggerClick}
        className="inline-flex items-center justify-center p-1.5 rounded-lg text-[#6B7280] dark:text-gray-400 hover:text-[#18181B] dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      {menuNode}
    </>
  );
};

export default TableRowActions;
