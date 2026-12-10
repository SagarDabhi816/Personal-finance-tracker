import { useField } from "formik";
import Switch from "../input/Switch";

interface FormikSwitchProps {
  name: string;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

/** Formik-bound switch row with label + optional helper text. */
export default function FormikSwitch({
  name,
  label,
  description,
  disabled,
  className = "",
}: FormikSwitchProps) {
  const [field, , helpers] = useField<boolean>({ name, type: "checkbox" });

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-xl border border-[#E8EAF0]/90 bg-gradient-to-br from-white to-[#F8F9FB] px-3.5 py-3 dark:border-white/[0.08] dark:from-[#111726] dark:to-[#0C1018] ${className}`}
    >
      <div className="min-w-0">
        <p className="text-xs font-bold text-[#18181B] dark:text-white">
          {label}
        </p>
        {description ? (
          <p className="mt-0.5 text-[11px] leading-snug text-[#6B7280] dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      <Switch
        checked={Boolean(field.value)}
        disabled={disabled}
        aria-label={label}
        onChange={(next) => {
          void helpers.setValue(next);
          void helpers.setTouched(true, false);
        }}
      />
    </div>
  );
}
