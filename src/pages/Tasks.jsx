import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Calendar,
  Layers,
  ArrowLeft,
  ArrowRight,
  Eye,
  CheckCircle,
} from "lucide-react";
import { fetchAllUserTasks } from "../redux/taskSlice";
import Button from "../components/Button";
import Select from "../components/Select";
import EmptyState from "../components/EmptyState";
import { format } from "date-fns";
import {
  TASK_STATUS,
  TASK_STATUS_LABELS,
  TASK_STATUS_COLORS,
  TASK_PRIORITY,
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_COLORS,
} from "../constants";

export const Tasks = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { allUserTasks, totalPages, currentPage, loading } = useSelector((state) => state.tasks);
  const { user } = useSelector((state) => state.auth);

  // States for query parameters
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [onlyMyTasks, setOnlyMyTasks] = useState(true);
  const [page, setPage] = useState(1);
  const limit = 10;

  // Debounce effect for task search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [keyword]);

  const loadTasks = () => {
    const params = {
      page,
      limit,
      keyword: debouncedKeyword || undefined,
      status: status || undefined,
      priority: priority || undefined,
      assignedTo: onlyMyTasks ? user._id : undefined,
    };
    dispatch(fetchAllUserTasks(params));
  };

  useEffect(() => {
    loadTasks();
  }, [dispatch, page, status, priority, onlyMyTasks, debouncedKeyword]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setDebouncedKeyword(keyword);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 font-display">Task Workspace</h2>
        <p className="text-xs font-semibold text-slate-400">
          Query, filter, and track all tasks assigned to you or the team.
        </p>
      </div>

      {/* Filters & Search Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute top-3.5 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search tasks by title..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
            />
          </div>
          <Button type="submit" className="text-xs px-5">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-50">
          <div className="flex flex-wrap items-center gap-3">
            {/* Status select */}
            <div className="w-40">
              <Select
                placeholder="All Statuses"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                options={Object.values(TASK_STATUS).map((s) => ({
                  value: s,
                  label: TASK_STATUS_LABELS[s],
                }))}
              />
            </div>

            {/* Priority select */}
            <div className="w-40">
              <Select
                placeholder="All Priorities"
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  setPage(1);
                }}
                options={Object.values(TASK_PRIORITY).map((p) => ({
                  value: p,
                  label: TASK_PRIORITY_LABELS[p],
                }))}
              />
            </div>
          </div>

          {/* Toggle Assignment check */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyMyTasks}
                onChange={(e) => {
                  setOnlyMyTasks(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs font-bold text-slate-600">Show Only My Tasks</span>
            </label>
          </div>
        </div>
      </div>

      {/* Task List Grid / Table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-16 animate-pulse rounded-xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : allUserTasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="Try adjusting your search filters or create a new task inside a project board."
        />
      ) : (
        <div className="space-y-4">
          {/* Table Container */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs font-semibold text-slate-500">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Task Name</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Priority</th>
                    <th className="px-6 py-4">Due Date</th>
                    <th className="px-6 py-4">Project Board</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allUserTasks.map((task) => (
                    <tr key={task._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-800">{task.title}</td>
                      <td className="px-6 py-4">
                        <span className={`rounded px-2 py-0.5 text-[10px] font-bold capitalize ${TASK_STATUS_COLORS[task.status]}`}>
                          {TASK_STATUS_LABELS[task.status]}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${TASK_PRIORITY_COLORS[task.priority]}`}>
                          {TASK_PRIORITY_LABELS[task.priority]}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-slate-400" />
                          <span>{task.dueDate ? format(new Date(task.dueDate), "PP") : "No due date"}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-400 font-medium">
                        {task.boardId?.title || "Project Board"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => navigate(`/tasks/${task._id}`)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm">
              <span className="text-xs font-bold text-slate-400">
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-2 text-xs"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-2 text-xs"
                >
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Tasks;
