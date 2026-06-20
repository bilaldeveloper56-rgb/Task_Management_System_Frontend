import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  LayoutDashboard,
  KanbanSquare,
  CheckSquare,
  User,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Trash2,
  Check,
  Users,
} from "lucide-react";
import { logout } from "../redux/authSlice";
import {
  fetchNotifications,
  markRead,
  markAllRead,
  removeNotification,
} from "../redux/notificationSlice";
import { useSocket } from "../hooks/useSocket";
import { formatDistanceToNow } from "date-fns";

// Cloudinary image optimization utility
const optimizeCloudinaryUrl = (url, width = 80) => {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("res.cloudinary.com")) return url;
  return url.replace("/image/upload/", `/image/upload/w_${width},c_scale,f_auto,q_auto/`);
};

export const DashboardLayout = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

  const { user } = useSelector((state) => state.auth);
  const { notifications, unreadCount } = useSelector((state) => state.notifications);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotifDropdownOpen, setIsNotifDropdownOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Initialize socket client connection
  const socket = useSocket();

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/") return "Dashboard Overview";
    if (path.startsWith("/boards")) return "Boards & Projects";
    if (path.startsWith("/tasks")) return "Task Hub";
    if (path === "/profile") return "User Profile";
    return "Project Workspace";
  };

  const menuItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Boards", path: "/boards", icon: KanbanSquare },
    { name: "My Tasks", path: "/tasks", icon: CheckSquare },
    ...(user?.role === "admin"
      ? [{ name: "Users & Teams", path: "/users-teams", icon: Users }]
      : []),
    { name: "Profile", path: "/profile", icon: User },
  ];

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 antialiased overflow-hidden">
      {/* ================= SIDEBAR ================= */}
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 border-r border-slate-200 bg-white md:flex md:flex-col">
        {/* Brand */}
        <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold shadow-md shadow-blue-200">
            P
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            ProFlow<span className="text-blue-600">.</span>
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-4 py-6 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path);

            return (
              <button
                key={item.name}
                onClick={() => {
                  navigate(item.path);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                {item.name}
              </button>
            );
          })}
        </nav>

        {/* Footer info / Profile overview */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="relative h-10 w-10 overflow-hidden rounded-full border border-slate-200 bg-white">
              {user?.avatar?.url ? (
                <img
                  src={optimizeCloudinaryUrl(user.avatar.url, 80)}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-blue-50 text-sm font-semibold text-blue-600">
                  {user?.name?.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">{user?.name}</p>
              <p className="truncate text-[10px] font-semibold uppercase text-slate-400">
                {user?.role?.replace("_", " ")}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600 transition-colors"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed bottom-0 top-0 left-0 z-50 flex w-72 flex-col bg-white border-r border-slate-200 transition-transform duration-300 md:hidden ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white font-bold">
              P
            </div>
            <span className="text-lg font-bold text-slate-900">ProFlow</span>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-4 py-6 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path);

            return (
              <button
                key={item.name}
                onClick={() => {
                  navigate(item.path);
                  setIsMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="h-10 w-10 overflow-hidden rounded-full border border-slate-200 bg-white">
              {user?.avatar?.url ? (
                <img
                  src={optimizeCloudinaryUrl(user.avatar.url, 80)}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-blue-50 text-sm font-semibold text-blue-600">
                  {user?.name?.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">{user?.name}</p>
              <p className="truncate text-[10px] font-semibold uppercase text-slate-400">
                {user?.role?.replace("_", " ")}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ================= MAIN AREA ================= */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs font-semibold text-slate-400 md:flex">
              <span>Workspace</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-slate-800 font-bold">{getPageTitle()}</span>
            </div>
            <h1 className="text-base font-bold text-slate-900 md:hidden">
              {getPageTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Real-time Indicator */}
            <div className="flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-100 px-2.5 py-1 text-[11px] font-semibold">
              <span className={`h-2 w-2 rounded-full ${socket ? "bg-emerald-500 animate-pulse" : "bg-rose-400"}`} />
              <span className="text-slate-500 hidden sm:inline">{socket ? "Live Sync" : "Connecting..."}</span>
            </div>

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setIsNotifDropdownOpen(!isNotifDropdownOpen)}
                className={`relative rounded-xl border p-2.5 text-slate-500 transition-all hover:bg-slate-50 hover:text-slate-800 ${
                  isNotifDropdownOpen ? "bg-slate-100 border-slate-300" : "bg-white border-slate-200"
                }`}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white ring-4 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Panel */}
              {isNotifDropdownOpen && (
                <div className="absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white py-2 shadow-xl shadow-slate-200/50">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2">
                    <span className="text-xs font-bold text-slate-900">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => dispatch(markAllRead())}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                        <Bell className="mb-2 h-8 w-8 text-slate-200" />
                        <p className="text-xs font-semibold text-slate-400">All caught up!</p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif._id}
                          className={`flex items-start gap-3 border-b border-slate-50 px-4 py-3 transition-colors hover:bg-slate-50/70 ${
                            !notif.isRead ? "bg-blue-50/20" : ""
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-slate-700">{notif.message}</p>
                            <span className="text-[10px] font-bold text-slate-400 mt-1 block">
                              {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {!notif.isRead && (
                              <button
                                onClick={() => dispatch(markRead(notif._id))}
                                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-blue-600"
                                title="Mark read"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              onClick={() => dispatch(removeNotification(notif._id))}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
                              title="Delete"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1 pr-3 hover:bg-slate-50"
              >
                <div className="h-8 w-8 overflow-hidden rounded-lg bg-blue-50">
                  {user?.avatar?.url ? (
                    <img
                      src={optimizeCloudinaryUrl(user.avatar.url, 80)}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-blue-600">
                      {user?.name?.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <span className="hidden text-xs font-bold text-slate-700 sm:inline">
                  {user?.name?.split(" ")[0]}
                </span>
              </button>

              {isProfileDropdownOpen && (
                <div className="absolute right-0 mt-2.5 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl shadow-slate-200/50">
                  <div className="border-b border-slate-100 px-4 py-2">
                    <p className="truncate text-xs font-bold text-slate-900">{user?.name}</p>
                    <p className="truncate text-[10px] font-semibold text-slate-400 uppercase">
                      {user?.role?.replace("_", " ")}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      navigate("/profile");
                      setIsProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center px-4 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    My Profile
                  </button>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto px-4 py-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
