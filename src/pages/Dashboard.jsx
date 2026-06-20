import { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  Users,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Calendar,
  Activity,
  UserCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import * as api from "../api/api";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { formatDistanceToNow, format } from "date-fns";

export const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);

  const [stats, setStats] = useState(null);
  const [overdue, setOverdue] = useState([]);
  const [activities, setActivities] = useState([]);
  const [boards, setBoards] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [
          statsRes,
          overdueRes,
          activitiesRes,
          boardsRes,
          tasksRes,
        ] = await Promise.all([
          api.getDashboardStats(),
          api.getOverdueTasks(),
          api.getRecentActivities(),
          api.getAllBoards().catch(() => ({ data: [] })),
          api.queryTasks({ limit: 20 }).catch(() => ({ data: [] })),
        ]);

        setStats(statsRes.data);
        setOverdue(overdueRes.data);
        setActivities(activitiesRes.data);
        setBoards(boardsRes.data || []);
        setTasks(tasksRes.data || []);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
        toast.error("Failed to load some dashboard metrics");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Common stats variables and arrays memoized to optimize renders
  const {
    totalBoards,
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueCount,
  } = useMemo(() => {
    const tBoards = boards.length;
    const tTasks = tasks.length;
    const compTasks = tasks.filter((t) => t.status === "done").length;
    const pendTasks = tasks.filter((t) => t.status !== "done").length;
    const overCount = overdue.length;

    return {
      totalBoards: tBoards,
      totalTasks: tTasks,
      completedTasks: compTasks,
      pendingTasks: pendTasks,
      overdueCount: overCount,
    };
  }, [boards, tasks, overdue]);

  // Pie chart data: Status
  const statusData = useMemo(
    () =>
      [
        {
          name: "To Do",
          value: stats?.taskStatus?.todo || 0,
          color: "#94a3b8",
        },
        {
          name: "In Progress",
          value: stats?.taskStatus?.inProgress || 0,
          color: "#3b82f6",
        },
        {
          name: "Review",
          value: stats?.taskStatus?.review || 0,
          color: "#f59e0b",
        },
        {
          name: "Completed",
          value: stats?.taskStatus?.done || 0,
          color: "#10b981",
        },
      ].filter((d) => d.value > 0),
    [stats],
  );

  // Bar chart data: Priorities
  const priorityData = useMemo(
    () => [
      { name: "Low", Count: stats?.taskPriority?.low || 0, color: "#64748b" },
      { name: "Medium", Count: stats?.taskPriority?.medium || 0, color: "#3b82f6" },
      { name: "High", Count: stats?.taskPriority?.high || 0, color: "#f97316" },
      { name: "Critical", Count: stats?.taskPriority?.critical || 0, color: "#f43f5e" },
    ],
    [stats?.taskPriority],
  );

  // Board progress data (completions per board)
  const boardProgressData = useMemo(
    () =>
      boards.map((b) => {
        const boardTasks = tasks.filter(
          (t) => t.boardId === b._id || t.boardId?._id === b._id,
        );
        const total = boardTasks.length;
        const done = boardTasks.filter((t) => t.status === "done").length;
        return {
          name: b.title.slice(0, 12),
          Completed: done,
          Total: total,
        };
      }),
    [boards, tasks],
  );

  const upcomingDeadlines = useMemo(() => {
    return tasks
      .filter(
        (t) =>
          t.dueDate && t.status !== "done" && new Date(t.dueDate) >= new Date(),
      )
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);
  }, [tasks]);

  // Role check logic
  const isAdmin = user.role === "admin";
  const isManager = user.role === "project_manager";
  const isMember = user.role === "team_member";

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl bg-white border border-slate-200 p-6"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-white border border-slate-200" />
          <div className="h-80 animate-pulse rounded-2xl bg-white border border-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <div className="flex flex-col gap-2 rounded-2xl bg-white border border-slate-200 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Welcome back, {user.name}! 👋
          </h2>
          <p className="text-xs font-semibold text-slate-400">
            Here is a snapshot of your workspace analytics.
          </p>
        </div>
        <div className="mt-2 sm:mt-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 border border-blue-200">
            Role: {user.role?.replace("_", " ").toUpperCase()}
          </span>
        </div>
      </div>

      {/* ================= STATS WIDGETS ================= */}
      {/* ADMIN STATS */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Total Boards
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.totalBoards || totalBoards}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-600">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Total Tasks
              </span>
              <h3 className="text-xl font-bold text-slate-800">{stats?.totalTasks || totalTasks}</h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Total Users
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.totalUsers || 0}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Project Managers
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.totalProjectManagers || 0}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Team Members
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.totalTeamMembers || 0}
              </h3>
            </div>
          </div>
        </div>
      )}

      {/* PROJECT MANAGER STATS */}
      {isManager && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Assigned Boards
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.totalBoards || totalBoards}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Team Members
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.teamMembersCount || 0}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Completed Tasks
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.completedTasks || completedTasks}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Pending Tasks
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.pendingTasks || pendingTasks}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Overdue Tasks
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.overdueTasks || overdueCount}
              </h3>
            </div>
          </div>
        </div>
      )}

      {/* TEAM MEMBER STATS */}
      {isMember && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                My Assigned Tasks
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.totalTasks || 0}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Completed By Me
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.completedTasks || 0}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Pending Tasks
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.pendingTasks || 0}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                Upcoming Deadlines
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.upcomingDeadlinesCount || 0}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">
                My Overdue Tasks
              </span>
              <h3 className="text-xl font-bold text-slate-800">
                {stats?.overdueTasks || 0}
              </h3>
            </div>
          </div>
        </div>
      )}

      {/* ================= CHARTS AND TIMELINES ================= */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Chart 1: Task Status Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              Task Status Distribution
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Real-time status
            </span>
          </div>
          <div className="h-64">
            {statusData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs font-semibold text-slate-400">
                No active tasks found to compile status charts.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    iconType="circle"
                    wrapperStyle={{ fontSize: "12px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Task Priorities */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-800">
              Task Priorities
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ left: -20, right: 10 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="Count" radius={[6, 6, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Additional Chart/Table depending on roles */}
        {/* Board Progress (For Admin/Manager) / Assigned Task List (For Team Member) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4">
            {isAdmin || isManager
              ? "Board Progress Overview"
              : "My Pending Tasks"}
          </h3>
          {isAdmin || isManager ? (
            <div className="h-64">
              {boardProgressData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs font-semibold text-slate-400">
                  No active boards found to compile progress.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={boardProgressData}
                    margin={{ left: -20, right: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="name"
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: "12px" }}
                    />
                    <Bar
                      dataKey="Completed"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar dataKey="Total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {tasks.filter((t) => t.status !== "done").length === 0 ? (
                <div className="py-12 text-center text-xs font-semibold text-slate-400">
                  You don't have any pending tasks. Awesome job! 🎉
                </div>
              ) : (
                tasks
                  .filter((t) => t.status !== "done")
                  .map((task) => (
                    <div
                      key={task._id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">
                          {task.title}
                        </h4>
                        <span className="text-[10px] font-bold text-slate-400 block mt-0.5">
                          Due:{" "}
                          {task.dueDate
                            ? format(new Date(task.dueDate), "PP")
                            : "No due date"}
                        </span>
                      </div>
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-700 capitalize border border-blue-200">
                        {task.status.replace("_", " ")}
                      </span>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines / Overdue Tasks */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4">
            {isAdmin || isManager
              ? "Overdue Tasks Alert"
              : "Upcoming Deadlines"}
          </h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {isAdmin || isManager ? (
              overdue.length === 0 ? (
                <div className="py-12 text-center text-xs font-semibold text-slate-400">
                  No overdue tasks. All projects are on track!
                </div>
              ) : (
                overdue.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/20 p-3"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        {task.title}
                      </h4>
                      <span className="text-[10px] font-bold text-rose-500 block mt-0.5">
                        Overdue since:{" "}
                        {task.dueDate
                          ? format(new Date(task.dueDate), "PP")
                          : "Unknown"}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">
                      Assigned: {task.assignedTo?.name || "Unassigned"}
                    </span>
                  </div>
                ))
              )
            ) : upcomingDeadlines.length === 0 ? (
              <div className="py-12 text-center text-xs font-semibold text-slate-400">
                No upcoming deadlines. Relax!
              </div>
            ) : (
              upcomingDeadlines.map((task) => (
                <div
                  key={task._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">
                      {task.title}
                    </h4>
                    <span className="text-[10px] font-bold text-slate-400 block mt-0.5">
                      Due:{" "}
                      {task.dueDate
                        ? format(new Date(task.dueDate), "PP")
                        : "No due date"}
                    </span>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-700 capitalize border border-amber-200">
                    {task.priority}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Activity Log Feed (Admin & Manager) */}
      {(isAdmin || isManager) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              Recent Workspace Activities
            </h3>
            <Activity className="h-4 w-4 text-slate-400" />
          </div>
          <div className="space-y-4 max-h-60 overflow-y-auto">
            {activities.length === 0 ? (
              <p className="py-8 text-center text-xs font-semibold text-slate-400">
                No recent activity logged.
              </p>
            ) : (
              activities.map((act) => (
                <div key={act._id} className="flex gap-3 text-xs">
                  <div className="h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 flex font-bold">
                    {act.performedBy?.name?.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800">
                      <span className="font-bold text-slate-900">
                        {act.performedBy?.name || "Someone"}
                      </span>{" "}
                      performed action{" "}
                      <span className="font-bold text-blue-600">
                        {act.action.replace(/_/g, " ")}
                      </span>
                    </p>
                    <span className="text-[10px] font-bold text-slate-400 block mt-0.5">
                      {formatDistanceToNow(new Date(act.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
