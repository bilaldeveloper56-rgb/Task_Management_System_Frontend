import React from "react";
import { FolderOpen } from "lucide-react";

export const EmptyState = ({
  title = "No data found",
  description = "Get started by creating a new item.",
  icon: Icon = FolderOpen,
  actionButton,
  className = "",
}) => {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-sm ${className}`}>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-bold text-slate-800 mb-1">{title}</h3>
      <p className="text-xs font-semibold text-slate-400 max-w-sm mb-6 leading-normal">
        {description}
      </p>
      {actionButton}
    </div>
  );
};

export default EmptyState;
