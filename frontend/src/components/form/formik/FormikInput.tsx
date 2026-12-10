import { useField } from "formik";
import InputWithLabel from "../input/InputWithLabel";
import {
  applyInputMask,
  INPUT_MASK_MAX_LENGTH,
  type InputMaskPreset,
} from "../../../utils/inputMasks";

interface FormikInputProps {
  name: string;
  label: React.ReactNode;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  asterisk?: boolean;
  /** Soft counter label; also used as hard maxLength when maxLength is omitted */
  showLimit?: number;
  maxLength?: number;
  minLength?: number;
  /** HTML min for number inputs (also clamps on change/blur) */
  min?: number | string;
  /** HTML max for number inputs (also clamps on change/blur) */
  max?: number | string;
  step?: number | string;
  onlyAlphabets?: boolean;
  allowDashUnderscore?: boolean;
  /** Restrict input to digits 0-9 */
  digitsOnly?: boolean;
  /** Force uppercase as the user types */
  uppercase?: boolean;
  /** Character-class mask preset (mobile / pan / gst / roleCode) */
  mask?: InputMaskPreset;
  tooltipDescription?: string;
  tooltipExamples?: string[];
  className?: string;
  inputClassName?: string;
  labelClassName?: string;
}

function clampNumberString(
  raw: string,
  min?: number | string,
  max?: number | string,
): string {
  if (raw.trim() === "") return raw;
  const n = Number(raw);
  if (Number.isNaN(n)) return raw;
  let next = n;
  if (min != null && min !== "" && next < Number(min)) next = Number(min);
  if (max != null && max !== "" && next > Number(max)) next = Number(max);
  return String(next);
}

const FormikInput = ({
  name,
  label,
  type,
  placeholder,
  disabled,
  required,
  asterisk,
  showLimit,
  maxLength,
  minLength,
  min,
  max,
  step,
  onlyAlphabets,
  allowDashUnderscore,
  digitsOnly,
  uppercase,
  mask,
  tooltipDescription,
  tooltipExamples,
  className,
  inputClassName,
  labelClassName,
}: FormikInputProps) => {
  const [field, meta, helpers] = useField(name);

  const showError = Boolean(meta.touched && meta.error);
  const maskMax = mask ? INPUT_MASK_MAX_LENGTH[mask] : undefined;
  const resolvedMaxLength = maxLength ?? showLimit ?? maskMax;

  return (
    <InputWithLabel
      {...field}
      onChange={(e) => {
        let value = e.target.value;
        if (mask) {
          value = applyInputMask(value, mask);
        } else {
          if (uppercase) value = value.toUpperCase();
          if (digitsOnly) value = value.replace(/\D/g, "");
        }
        if (resolvedMaxLength != null && value.length > resolvedMaxLength) {
          value = value.slice(0, resolvedMaxLength);
        }
        if (type === "number" && value !== "") {
          value = clampNumberString(value, min, max);
        }
        helpers.setValue(type === "number" && value !== "" ? Number(value) : value);
        helpers.setTouched(true, false);
      }}
      onBlur={(e) => {
        if (type === "number") {
          const clamped = clampNumberString(e.target.value, min, max);
          if (clamped !== "" && clamped !== e.target.value) {
            helpers.setValue(Number(clamped));
          } else if (clamped === "" && min != null && min !== "") {
            helpers.setValue(Number(min));
          }
        }
        field.onBlur(e);
        void helpers.setTouched(true);
      }}
      type={type}
      label={label}
      required={required}
      placeholder={placeholder}
      disabled={disabled}
      error={showError}
      asterisk={asterisk}
      showLimit={showLimit}
      maxLength={resolvedMaxLength}
      minLength={minLength}
      min={min != null ? String(min) : undefined}
      max={max != null ? String(max) : undefined}
      step={step != null ? Number(step) : undefined}
      allowDashUnderscore={allowDashUnderscore}
      onlyAlphabets={onlyAlphabets}
      digitsOnly={digitsOnly || mask === "mobile"}
      uppercase={uppercase || mask === "pan" || mask === "gst" || mask === "roleCode"}
      mask={mask}
      hint={showError ? meta.error : undefined}
      tooltipDescription={tooltipDescription}
      tooltipExamples={tooltipExamples}
      className={className}
      inputClassName={inputClassName}
      labelClassName={labelClassName}
    />
  );
};

export default FormikInput;
