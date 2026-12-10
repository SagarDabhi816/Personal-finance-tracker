import { useField } from "formik";
import SelectInput, { SelectOption } from "../SelectInput";

interface FormikSelectProps {
  name: string;
  label: React.ReactNode;
  options: SelectOption[];
  isMulti?: boolean;
  placeholder?: string;
  asterisk?: boolean;
  disabled?: boolean;
  hint?: string;
  className?: string;
  triggerClassName?: string;
  labelClassName?: string;
  tooltipDescription?: string;
  tooltipExamples?: string[];
}

const FormikSelect = ({
  name,
  label,
  options,
  isMulti = false,
  placeholder,
  className,
  asterisk,
  disabled = false,
  hint,
  triggerClassName,
  labelClassName,
  tooltipDescription,
  tooltipExamples,
}: FormikSelectProps) => {
  const [field, meta, helpers] = useField(name);

  const hasError = meta.touched && !!meta.error;

  return (
    <div className="w-full min-w-0">
      <div className="w-full min-w-0">
        <SelectInput
          label={label}
          options={options}
          value={field.value}
          className={className}
          onChange={(value) => helpers.setValue(value)}
          placeholder={placeholder}
          error={hasError}
          disabled={disabled}
          multi={isMulti}
          asterisk={asterisk}
          hint={hasError ? meta.error : hint}
          triggerClassName={triggerClassName}
          labelClassName={labelClassName}
          tooltipDescription={tooltipDescription}
          tooltipExamples={tooltipExamples}
        />
      </div>
    </div>
  );
};

export default FormikSelect;
