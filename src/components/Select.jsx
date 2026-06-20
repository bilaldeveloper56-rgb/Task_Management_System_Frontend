import React, { forwardRef } from "react";

export const Select = forwardRef(
  (
    {
      label,
      name,
      options = [],
      error,
      className = "",
      required = false,
      placeholder,
      ...props
    },
    ref
  ) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={name} className="text-xs font-bold text-slate-700">
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
        )}
        <select
          id={name}
          name={name}
          ref={ref}
          className={`w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-100 ${
            error ? "border-rose-300 focus:border-rose-500 focus:ring-rose-50" : ""
          } ${className}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <span className="text-xs font-bold text-rose-600">{error}</span>}
      </div>
    );
  }
);

Select.displayName = "Select";

export default Select;
