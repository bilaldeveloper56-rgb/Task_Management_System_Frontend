import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import {
  Calendar,
  User,
  History,
  Trash2,
  Edit2,
  UploadCloud,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import { useForm } from "react-hook-form";
import { format, formatDistanceToNow } from "date-fns";
import * as api from "../api/api";
import {
  fetchSingleTask,
  changeTaskStatus,
  assignUserToTask,
  uploadAttachments,
  removeTask,
} from "../redux/taskSlice";
import {
  fetchComments,
  postComment,
  editComment,
  removeComment,
} from "../redux/commentSlice";
import { fetchMyTeam } from "../redux/teamSlice";
import Button from "../components/Button";
import Modal from "../components/Modal";
import {
  TASK_STATUS,
  TASK_STATUS_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_COLORS,
  ROLES,
} from "../constants";

export const TaskDetails = () => {
  const { taskId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { selectedTask } = useSelector((state) => state.tasks);
  const { comments } = useSelector((state) => state.comments);
  const { user } = useSelector((state) => state.auth);
  const { members: teamMembers, loading: teamLoading } = useSelector((state) => state.team);

  // Local state
  const [activities, setActivities] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Edit Comment state
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentMessage, setEditCommentMessage] = useState("");

  useEffect(() => {
    if (taskId) {
      dispatch(fetchSingleTask(taskId));
      dispatch(fetchComments(taskId));
    }
  }, [taskId, dispatch]);

  useEffect(() => {
    if (user && (user.role === "admin" || user.role === "project_manager")) {
      dispatch(fetchMyTeam());
    }
  }, [dispatch, user?.role]);

  // Fetch board activity once task details are loaded
  const boardIdStr = selectedTask?.boardId?._id || selectedTask?.boardId;
  useEffect(() => {
    if (boardIdStr) {
      api
        .getBoardActivity(boardIdStr)
        .then((res) => {
          // Filter logs belonging to this task
          const taskLogs = (res.data || []).filter(
            (log) => log.task === taskId || log.task?._id === taskId
          );
          setActivities(taskLogs);
        })
        .catch((err) => console.error("Error fetching activity logs:", err));
    }
  }, [boardIdStr, taskId]);

  // Comments form
  const {
    register: registerComment,
    handleSubmit: handleCommentSubmit,
    reset: resetComment,
  } = useForm({
    defaultValues: { message: "" },
  });

  const onAddComment = async (data) => {
    if (!data.message.trim()) return;
    try {
      await dispatch(
        postComment({ taskId, message: data.message, currentUser: user })
      ).unwrap();
      toast.success("Comment added!");
      resetComment();

      // Refresh activity timeline
      if (selectedTask?.boardId) {
        const bId = selectedTask.boardId._id || selectedTask.boardId;
        const res = await api.getBoardActivity(bId);
        setActivities(res.data.filter((log) => log.task === taskId));
      }
    } catch (err) {
      toast.error(err || "Failed to post comment");
    }
  };

  const handleEditComment = async (commentId) => {
    if (!editCommentMessage.trim()) return;
    try {
      await dispatch(editComment({ commentId, message: editCommentMessage })).unwrap();
      toast.success("Comment updated!");
      setEditingCommentId(null);
    } catch (err) {
      toast.error(err || "Failed to update comment");
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await dispatch(removeComment(commentId)).unwrap();
      toast.success("Comment deleted!");
    } catch (err) {
      toast.error(err || "Failed to delete comment");
    }
  };

  const handleStatusChange = async (e) => {
    const newStatus = e.target.value;
    try {
      await dispatch(changeTaskStatus({ taskId, status: newStatus })).unwrap();
      toast.success("Status updated!");
    } catch (err) {
      toast.error(err || "Failed to update status");
    }
  };

  const handleAssigneeChange = async (e) => {
    const userId = e.target.value;
    try {
      await dispatch(assignUserToTask({ taskId, userId })).unwrap();
      toast.success("Assignee updated!");
    } catch (err) {
      toast.error(err || "Failed to assign user");
    }
  };

  const handleAttachmentUpload = async (e) => {
    const files = e.target.files;
    if (files.length === 0) return;

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append("attachments", files[i]);
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      await dispatch(
        uploadAttachments({
          taskId,
          formData,
          onUploadProgress: (progressEvent) => {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(pct);
          },
        })
      ).unwrap();
      toast.success("Files uploaded successfully!");

      // Refresh activity timeline
      if (selectedTask?.boardId) {
        const bId = selectedTask.boardId._id || selectedTask.boardId;
        const res = await api.getBoardActivity(bId);
        setActivities(res.data.filter((log) => log.task === taskId));
      }
    } catch (err) {
      toast.error(err || "File upload failed");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteTask = async () => {
    try {
      const boardId = selectedTask.boardId?._id || selectedTask.boardId;
      await dispatch(removeTask(taskId)).unwrap();
      toast.success("Task deleted successfully!");
      navigate(`/boards/${boardId}`);
    } catch (err) {
      toast.error(err || "Failed to delete task");
    }
  };

  if (!selectedTask) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  const formatSize = (bytes) => {
    if (!bytes) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const canManage = user.role === ROLES.ADMIN || user.role === ROLES.PROJECT_MANAGER;

  return (
    <div className="space-y-6">
      {/* Title & Actions Bar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 bg-white p-6 rounded-2xl sm:flex-row sm:items-center sm:justify-between shadow-sm">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <span>Board</span>
            <span>/</span>
            <span className="text-slate-600 truncate">{selectedTask.boardId?.title || "Project"}</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1.5 leading-snug font-display">
            {selectedTask.title}
          </h2>
        </div>

        {canManage && (
          <Button variant="danger" onClick={() => setIsDeleteOpen(true)} className="flex items-center gap-2 self-start sm:self-auto text-xs py-2.5">
            <Trash2 className="h-4 w-4" />
            Delete Task
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Col: Details, Attachments, Comments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Task Info & Description */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 mb-3">Description</h3>
            <p className="text-xs font-semibold text-slate-500 leading-relaxed whitespace-pre-wrap">
              {selectedTask.description || "No description provided for this task."}
            </p>
          </div>

          {/* Attachments Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Attachments ({selectedTask.attachments?.length || 0})</h3>
              
              {/* Upload trigger */}
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 transition-colors">
                <UploadCloud className="h-4 w-4 text-slate-400" />
                <span>Upload File</span>
                <input
                  type="file"
                  multiple
                  disabled={isUploading}
                  onChange={handleAttachmentUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Progress Bar */}
            {isUploading && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-blue-600">
                  <span>Uploading attachments...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-blue-50 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Attachment Cards list */}
            {selectedTask.attachments?.length === 0 ? (
              <div className="py-8 text-center text-xs font-semibold text-slate-400 border border-dashed border-slate-100 rounded-xl">
                No attachments uploaded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {selectedTask.attachments.map((file, idx) => (
                  <a
                    key={idx}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 hover:bg-slate-50 transition-all"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="truncate text-xs font-bold text-slate-800" title={file.fileName}>
                        {file.fileName}
                      </h4>
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                        {formatSize(file.fileSize)}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Comments Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Comments ({comments.length})</h3>

            {/* Comment Form */}
            <form onSubmit={handleCommentSubmit(onAddComment)} className="flex gap-3">
              <input
                type="text"
                placeholder="Write a comment..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                {...registerComment("message", { required: true })}
              />
              <Button type="submit" className="text-xs">
                Comment
              </Button>
            </form>

            {/* Comments List */}
            <div className="space-y-4 divide-y divide-slate-100">
              {comments.length === 0 ? (
                <div className="py-8 text-center text-xs font-semibold text-slate-400">
                  No comments yet. Start the conversation!
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment._id} className="pt-4 flex gap-3 items-start group">
                    <div className="h-8 w-8 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-200">
                      {comment.user?.avatar?.url ? (
                        <img src={comment.user.avatar.url} alt={comment.user.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-xs font-bold text-blue-600">
                          {comment.user?.name?.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-800">{comment.user?.name}</h4>
                          <span className="text-[9px] font-bold text-slate-400">
                            {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                          </span>
                          {comment.isEdited && (
                            <span className="rounded bg-slate-100 border border-slate-200 px-1 py-0.5 text-[8px] font-bold text-slate-400">
                              Edited
                            </span>
                          )}
                        </div>

                        {/* Edit/Delete triggers (only owner or admin) */}
                        {(comment.user?._id === user._id || user.role === ROLES.ADMIN) && (
                          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {comment.user?._id === user._id && (
                              <button
                                onClick={() => {
                                  setEditingCommentId(comment._id);
                                  setEditCommentMessage(comment.message);
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                title="Edit comment"
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteComment(comment._id)}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete comment"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Display or Edit message text */}
                      {editingCommentId === comment._id ? (
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            value={editCommentMessage}
                            onChange={(e) => setEditCommentMessage(e.target.value)}
                            className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
                          />
                          <button
                            onClick={() => handleEditComment(comment._id)}
                            className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white hover:bg-blue-700"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingCommentId(null)}
                            className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs font-semibold text-slate-600 leading-normal">
                          {comment.message}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Metadata and Timeline */}
        <div className="space-y-6">
          {/* Metadata attributes */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Properties</h3>

            {/* Status Selector */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</span>
              <select
                value={selectedTask.status}
                onChange={handleStatusChange}
                className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
              >
                {Object.values(TASK_STATUS).map((status) => (
                  <option key={status} value={status}>
                    {TASK_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority Tag */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Priority</span>
              <div className="mt-1">
                <span className={`inline-flex items-center rounded px-2.5 py-0.5 text-xs font-bold uppercase ${TASK_PRIORITY_COLORS[selectedTask.priority]}`}>
                  {TASK_PRIORITY_LABELS[selectedTask.priority]}
                </span>
              </div>
            </div>

            {/* Due Date */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Due Date</span>
              <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span>{selectedTask.dueDate ? format(new Date(selectedTask.dueDate), "PP") : "No due date set"}</span>
              </div>
            </div>

            {/* Assignee Selector */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assignee</span>
              {canManage ? (
                <select
                  value={selectedTask.assignedTo?._id || ""}
                  onChange={handleAssigneeChange}
                  className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50"
                  disabled={teamLoading}
                >
                  {teamLoading ? (
                    <option value="">Loading team...</option>
                  ) : (teamMembers || []).length === 0 ? (
                    <option value="">No Team Members Found</option>
                  ) : (
                    <>
                      <option value="">Unassigned</option>
                      {(teamMembers || []).map((member) => (
                        <option key={member._id} value={member._id}>
                          {member.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              ) : (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full overflow-hidden bg-slate-50 flex items-center justify-center border border-slate-200">
                    {selectedTask.assignedTo?.avatar?.url ? (
                      <img src={selectedTask.assignedTo.avatar.url} alt="Assignee" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {selectedTask.assignedTo?.name || "Unassigned"}
                  </span>
                </div>
              )}
            </div>

            {/* Creator Information */}
            <div className="border-t border-slate-100 pt-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Created By</span>
              <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <span>{selectedTask.createdBy?.name || "System"}</span>
              </div>
            </div>
          </div>

          {/* Task Timeline / Log Feed */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
              <History className="h-4.5 w-4.5 text-slate-400" />
              <span>Activity Timeline</span>
            </h3>

            <div className="space-y-4 max-h-80 overflow-y-auto">
              {activities.length === 0 ? (
                <p className="text-[10px] font-semibold text-slate-400 py-4 text-center">No logs recorded for this task.</p>
              ) : (
                activities.map((log) => (
                  <div key={log._id} className="relative pl-5 before:absolute before:left-1.5 before:top-2 before:h-full before:w-0.5 before:bg-slate-100 last:before:hidden">
                    <span className="absolute left-0 top-1.5 h-3 w-3 rounded-full border border-blue-200 bg-blue-50 flex items-center justify-center">
                      <span className="h-1 w-1 rounded-full bg-blue-600" />
                    </span>
                    <p className="text-[11px] font-semibold text-slate-600 leading-relaxed">
                      <span className="font-bold text-slate-800">{log.performedBy?.name || "User"}</span>{" "}
                      {log.action.toLowerCase().replace(/_/g, " ")}{" "}
                      {log.newValue && typeof log.newValue === "string" && (
                        <span className="font-bold text-blue-600">to "{log.newValue}"</span>
                      )}
                    </p>
                    <span className="text-[9px] font-bold text-slate-400">
                      {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Delete Task">
        <div className="space-y-4">
          <p className="text-sm font-semibold text-slate-600 leading-normal">
            Are you absolutely sure you want to delete this task? All file attachments, comments, and timeline records will be permanently lost.
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteTask}>
              Delete Task
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TaskDetails;
