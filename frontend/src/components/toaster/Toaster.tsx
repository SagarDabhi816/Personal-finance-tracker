import { FC } from "react";
import { createPortal } from "react-dom";
import { toast, ToastContainer, ToastOptions } from "react-toastify";
// @ts-ignore
import "react-toastify/dist/ReactToastify.css";
import { useTheme } from "../../context/ThemeContext";
// @ts-ignore
import "./Toaster.css";

interface ToastProps {
  message: string;
  type?: "success" | "error" | "info" | "warning";
  options?: ToastOptions;
}

/** Single app-wide toast host — mount only once (in App). Duplicate containers break autoClose. */
const ToastProvider: FC = () => {
  const { theme } = useTheme();

  return createPortal(
    <ToastContainer
      theme={theme}
      position="top-right"
      autoClose={3000}
      hideProgressBar={false}
      newestOnTop
      closeOnClick
      pauseOnHover
      pauseOnFocusLoss
      draggable
      limit={5}
      className="toaster-container"
    />,
    document.body,
  );
};

let blockOtherErrorToasts = false;

const setBlockOtherErrorToasts = (value: boolean) => {
  blockOtherErrorToasts = value;
};

const showToast = ({ message, type = "info", options = {} }: ToastProps) => {
  if (
    type === "error" &&
    blockOtherErrorToasts
  ) {
    return;
  }

  const toastOptions: ToastOptions = {
    position: "bottom-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    ...options,
  };

  switch (type) {
    case "success":
      toast.success(message, toastOptions);
      break;
    case "error":
      toast.error(message, toastOptions);
      break;
    case "warning":
      toast.warning(message, toastOptions);
      break;
    default:
      toast.info(message, toastOptions);
      break;
  }
};

export { showToast, ToastProvider, setBlockOtherErrorToasts };
