interface ErrorAlertProps {
  message: string;
  className?: string;
}

export function ErrorAlert({ message, className = '' }: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className={`rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 ${className}`.trim()}
    >
      {message}
    </div>
  );
}
