import React, { useId } from 'react';

// Every labelled field gets an id so clicking the label focuses it and screen readers announce it.
function useFieldId(id?: string) {
  const generated = useId();
  return id ?? generated;
}

const fieldClasses =
  'border border-gray-300 bg-white rounded-md px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition-colors duration-150 focus:outline-none focus:ring-1 focus:ring-brand-900 focus:border-brand-900';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}
export function Input({ label, className = '', id: idProp, ...props }: InputProps) {
  const id = useFieldId(idProp);
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <label htmlFor={id} className="text-sm font-medium text-gray-700">{label}</label>}
      <input id={id} className={`${fieldClasses} w-full ${className}`} {...props} />
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}
export function Select({ label, className = '', id: idProp, children, ...props }: SelectProps) {
  const id = useFieldId(idProp);
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <label htmlFor={id} className="text-sm font-medium text-gray-700">{label}</label>}
      <select id={id} className={`${fieldClasses} w-full ${className}`} {...props}>
        {children}
      </select>
    </div>
  );
}

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}
export function TextArea({ label, className = '', id: idProp, ...props }: TextAreaProps) {
  const id = useFieldId(idProp);
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && <label htmlFor={id} className="text-sm font-medium text-gray-700">{label}</label>}
      <textarea id={id} className={`${fieldClasses} w-full ${className}`} {...props} />
    </div>
  );
}
