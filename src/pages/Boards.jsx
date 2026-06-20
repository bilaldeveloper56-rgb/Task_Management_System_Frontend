import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Users,
  Calendar,
  Edit2,
  Trash2,
  UserPlus,
  FolderOpen,
  Eye,
} from "lucide-react";
import toast from "react-hot-toast";
import { useForm } from "react-hook-form";
import * as api from "../api/api";
import {
  fetchBoards,
  addBoard,
  editBoard,
  removeBoard,
  inviteMember,
} from "../redux/boardSlice";
import Button from "../components/Button";
import Input from "../components/Input";
import Modal from "../components/Modal";
import EmptyState from "../components/EmptyState";
import { format } from "date-fns";

// Cloudinary image optimization utility
const optimizeCloudinaryUrl = (url, width = 600) => {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("res.cloudinary.com")) return url;
  return url.replace("/image/upload/", `/image/upload/w_${width},c_scale,f_auto,q_auto/`);
};

// Memoized BoardCard to prevent unnecessary list re-renders
const BoardCard = React.memo(({ board, canManage, openEditModal, setSelectedBoard, setIsInviteOpen, setIsDeleteOpen, navigate }) => {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      {/* Board Card Image Header */}
      <div className="relative h-40 w-full overflow-hidden bg-slate-100">
        {board.boardImage?.url ? (
          <img
            src={optimizeCloudinaryUrl(board.boardImage.url, 400)}
            alt={board.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-blue-50 text-slate-400">
            <FolderOpen className="h-10 w-10" />
          </div>
        )}
        <div className="absolute inset-0 bg-slate-900/10 transition-opacity opacity-0 group-hover:opacity-100" />
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-slate-800 line-clamp-1">{board.title}</h3>
        <p className="mt-1 flex-1 text-xs font-semibold text-slate-400 line-clamp-2 leading-relaxed">
          {board.description || "No description provided."}
        </p>

        {/* Meta details footer */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-[11px] font-bold text-slate-400">
          <div className="flex items-center gap-1.5">
            <Users className="h-4 w-4 text-slate-400" />
            <span>{board.members?.length || 0} Members</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>{format(new Date(board.createdAt), "PP")}</span>
          </div>
        </div>

        {/* Floating action bar */}
        <div className="mt-4 flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate(`/boards/${board._id}`)}
            className="flex-1 py-2 text-xs"
          >
            <Eye className="h-3.5 w-3.5" />
            View Board
          </Button>

          {canManage && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setSelectedBoard(board);
                  setIsInviteOpen(true);
                }}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors"
                title="Invite Member"
              >
                <UserPlus className="h-4 w-4" />
              </button>
              <button
                onClick={() => openEditModal(board)}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 transition-colors"
                title="Edit Board"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setSelectedBoard(board);
                  setIsDeleteOpen(true);
                }}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
                title="Delete Board"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export const Boards = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { boards, loading } = useSelector((state) => state.boards);
  const { user } = useSelector((state) => state.auth);

  // Search input and debounced states
  const [searchVal, setSearchVal] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  // Active board context for edit/delete/invite
  const [selectedBoard, setSelectedBoard] = useState(null);

  // File Upload State
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  // Project Managers list for Admin dropdown
  const [projectManagers, setProjectManagers] = useState([]);

  useEffect(() => {
    dispatch(fetchBoards());
  }, [dispatch]);

  useEffect(() => {
    if (user.role === "admin") {
      api.getProjectManagers()
        .then((res) => setProjectManagers(res.data || []))
        .catch((err) => console.error("Error fetching project managers:", err));
    }
  }, [user.role]);

  // Debouncing effect for search input (500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchVal);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchVal]);

  // Form Hooks
  const {
    register: registerCreate,
    handleSubmit: handleCreateSubmit,
    reset: resetCreate,
    formState: { errors: createErrors },
  } = useForm();

  const {
    register: registerEdit,
    handleSubmit: handleEditSubmit,
    setValue: setEditValue,
    reset: resetEdit,
    formState: { errors: editErrors },
  } = useForm();

  const {
    register: registerInvite,
    handleSubmit: handleInviteSubmit,
    reset: resetInvite,
    formState: { errors: inviteErrors },
  } = useForm();

  // Handle Image Previews
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Create Board Submission
  const onCreateBoard = async (data) => {
    if (!selectedFile) {
      toast.error("Please upload a board image");
      return;
    }
    const formData = new FormData();
    formData.append("title", data.title);
    formData.append("description", data.description);
    if (data.assignedManager) {
      formData.append("assignedManager", data.assignedManager);
    }
    formData.append("image", selectedFile);

    try {
      await dispatch(addBoard(formData)).unwrap();
      toast.success("Board created successfully!");
      setIsCreateOpen(false);
      resetCreate();
      setSelectedFile(null);
      setImagePreview(null);
    } catch (err) {
      toast.error(err || "Failed to create board");
    }
  };

  // Edit Board Preparation (Memoized)
  const openEditModal = useCallback((board) => {
    setSelectedBoard(board);
    setEditValue("title", board.title);
    setEditValue("description", board.description);
    setEditValue("assignedManager", board.assignedManager || "");
    setImagePreview(board.boardImage?.url || null);
    setSelectedFile(null);
    setIsEditOpen(true);
  }, [setEditValue]);

  // Edit Board Submission
  const onEditBoard = async (data) => {
    const formData = new FormData();
    formData.append("title", data.title);
    formData.append("description", data.description);
    if (data.assignedManager !== undefined) {
      formData.append("assignedManager", data.assignedManager || "");
    }
    if (selectedFile) {
      formData.append("image", selectedFile);
    }

    try {
      await dispatch(editBoard({ boardId: selectedBoard._id, formData })).unwrap();
      toast.success("Board updated successfully!");
      setIsEditOpen(false);
      resetEdit();
      setSelectedFile(null);
      setImagePreview(null);
    } catch (err) {
      toast.error(err || "Failed to update board");
    }
  };

  // Delete Board Submission
  const onDeleteBoard = async () => {
    try {
      await dispatch(removeBoard(selectedBoard._id)).unwrap();
      toast.success("Board deleted successfully!");
      setIsDeleteOpen(false);
    } catch (err) {
      toast.error(err || "Failed to delete board");
    }
  };

  // Invite Member Submission
  const onInviteMember = async (data) => {
    try {
      await dispatch(inviteMember({ boardId: selectedBoard._id, email: data.email })).unwrap();
      toast.success("Member invited successfully!");
      setIsInviteOpen(false);
      resetInvite();
    } catch (err) {
      toast.error(err || "Failed to invite member");
    }
  };

  // Memoized filter logic based on debounced search key
  const filteredBoards = useMemo(() => {
    const query = debouncedSearch.toLowerCase().trim();
    if (!query) return boards;
    return boards.filter((b) =>
      b.title.toLowerCase().includes(query) ||
      (b.description && b.description.toLowerCase().includes(query))
    );
  }, [boards, debouncedSearch]);

  const canManage = user.role === "admin" || user.role === "project_manager";

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-display">Project Boards</h2>
          <p className="text-xs font-semibold text-slate-400">
            Create, view, and manage your team's project planning boards.
          </p>
        </div>
        
        {canManage && (
          <Button
            variant="primary"
            onClick={() => {
              resetCreate();
              setImagePreview(null);
              setSelectedFile(null);
              setIsCreateOpen(true);
            }}
            className="flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="h-4.5 w-4.5" />
            Create Board
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search project boards by name..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full bg-transparent pl-10 pr-4 py-2 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none"
          />
        </div>
      </div>

      {/* Boards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-72 animate-pulse rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : filteredBoards.length === 0 ? (
        <EmptyState
          title="No boards found"
          description={
            debouncedSearch
              ? "No boards match your search filter. Try adjusting your keywords."
              : "There are no boards created in this workspace yet."
          }
          icon={FolderOpen}
          actionButton={
            !debouncedSearch && canManage ? (
              <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
                Create First Board
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBoards.map((board) => (
            <BoardCard
              key={board._id}
              board={board}
              canManage={canManage}
              openEditModal={openEditModal}
              setSelectedBoard={setSelectedBoard}
              setIsInviteOpen={setIsInviteOpen}
              setIsDeleteOpen={setIsDeleteOpen}
              navigate={navigate}
            />
          ))}
        </div>
      )}

      {/* ================= MODALS ================= */}
      {/* Create Board Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create Project Board">
        <form onSubmit={handleCreateSubmit(onCreateBoard)} className="space-y-4">
          <Input
            label="Board Title"
            name="title"
            placeholder="e.g. Q4 Sprint Planning"
            required
            error={createErrors.title?.message}
            {...registerCreate("title", { required: "Title is required" })}
          />

          {user.role === "admin" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Assign Project Manager</label>
              <select
                name="assignedManager"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                {...registerCreate("assignedManager")}
              >
                <option value="">Select Project Manager...</option>
                {projectManagers.map((pm) => (
                  <option key={pm._id} value={pm._id}>
                    {pm.name} ({pm.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700">Description</label>
            <textarea
              name="description"
              placeholder="Provide a brief summary of the board goals..."
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
              {...registerCreate("description")}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">Cover Image</label>
            <div className="flex items-center gap-4">
              <div className="h-20 w-32 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-400">
                    No image
                  </div>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="text-xs font-semibold text-slate-500 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-xs file:font-bold file:text-blue-700 file:hover:bg-blue-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Board
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Board Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Update Project Board">
        <form onSubmit={handleEditSubmit(onEditBoard)} className="space-y-4">
          <Input
            label="Board Title"
            name="title"
            required
            error={editErrors.title?.message}
            {...registerEdit("title", { required: "Title is required" })}
          />

          {user.role === "admin" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Assign Project Manager</label>
              <select
                name="assignedManager"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
                {...registerEdit("assignedManager")}
              >
                <option value="">Unassigned</option>
                {projectManagers.map((pm) => (
                  <option key={pm._id} value={pm._id}>
                    {pm.name} ({pm.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700">Description</label>
            <textarea
              name="description"
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
              {...registerEdit("description")}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">Cover Image</label>
            <div className="flex items-center gap-4">
              <div className="h-20 w-32 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-400">
                    No image
                  </div>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="text-xs font-semibold text-slate-500 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-xs file:font-bold file:text-blue-700 file:hover:bg-blue-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Update Board
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Delete Project Board">
        <div className="space-y-4">
          <p className="text-sm font-semibold text-slate-600 leading-normal">
            Are you absolutely sure you want to delete board <span className="font-bold text-slate-900">"{selectedBoard?.title}"</span>? This action is permanent and will delete all tasks and logs associated with it.
          </p>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={onDeleteBoard}>
              Delete Board
            </Button>
          </div>
        </div>
      </Modal>

      {/* Invite Member Modal */}
      <Modal isOpen={isInviteOpen} onClose={() => setIsInviteOpen(false)} title="Invite Team Member">
        <form onSubmit={handleInviteSubmit(onInviteMember)} className="space-y-4">
          <Input
            label="User Email Address"
            type="email"
            name="email"
            placeholder="member@company.com"
            required
            error={inviteErrors.email?.message}
            {...registerInvite("email", {
              required: "Email is required",
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "Invalid email address",
              },
            })}
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Member
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Boards;
