/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useMemo } from "react";
import {
  Shield,
  UserX,
  TrendingUp,
  UserPlus,
  GitMerge,
  Search,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import * as api from "../api/api";
import Button from "../components/Button";
import Modal from "../components/Modal";

export const UsersAndTeams = () => {
  const [users, setUsers] = useState([]);
  const [projectManagers, setProjectManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("tree"); // "tree" | "list"

  // Assign Manager Modal State
  const [selectedUserForManager, setSelectedUserForManager] = useState(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState("");

  const fetchData = async () => {
    try {
      const [usersRes, managersRes] = await Promise.all([
        api.getAllUsers(),
        api.getProjectManagers(),
      ]);
      setUsers(usersRes.data || []);
      setProjectManagers(managersRes.data || []);
    } catch (err) {
      console.error("Error loading hierarchy data:", err);
      toast.error("Failed to load user management details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Promote User to PM
  const handlePromote = async (userId) => {
    setLoading(true);
    try {
      await api.promoteManager(userId);
      toast.success("User promoted to Project Manager successfully!");
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to promote user");
      setLoading(false);
    }
  };

  // Demote User to TM
  const handleDemote = async (userId) => {
    setLoading(true);
    try {
      await api.demoteManager(userId);
      toast.success("User demoted to Team Member successfully.");
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to demote user");
      setLoading(false);
    }
  };

  // Assign Manager
  const handleAssignManager = async () => {
    if (!selectedUserForManager) return;
    setLoading(true);
    try {
      await api.assignManager(selectedUserForManager._id, {
        managerId: selectedManagerId || null,
      });
      toast.success("Manager updated successfully!");
      setIsAssignModalOpen(false);
      setSelectedUserForManager(null);
      setSelectedManagerId("");
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to assign manager");
      setLoading(false);
    }
  };

  // Open Manager Assignment Modal
  const openAssignModal = (user) => {
    setSelectedUserForManager(user);
    setSelectedManagerId(user.manager?._id || user.manager || "");
    setIsAssignModalOpen(true);
  };

  // Memoized Search Filter
  const filteredUsers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.role.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  // Scoped lists
  const admins = useMemo(() => users.filter((u) => u.role === "admin"), [users]);
  const managers = useMemo(() => users.filter((u) => u.role === "project_manager"), [users]);
  const teamMembers = useMemo(() => users.filter((u) => u.role === "team_member"), [users]);

  // Group team members by their manager ID
  const teamByManager = useMemo(() => {
    const map = {};
    managers.forEach((m) => {
      map[m._id] = [];
    });
    map["unassigned"] = [];

    teamMembers.forEach((tm) => {
      const managerId = tm.manager?._id || tm.manager;
      if (managerId && map[managerId]) {
        map[managerId].push(tm);
      } else {
        map["unassigned"].push(tm);
      }
    });
    return map;
  }, [managers, teamMembers]);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-xs font-bold text-slate-400">Loading organizational structure...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Block */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-display">Users & Teams</h2>
          <p className="text-xs font-semibold text-slate-400">
            Define organizational reporting hierarchies, assign managers, and promote team roles.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setActiveTab("tree")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                activeTab === "tree" ? "bg-blue-50 text-blue-600" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Hierarchy Tree
            </button>
            <button
              onClick={() => setActiveTab("list")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                activeTab === "list" ? "bg-blue-50 text-blue-600" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              All Users List
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search users by name, email, or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent pl-10 pr-4 py-2 text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none"
          />
        </div>
      </div>

      {/* ================= TAB 1: TREE VIEW ================= */}
      {activeTab === "tree" && (
        <div className="space-y-8">
          {/* Admins Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="h-5 w-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-800">Administrators</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {admins.map((admin) => (
                <div key={admin._id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                  <div className="h-10 w-10 overflow-hidden rounded-full border border-slate-200 bg-white flex items-center justify-center">
                    {admin.avatar?.url ? (
                      <img src={admin.avatar.url} alt={admin.name} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold text-indigo-600">{admin.name.slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{admin.name}</h4>
                    <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">{admin.email}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hierarchy Tree (PMs and Direct Reports) */}
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <GitMerge className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-800">Project Teams Reporting</h3>
            </div>

            {managers.length === 0 ? (
              <div className="py-12 text-center text-xs font-semibold text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-white">
                No Project Managers defined in this workspace. Assign managers below to construct a reporting tree.
              </div>
            ) : (
              <div className="space-y-6">
                {managers.map((pm) => {
                  const reports = teamByManager[pm._id] || [];

                  return (
                    <div key={pm._id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                      {/* PM Header Card */}
                      <div className="flex flex-col gap-4 bg-slate-50/70 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 overflow-hidden rounded-full border border-slate-200 bg-white flex items-center justify-center">
                            {pm.avatar?.url ? (
                              <img src={pm.avatar.url} alt={pm.name} className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-sm font-bold text-blue-600">{pm.name.slice(0, 2).toUpperCase()}</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-slate-800">{pm.name}</h4>
                              <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 uppercase">
                                Manager
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-slate-400 block mt-0.5">{pm.email}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            onClick={() => handleDemote(pm._id)}
                            className="text-xs py-2 px-3 border-rose-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300"
                          >
                            Demote User
                          </Button>
                        </div>
                      </div>

                      {/* Direct Reports */}
                      <div className="p-5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3 block">
                          Direct Reports ({reports.length})
                        </span>

                        {reports.length === 0 ? (
                          <div className="py-6 text-center text-xs font-semibold text-slate-400 border border-dashed border-slate-100 rounded-xl">
                            No team members assigned to {pm.name}.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {reports.map((tm) => (
                              <div key={tm._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-4 shadow-sm group">
                                <div className="flex items-center gap-3">
                                  <div className="h-9 w-9 overflow-hidden rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center">
                                    {tm.avatar?.url ? (
                                      <img src={tm.avatar.url} alt={tm.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <span className="text-xs font-bold text-slate-600">{tm.name.slice(0, 2).toUpperCase()}</span>
                                    )}
                                  </div>
                                  <div>
                                    <h4 className="text-xs font-bold text-slate-800">{tm.name}</h4>
                                    <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">{tm.email}</span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => openAssignModal(tm)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Reassign Manager"
                                >
                                  <UserPlus className="h-4 w-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Unassigned Team Members */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserX className="h-5 w-5 text-rose-500" />
                <h3 className="text-sm font-bold text-slate-800">Unassigned Team Members</h3>
              </div>
              <span className="rounded bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-600 border border-rose-100">
                {teamByManager["unassigned"]?.length || 0} Members
              </span>
            </div>

            {(!teamByManager["unassigned"] || teamByManager["unassigned"].length === 0) ? (
              <div className="py-6 text-center text-xs font-semibold text-slate-400">
                No unassigned members. All team members report to a manager.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {teamByManager["unassigned"].map((tm) => (
                  <div key={tm._id} className="flex items-center justify-between rounded-xl border border-slate-150 bg-slate-50/20 p-4 shadow-sm group">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 overflow-hidden rounded-full border border-slate-200 bg-white flex items-center justify-center">
                        {tm.avatar?.url ? (
                          <img src={tm.avatar.url} alt={tm.name} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-xs font-bold text-slate-600">{tm.name.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{tm.name}</h4>
                        <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">{tm.email}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openAssignModal(tm)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600"
                        title="Assign Manager"
                      >
                        <UserPlus className="h-4.5 w-4.5" />
                      </button>
                      <button
                        onClick={() => handlePromote(tm._id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-150 hover:text-indigo-600"
                        title="Promote to Manager"
                      >
                        <TrendingUp className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: LIST VIEW ================= */}
      {activeTab === "list" && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-semibold text-slate-600">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Reporting Manager</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                      No users match your search query.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-bold text-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 overflow-hidden rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center">
                            {u.avatar?.url ? (
                              <img src={u.avatar.url} alt={u.name} className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-xs font-bold text-blue-600">{u.name.slice(0, 2).toUpperCase()}</span>
                            )}
                          </div>
                          <span>{u.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">{u.email}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded px-2 py-0.5 font-bold text-[10px] uppercase ${
                            u.role === "admin"
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              : u.role === "project_manager"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-slate-50 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {u.role.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-400">
                        {u.role === "team_member" ? (
                          u.manager?.name ? (
                            <span className="text-slate-700 font-bold">{u.manager.name}</span>
                          ) : (
                            <span className="italic">Unassigned</span>
                          )
                        ) : (
                          <span className="italic text-slate-300">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {u.role === "team_member" && (
                            <>
                              <Button
                                variant="outline"
                                onClick={() => openAssignModal(u)}
                                className="py-1.5 px-3 text-[10px] border-slate-200 hover:bg-slate-50"
                              >
                                Assign Manager
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => handlePromote(u._id)}
                                className="py-1.5 px-3 text-[10px] border-blue-200 hover:bg-blue-50 text-blue-600"
                              >
                                Promote to PM
                              </Button>
                            </>
                          )}
                          {u.role === "project_manager" && (
                            <Button
                              variant="outline"
                              onClick={() => handleDemote(u._id)}
                              className="py-1.5 px-3 text-[10px] border-rose-200 hover:bg-rose-50 text-rose-600"
                            >
                              Demote to TM
                            </Button>
                          )}
                          {u.role === "admin" && (
                            <span className="text-[10px] font-bold text-slate-300 italic">No actions</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= ASSIGN MANAGER MODAL ================= */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => {
          setIsAssignModalOpen(false);
          setSelectedUserForManager(null);
        }}
        title="Assign Reporting Manager"
      >
        <div className="space-y-4">
          <p className="text-xs font-semibold text-slate-600 leading-relaxed">
            Select the reporting manager for <span className="font-bold text-slate-900">"{selectedUserForManager?.name}"</span>:
          </p>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700">Project Manager</label>
            <select
              value={selectedManagerId}
              onChange={(e) => setSelectedManagerId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
            >
              <option value="">No Manager (Unassign)</option>
              {projectManagers.map((pm) => (
                <option key={pm._id} value={pm._id}>
                  {pm.name} ({pm.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              variant="secondary"
              onClick={() => {
                setIsAssignModalOpen(false);
                setSelectedUserForManager(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAssignManager}>
              Assign Manager
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default UsersAndTeams;
