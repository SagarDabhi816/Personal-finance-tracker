import Select from "./Select";

export interface SelectOption {
  label: string;
  value: string;
}

interface SelectInputProps {
  label?: React.ReactNode;
  options: SelectOption[];
  value?: string | string[];
  defaultValue?: string | string[];
  onChange?: (value: string | string[]) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  success?: boolean;
  hint?: string;
  multi?: boolean;
  asterisk?: boolean;
  className?: string;
  triggerClassName?: string;
  labelClassName?: string;
  tooltipDescription?: string;
  tooltipExamples?: string[];

}

const SelectInput = ({
  label,
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Select...",
  required = false,
  disabled = false,
  error = false,
  success = false,
  hint,
  multi = false,
  className,
  triggerClassName,
  labelClassName,
  asterisk,
  tooltipDescription,
  tooltipExamples
}: SelectInputProps) => {
  return (
    <Select
      label={label}
      options={options}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      asterisk={asterisk}
      placeholder={placeholder}
      required={required}
      disabled={disabled}
      error={error}
      success={success}
      hint={hint}
      multi={multi}
      className={className}
      triggerClassName={triggerClassName}
      labelClassName={labelClassName}


       tooltipDescription={tooltipDescription}
          tooltipExamples={tooltipExamples}
    />
  );
};

export default SelectInput;
