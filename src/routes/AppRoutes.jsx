import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";
import AuthLayout from "../layouts/AuthLayout";
import DashboardLayout from "../layouts/DashboardLayout";
import { TableSkeleton } from "../components/Skeleton";

// Guest Pages (Lazy Loaded)
const Login = lazy(() => import("../pages/Login"));
const Register = lazy(() => import("../pages/Register"));
const ForgotPassword = lazy(() => import("../pages/ForgotPassword"));
const ResetPassword = lazy(() => import("../pages/ResetPassword"));

// Protected Pages (Lazy Loaded)
const Dashboard = lazy(() => import("../pages/Dashboard"));
const Boards = lazy(() => import("../pages/Boards"));
const BoardDetails = lazy(() => import("../pages/BoardDetails"));
const Tasks = lazy(() => import("../pages/Tasks"));
const TaskDetails = lazy(() => import("../pages/TaskDetails"));
const Profile = lazy(() => import("../pages/Profile"));
const UsersAndTeams = lazy(() => import("../pages/UsersAndTeams"));

// Loading fallback component
const PageFallback = () => (
  <div className="flex h-full w-full items-center justify-center p-8">
    <div className="w-full max-w-4xl space-y-6">
      <div className="h-10 w-48 animate-pulse rounded bg-slate-200" />
      <TableSkeleton rows={4} />
    </div>
  </div>
);

export const AppRoutes = () => {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Guest Authentication Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        {/* Protected Workspaces Routes */}
        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/boards" element={<Boards />} />
          <Route path="/boards/:boardId" element={<BoardDetails />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/tasks/:taskId" element={<TaskDetails />} />
          <Route
            path="/users-teams"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <UsersAndTeams />
              </RoleRoute>
            }
          />
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
