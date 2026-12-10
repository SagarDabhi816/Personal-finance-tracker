import React from "react";

interface ButtonGroupProps {
  onSubmit?: () => void;
  onReset?: () => void;
  submitLabel?: string;
  resetLabel?: string;
  submitClassName?: string;
  resetClassName?: string;
}

const ButtonGroup: React.FC<ButtonGroupProps> = ({
  onSubmit,
  onReset,
  submitLabel = "Submit",
  resetLabel = "Reset",
  submitClassName = "bg-[#0391A0] hover:bg-[#0391C9] text-white dark:text-white hover:text-white  font-medium py-2 px-4 rounded-l-full focus:outline-none",
  resetClassName = "bg-error-400 hover:bg-error-500 text-white dark:text-white hover:text-white  font-medium py-2 px-4 rounded-r-full focus:outline-none",
}) => {
  return (
    <div className="inline-flex">
      <button type="submit" className={submitClassName} onClick={onSubmit}>
        {submitLabel}
      </button>
      <button type="reset" className={resetClassName} onClick={onReset}>
        {resetLabel}
      </button>
    </div>
  );
};

export default ButtonGroup;
