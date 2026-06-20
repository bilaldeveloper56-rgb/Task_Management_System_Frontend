import { useState, useEffect, useCallback, useMemo, memo } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Users,
  Calendar,
  ArrowRight,
  FolderOpen,
  Paperclip,
  MessageSquare,
  Eye,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useForm } from "react-hook-form";
import { format, isToday, isBefore, parseISO } from "date-fns";
import {
  fetchSingleBoard,
  fetchBoardMembers,
  removeMember,
} from "../redux/boardSlice";
import {
  fetchBoardTasks,
  addTask,
  changeTaskStatus,
  optimisticUpdateTaskStatus,
} from "../redux/taskSlice";
import { fetchMyTeam } from "../redux/teamSlice";
import Button from "../components/Button";
import Input from "../components/Input";
import Select from "../components/Select";
import Modal from "../components/Modal";
import EmptyState from "../components/EmptyState";
import {
  TASK_STATUS,
  TASK_STATUS_LABELS,
  TASK_PRIORITY,
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_COLORS,
} from "../constants";

// Cloudinary image optimization utility
const optimizeCloudinaryUrl = (url, width = 80) => {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("res.cloudinary.com")) return url;
  return url.replace("/image/upload/", `/image/upload/w_${width},c_scale,f_auto,q_auto/`);
};

// Static helper to get due date badge
const getDeadlineBadge = (task) => {
  if (task.status === "done") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700 border border-emerald-200">
        Completed
      </span>
    );
  }
  if (!task.dueDate) {
    return null;
  }

  const due = parseISO(task.dueDate);
  if (isBefore(due, new Date()) && !isToday(due)) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-[9px] font-bold text-rose-700 border border-rose-200">
        Overdue
      </span>
    );
  }
  if (isToday(due)) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-700 border border-amber-200">
        Due Today
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-700 border border-blue-200">
      Upcoming
    </span>
  );
};

// Memoized TaskCard sub-component to optimize kanban board rendering
const TaskCard = memo(({ task, onStatusChange, onNavigate, colId }) => {
  return (
    <div className="group relative flex flex-col rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm hover:shadow-md transition-all duration-200">
      {/* Priority and deadline indicators */}
      <div className="flex items-center justify-between mb-2">
        <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${TASK_PRIORITY_COLORS[task.priority]}`}>
          {TASK_PRIORITY_LABELS[task.priority]}
        </span>
        {getDeadlineBadge(task)}
      </div>

      {/* Title */}
      <h4 className="text-xs font-bold text-slate-800 line-clamp-2">{task.title}</h4>
      
      {/* Description */}
      {task.description && (
        <p className="text-[10px] font-semibold text-slate-400 mt-1 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {/* Due date if exists */}
      {task.dueDate && (
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 mt-3">
          <Calendar className="h-3.5 w-3.5" />
          <span>{format(new Date(task.dueDate), "PP")}</span>
        </div>
      )}

      {/* Footer: User initials and counts */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[10px] font-bold text-slate-400">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Paperclip className="h-3.5 w-3.5" />
            <span>{task.attachments?.length || 0}</span>
          </div>
          <div className="flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{task.commentsCount || 0}</span>
          </div>
        </div>

        {/* Assigned To User Icon */}
        {task.assignedTo ? (
          <div className="h-6 w-6 rounded-full overflow-hidden border border-slate-200 bg-blue-50 flex items-center justify-center" title={`Assigned: ${task.assignedTo.name || "User"}`}>
            {task.assignedTo.avatar?.url ? (
              <img src={optimizeCloudinaryUrl(task.assignedTo.avatar.url, 80)} alt={task.assignedTo.name || "User"} className="h-full w-full object-cover" />
            ) : (
              <span className="text-[9px] font-bold text-blue-600">
                {(task.assignedTo.name || "User").slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
        ) : (
          <span className="text-[9px] font-bold text-slate-400 italic">Unassigned</span>
        )}
      </div>

      {/* Action Overlays / Fast State Transitions */}
      <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-slate-50 pt-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onNavigate(`/tasks/${task._id}`)}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          title="Open Detail View"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
        
        {/* Quick moves */}
        {colId !== TASK_STATUS.DONE && (
          <button
            onClick={() => {
              const nextStatus =
                colId === TASK_STATUS.TODO
                  ? TASK_STATUS.IN_PROGRESS
                  : colId === TASK_STATUS.IN_PROGRESS
                  ? TASK_STATUS.REVIEW
                  : TASK_STATUS.DONE;
              onStatusChange(task._id, nextStatus);
            }}
            className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
            title="Move Next"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
});

export const BoardDetails = () => {
  const { boardId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { selectedBoard, boardMembers } = useSelector((state) => state.boards);
  const { tasks, loading } = useSelector((state) => state.tasks);
  const { user } = useSelector((state) => state.auth);
  const { members: teamMembers, loading: teamLoading, error: teamError } = useSelector((state) => state.team);

  // Modals state
  const [isTaskCreateOpen, setIsTaskCreateOpen] = useState(false);
  const [isMembersListOpen, setIsMembersListOpen] = useState(false);
  const [activeColumn, setActiveColumn] = useState(TASK_STATUS.TODO);

  useEffect(() => {
    if (boardId) {
      dispatch(fetchSingleBoard(boardId));
      dispatch(fetchBoardTasks(boardId));
      dispatch(fetchBoardMembers(boardId));
      if (user && (user.role === "admin" || user.role === "project_manager")) {
        dispatch(fetchMyTeam());
      }
    }
  }, [boardId, dispatch, user?.role]);

  const {
    register: registerTask,
    handleSubmit: handleTaskSubmit,
    reset: resetTask,
    formState: { errors: taskErrors },
  } = useForm({
    defaultValues: {
      title: "",
      description: "",
      priority: TASK_PRIORITY.MEDIUM,
      dueDate: "",
      assignedTo: "",
      status: TASK_STATUS.TODO,
    },
  });

  const onAddTask = async (data) => {
    const taskPayload = {
      title: data.title,
      description: data.description,
      boardId,
      status: data.status || undefined,
      priority: data.priority,
      dueDate: data.dueDate || undefined,
      assignedTo: data.assignedTo || undefined,
    };

    try {
      await dispatch(addTask(taskPayload)).unwrap();
      toast.success("Task created successfully!");
      setIsTaskCreateOpen(false);
      resetTask();
    } catch (err) {
      toast.error(err || "Failed to create task");
    }
  };

  const handleStatusChange = useCallback(async (taskId, newStatus) => {
    // Optimistic UI update
    dispatch(optimisticUpdateTaskStatus({ taskId, status: newStatus }));
    try {
      await dispatch(changeTaskStatus({ taskId, status: newStatus })).unwrap();
    } catch (err) {
      toast.error("Failed to update status, rolling back.");
      // Refetch to roll back
      dispatch(fetchBoardTasks(boardId));
    }
  }, [dispatch, boardId]);

  const handleRemoveMember = useCallback(async (userId) => {
    try {
      await dispatch(removeMember({ boardId, userId })).unwrap();
      toast.success("Member removed from board");
    } catch (err) {
      toast.error(err || "Failed to remove member");
    }
  }, [dispatch, boardId]);

  const assigneeOptions = useMemo(() => {
    const list = teamMembers || [];
    return list.map((m) => ({ value: m._id, label: m.name }));
  }, [teamMembers]);

  if (loading && !selectedBoard) {
    return (
      <div className="space-y-6">
        <div className="h-32 animate-pulse rounded-2xl bg-white border border-slate-200" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-[60vh]">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="animate-pulse rounded-2xl bg-white border border-slate-200 p-4" />
          ))}
        </div>
      </div>
    );
  }

  if (!selectedBoard) {
    return (
      <EmptyState
        title="Board not found"
        description="The board you are looking for does not exist or you lack permission to view it."
        actionButton={<Button onClick={() => navigate("/boards")}>Back to Boards</Button>}
      />
    );
  }

  const columns = [
    { id: TASK_STATUS.TODO, label: TASK_STATUS_LABELS[TASK_STATUS.TODO] },
    { id: TASK_STATUS.IN_PROGRESS, label: TASK_STATUS_LABELS[TASK_STATUS.IN_PROGRESS] },
    { id: TASK_STATUS.REVIEW, label: TASK_STATUS_LABELS[TASK_STATUS.REVIEW] },
    { id: TASK_STATUS.DONE, label: TASK_STATUS_LABELS[TASK_STATUS.DONE] },
  ];

  const canManage = user.role === "admin" || user.role === "project_manager";

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* Board Header Detail Block */}
      <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="h-16 w-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 hidden sm:block">
            {selectedBoard.boardImage?.url ? (
              <img
                src={optimizeCloudinaryUrl(selectedBoard.boardImage.url, 200)}
                alt={selectedBoard.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-400">
                <FolderOpen className="h-6 w-6" />
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 font-display">{selectedBoard.title}</h2>
            </div>
            <p className="text-xs font-semibold text-slate-400 mt-1 max-w-xl">
              {selectedBoard.description || "No description provided for this board."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsMembersListOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <Users className="h-4 w-4 text-slate-400" />
            <span>{selectedBoard.members?.length || 0} Members</span>
          </button>

          {canManage && (
            <Button
              variant="primary"
              onClick={() => {
                resetTask();
                setActiveColumn(TASK_STATUS.TODO);
                setIsTaskCreateOpen(true);
              }}
              className="flex items-center gap-2 text-xs py-2.5"
            >
              <Plus className="h-4.5 w-4.5" />
              Create Task
            </Button>
          )}
        </div>
      </div>

      {/* Kanban Board Layout */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-4 items-start flex-1 overflow-x-auto pb-4">
        {columns.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.id);

          return (
            <div
              key={col.id}
              className="flex flex-col max-h-[70vh] rounded-2xl border border-slate-200/60 bg-slate-100/40 p-4 shadow-inner min-w-[250px]"
            >
              {/* Column Header */}
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">{col.label}</span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
                  {columnTasks.length}
                </span>
              </div>

              {/* Task Cards List */}
              <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                {columnTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl border border-dashed border-slate-200/50 bg-white/40">
                    <FolderOpen className="h-6 w-6 text-slate-300 mb-1" />
                    <p className="text-[10px] font-semibold text-slate-400">Empty column</p>
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      colId={col.id}
                      onStatusChange={handleStatusChange}
                      onNavigate={navigate}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= MODALS ================= */}
      {/* Create Task Modal */}
      <Modal isOpen={isTaskCreateOpen} onClose={() => setIsTaskCreateOpen(false)} title="Create New Task">
        <form onSubmit={handleTaskSubmit(onAddTask)} className="space-y-4">
          <Input
            label="Task Title"
            name="title"
            placeholder="e.g. Implement API Gateway"
            required
            error={taskErrors.title?.message}
            {...registerTask("title", { required: "Title is required" })}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700">Description</label>
            <textarea
              name="description"
              placeholder="Detail the sprint tasks details..."
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
              {...registerTask("description")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Priority"
              name="priority"
              options={[
                { value: TASK_PRIORITY.LOW, label: TASK_PRIORITY_LABELS[TASK_PRIORITY.LOW] },
                { value: TASK_PRIORITY.MEDIUM, label: TASK_PRIORITY_LABELS[TASK_PRIORITY.MEDIUM] },
                { value: TASK_PRIORITY.HIGH, label: TASK_PRIORITY_LABELS[TASK_PRIORITY.HIGH] },
                { value: TASK_PRIORITY.CRITICAL, label: TASK_PRIORITY_LABELS[TASK_PRIORITY.CRITICAL] },
              ]}
              {...registerTask("priority")}
            />

            <Input
              label="Due Date"
              type="date"
              name="dueDate"
              error={taskErrors.dueDate?.message}
              {...registerTask("dueDate")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Status"
              name="status"
              options={[
                { value: TASK_STATUS.TODO, label: TASK_STATUS_LABELS[TASK_STATUS.TODO] },
                { value: TASK_STATUS.IN_PROGRESS, label: TASK_STATUS_LABELS[TASK_STATUS.IN_PROGRESS] },
                { value: TASK_STATUS.REVIEW, label: TASK_STATUS_LABELS[TASK_STATUS.REVIEW] },
                { value: TASK_STATUS.DONE, label: TASK_STATUS_LABELS[TASK_STATUS.DONE] },
              ]}
              {...registerTask("status")}
            />

            <Select
              label="Assignee"
              name="assignedTo"
              placeholder={
                teamLoading
                  ? "Loading team members..."
                  : teamMembers.length === 0
                  ? "No Team Members Found"
                  : "Select a team member..."
              }
              options={assigneeOptions}
              error={teamError ? "Failed to load team members" : undefined}
              {...registerTask("assignedTo")}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsTaskCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Task
            </Button>
          </div>
        </form>
      </Modal>

      {/* Board Members Drawer/Modal */}
      <Modal isOpen={isMembersListOpen} onClose={() => setIsMembersListOpen(false)} title="Board Members">
        <div className="space-y-4">
          <div className="divide-y divide-slate-100">
            {boardMembers.map((member) => (
              <div key={member._id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 overflow-hidden rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center">
                    {member.avatar?.url ? (
                      <img src={optimizeCloudinaryUrl(member.avatar.url, 80)} alt={member.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs font-bold text-blue-600">
                        {member.name?.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{member.name}</h4>
                    <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">{member.email}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase px-2 py-0.5 rounded-full bg-slate-50 border border-slate-100">
                    {member.role?.replace("_", " ")}
                  </span>
                  
                  {/* Remove option for admins/managers except removing themselves */}
                  {canManage && member._id !== user._id && (
                    <button
                      onClick={() => handleRemoveMember(member._id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      title="Remove Member"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsMembersListOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default BoardDetails;
