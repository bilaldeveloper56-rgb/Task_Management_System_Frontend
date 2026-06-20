export const ROLES = {
  ADMIN: "admin",
  PROJECT_MANAGER: "project_manager",
  TEAM_MEMBER: "team_member",
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: "Admin",
  [ROLES.PROJECT_MANAGER]: "Project Manager",
  [ROLES.TEAM_MEMBER]: "Team Member",
};

export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  REVIEW: "review",
  DONE: "done",
};

export const TASK_STATUS_LABELS = {
  [TASK_STATUS.TODO]: "To Do",
  [TASK_STATUS.IN_PROGRESS]: "In Progress",
  [TASK_STATUS.REVIEW]: "In Review",
  [TASK_STATUS.DONE]: "Completed",
};

export const TASK_STATUS_COLORS = {
  [TASK_STATUS.TODO]: "bg-gray-100 text-gray-700 border-gray-200",
  [TASK_STATUS.IN_PROGRESS]: "bg-blue-50 text-blue-700 border-blue-200",
  [TASK_STATUS.REVIEW]: "bg-amber-50 text-amber-700 border-amber-200",
  [TASK_STATUS.DONE]: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export const TASK_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
};

export const TASK_PRIORITY_LABELS = {
  [TASK_PRIORITY.LOW]: "Low",
  [TASK_PRIORITY.MEDIUM]: "Medium",
  [TASK_PRIORITY.HIGH]: "High",
  [TASK_PRIORITY.CRITICAL]: "Critical",
};

export const TASK_PRIORITY_COLORS = {
  [TASK_PRIORITY.LOW]: "bg-slate-100 text-slate-700 border-slate-200",
  [TASK_PRIORITY.MEDIUM]: "bg-blue-50 text-blue-700 border-blue-200",
  [TASK_PRIORITY.HIGH]: "bg-orange-50 text-orange-700 border-orange-200",
  [TASK_PRIORITY.CRITICAL]: "bg-rose-50 text-rose-700 border-rose-200",
};

export const ACTIVITY_ACTIONS = {
  BOARD_CREATED: "Board Created",
  BOARD_UPDATED: "Board Updated",
  BOARD_DELETED: "Board Deleted",
  MEMBER_ADDED: "Member Added",
  MEMBER_REMOVED: "Member Removed",
  TASK_CREATED: "Task Created",
  TASK_UPDATED: "Task Updated",
  TASK_DELETED: "Task Deleted",
  TASK_ASSIGNED: "Task Assigned",
  TASK_STATUS_CHANGED: "Status Changed",
  COMMENT_ADDED: "Comment Added",
  COMMENT_DELETED: "Comment Deleted",
  ATTACHMENT_UPLOADED: "Attachment Uploaded",
  ATTACHMENT_DELETED: "Attachment Removed",
};
