import { forwardRef, useImperativeHandle, useRef } from "react";
import { useField } from "formik";
import ReactQuill from "react-quill-new";
import type ReactQuillType from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import "./FormikQuillEditor.css";

export type FormikQuillEditorHandle = {
  /** Latest HTML from the Quill document (falls back to Formik field value). */
  getHtml: () => string;
};

interface FormikQuillEditorProps {
  name: string;
  label?: string;
  description?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Merged onto the Quill border container (e.g. scoped typography modifiers). */
  containerClassName?: string;
}

const QUILL_MODULES = {
  toolbar: [
    ["bold", "italic", "underline"],
    [{ color: ["#18181b", "#ffffff", "#d4af37", "#2ebd85", "#ef4444", "#3b82f6", "#f59e0b"] }],
    ["clean"],
  ],
};

const QUILL_FORMATS = ["bold", "italic", "underline", "color"];

const FormikQuillEditor = forwardRef<
  FormikQuillEditorHandle,
  FormikQuillEditorProps
>(function FormikQuillEditor(
  {
    name,
    label,
    description,
    placeholder = "Write your announcement here...",
    disabled = false,
    className = "",
    containerClassName = "",
  },
  ref,
) {
  const [field, meta, helpers] = useField<string>(name);
  const quillRef = useRef<ReactQuillType | null>(null);
  const showError = Boolean(meta.touched && meta.error);

  useImperativeHandle(
    ref,
    () => ({
      getHtml: () => {
        const editor = quillRef.current?.getEditor();
        if (editor?.root) {
          return editor.root.innerHTML;
        }
        return field.value || "";
      },
    }),
    [field.value],
  );

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-bold text-[#18181B] dark:text-white">
          {label}
        </label>
      )}
      {description && (
        <p className="text-[11px] leading-snug text-[#6B7280] dark:text-slate-400">
          {description}
        </p>
      )}

      <div
        className={`quill-custom-container rounded-xl border overflow-hidden transition-colors ${
          showError
            ? "border-red-500 ring-1 ring-red-500/20"
            : "border-[#E8EAF0] dark:border-white/[0.08]"
        } ${disabled ? "opacity-60 pointer-events-none bg-slate-50 dark:bg-slate-900/50" : "bg-white dark:bg-[#111726]"} ${containerClassName}`.trim()}
      >
        <ReactQuill
          ref={quillRef}
          theme="snow"
          value={field.value || ""}
          onChange={(content) => {
            helpers.setValue(content);
            helpers.setTouched(true, false);
          }}
          onBlur={() => {
            helpers.setTouched(true);
          }}
          readOnly={disabled}
          placeholder={placeholder}
          modules={QUILL_MODULES}
          formats={QUILL_FORMATS}
        />
      </div>

      {showError && (
        <p className="text-[11px] font-medium text-red-500 dark:text-red-400 mt-1">
          {meta.error}
        </p>
      )}
    </div>
  );
});

export default FormikQuillEditor;
