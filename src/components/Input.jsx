import React, { forwardRef } from "react";

export const Input = forwardRef(
  (
    {
      label,
      type = "text",
      name,
      error,
      className = "",
      placeholder,
      required = false,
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
        <input
          id={name}
          name={name}
          type={type}
          ref={ref}
          placeholder={placeholder}
          className={`w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 placeholder-slate-400 transition-all duration-200 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-100 ${
            error ? "border-rose-300 focus:border-rose-500 focus:ring-rose-50" : ""
          } ${className}`}
          {...props}
        />
        {error && <span className="text-xs font-bold text-rose-600">{error}</span>}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;
