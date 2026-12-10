import { useRef, useEffect } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
  isFullscreen?: boolean;
  closeOnOutsideClick?: boolean;
  closeOnEscape?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  children,
  className = "",
  showCloseButton = true,
  isFullscreen = false,
  closeOnOutsideClick = false,
  closeOnEscape = true,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && closeOnEscape) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, closeOnEscape]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const contentClasses = isFullscreen
    ? "w-full h-full"
    : "relative w-full min-w-0 max-w-[min(100%,42rem)] rounded-2xl bg-white dark:bg-[#080D1D] border border-[#C5C5D4]/60 dark:border-[#2D3A54] text-[#131B2E] dark:text-[#DEE1F9] shadow-[0_12px_40px_rgba(0,0,0,0.18)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)] transition-all transform scale-100 animate-in fade-in zoom-in-95 duration-150";

  return createPortal(
    <div className="fixed inset-0 z-[999999] flex items-center justify-center overflow-x-hidden overflow-y-auto p-4 modal">
      {!isFullscreen && (
        <div
          className="fixed inset-0 h-full w-full bg-[#283044]/40 dark:bg-[#0B1020]/75 backdrop-blur-sm transition-opacity animate-in fade-in duration-150"
          onClick={closeOnOutsideClick ? onClose : undefined}
        />
      )}

      <div
        ref={modalRef}
        className={`${contentClasses} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-50 flex h-9 w-9 items-center justify-center rounded-lg border border-[#C5C5D4]/20 bg-[#EAEDFF] text-[#757683] transition-colors duration-150 hover:bg-[#E2E7FF] hover:text-[#131B2E] dark:border-[#2D3A54] dark:bg-[#25293A] dark:text-[#C5C5D6] dark:hover:bg-[#2F3446] dark:hover:text-[#DEE1F9]"
            aria-label="Close modal"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M6.04289 16.5413C5.65237 16.9318 5.65237 17.565 6.04289 17.9555C6.43342 18.346 7.06658 18.346 7.45711 17.9555L11.9987 13.4139L16.5408 17.956C16.9313 18.3466 17.5645 18.3466 17.955 17.956C18.3455 17.5655 18.3455 16.9323 17.955 16.5418L13.4129 11.9997L17.955 7.4576C18.3455 7.06707 18.3455 6.43391 17.955 6.04338C17.5645 5.65286 16.9313 5.65286 16.5408 6.04338L11.9987 10.5855L7.45711 6.0439C7.06658 5.65338 6.43342 5.65338 6.04289 6.0439C5.65237 6.43442 5.65237 7.06759 6.04289 7.45811L10.5845 11.9997L6.04289 16.5413Z"
                fill="currentColor"
              />
            </svg>
          </button>
        )}

        {/* `contents` keeps flex height chains intact when parent is a flex column modal */}
        <div
          className={
            showCloseButton && !isFullscreen
              ? ""
              : "contents"
          }
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
