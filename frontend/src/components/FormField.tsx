import type { InputHTMLAttributes } from 'react';
import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  registration: UseFormRegisterReturn;
  error?: FieldError;
}

export default function FormField({
  label,
  registration,
  error,
  className,
  ...inputProps
}: FormFieldProps) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <input
        {...registration}
        {...inputProps}
        className={
          className ??
          `app-input ${error ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : ''}`
        }
      />
      {error && <p className="mt-1 text-xs text-red-600">{error.message}</p>}
    </div>
  );
}
