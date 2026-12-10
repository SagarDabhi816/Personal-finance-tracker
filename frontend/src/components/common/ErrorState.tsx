import { AlertCircle } from "lucide-react";
import Button from "../ui/button/Button";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export default function ErrorState({
  title = "Something went wrong",
  description = "We could not load this information. Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-400/20 dark:bg-rose-500/5">
      <AlertCircle className="mb-3 h-8 w-8 text-rose-500" aria-hidden="true" />
      <h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>
      {onRetry && (
        <Button className="mt-4" variant="danger" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
