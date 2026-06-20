import React from "react";

export const Skeleton = ({ className = "", ...props }) => {
  return <div className={`animate-pulse rounded bg-slate-200 ${className}`} {...props} />;
};

export const CardSkeleton = () => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-20 w-full" />
      <div className="flex justify-between items-center pt-2">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-6 w-6 rounded-full" />
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
    </div>
  );
};

export const TableSkeleton = ({ rows = 5 }) => {
  return (
    <div className="space-y-4 w-full">
      <div className="flex gap-4">
        <Skeleton className="h-10 w-1/4" />
        <Skeleton className="h-10 w-1/4" />
      </div>
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex gap-4">
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="h-4 w-1/5" />
        </div>
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="border-b border-slate-100 px-6 py-4 flex gap-4">
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-4 w-1/5" />
            <Skeleton className="h-4 w-1/5" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const BoardSkeleton = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-[70vh]">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div key={idx} className="bg-slate-100/50 rounded-2xl p-4 border border-slate-200/50 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-8 rounded-full" />
          </div>
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ))}
    </div>
  );
};

export default Skeleton;
