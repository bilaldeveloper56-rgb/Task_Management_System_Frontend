import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

export const AuthLayout = () => {
  const { isAuthenticated, loading } = useSelector((state) => state.auth);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  // Redirect to Dashboard if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left side: branding/welcome (visible on desktop) */}
      <div className="hidden w-1/2 flex-col justify-between bg-blue-600 p-12 text-white lg:flex">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-600 font-bold">
            P
          </div>
          <span className="text-lg font-bold tracking-tight">ProFlow</span>
        </div>
        
        <div className="space-y-4">
          <h2 className="text-4xl font-extrabold leading-tight">
            Streamline your team's workflow and deliver faster.
          </h2>
          <p className="text-blue-100 font-medium max-w-md">
            Manage boards, assign tasks, track due dates, and collaborate in real-time with our modern project management tool.
          </p>
        </div>

        <div className="text-xs font-semibold text-blue-200">
          © {new Date().getFullYear()} ProFlow Inc. All rights reserved.
        </div>
      </div>

      {/* Right side: form input card */}
      <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex flex-col items-center justify-center lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white font-extrabold text-xl shadow-lg shadow-blue-200">
              P
            </div>
            <span className="mt-2 text-xl font-extrabold text-slate-900">ProFlow</span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-100/50">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
