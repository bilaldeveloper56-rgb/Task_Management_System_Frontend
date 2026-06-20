import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Cache map for active GET promises to prevent concurrent duplicate requests
const inFlightRequests = new Map();

const originalGet = API.get;
API.get = function (url, config) {
  const key = `${url}_${JSON.stringify(config?.params || {})}`;
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }
  const promise = originalGet.call(this, url, config)
    .then((response) => {
      inFlightRequests.delete(key);
      return response;
    })
    .catch((error) => {
      inFlightRequests.delete(key);
      throw error;
    });
  inFlightRequests.set(key, promise);
  return promise;
};

// Automatic retry interceptor with backoff for failed GET requests
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config } = error;
    if (config && config.method === "get" && (!config.__retryCount || config.__retryCount < 2)) {
      config.__retryCount = config.__retryCount || 0;
      config.__retryCount += 1;
      
      // Delay before retrying (exponential: 1s, 2s)
      await new Promise((resolve) => setTimeout(resolve, 1000 * config.__retryCount));
      return API(config);
    }
    return Promise.reject(error);
  }
);

// Auth API Calls
export const loginUser = async (credentials) => {
  const { data } = await API.post("/auth/login", credentials);
  return data;
};

export const registerUser = async (userData) => {
  const { data } = await API.post("/auth/register", userData);
  return data;
};

export const logoutUser = async () => {
  const { data } = await API.delete("/auth/logout");
  return data;
};

export const getProfile = async () => {
  const { data } = await API.get("/auth/me");
  return data;
};

export const forgotPassword = async (emailData) => {
  const { data } = await API.post("/auth/forgot-password", emailData);
  return data;
};

export const resetPassword = async (resetData) => {
  const { data } = await API.post("/auth/reset-password", resetData);
  return data;
};

// User Profile API Calls
export const updateProfile = async (profileData) => {
  const { data } = await API.put("/user/update-profile", profileData);
  return data;
};

export const updateAvatar = async (formData, onUploadProgress) => {
  const { data } = await API.put("/user/update-avatar", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress,
  });
  return data;
};

export const changePassword = async (passwordData) => {
  const { data } = await API.put("/user/change-password", passwordData);
  return data;
};

// Board API Calls
export const createBoard = async (formData) => {
  const { data } = await API.post("/board/createboard", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
};

export const getAllBoards = async () => {
  const { data } = await API.get("/board/getallboard");
  return data;
};

export const getSingleBoard = async (boardId) => {
  const { data } = await API.get(`/board/getsingleboard/${boardId}`);
  return data;
};

export const updateBoard = async (boardId, formData) => {
  const { data } = await API.put(`/board/updateboard/${boardId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
};

export const deleteBoard = async (boardId) => {
  const { data } = await API.delete(`/board/deleteboard/${boardId}`);
  return data;
};

export const inviteBoardMember = async (boardId, emailData) => {
  const { data } = await API.post(`/board/invite/${boardId}`, emailData);
  return data;
};

export const removeBoardMember = async (boardId, userId) => {
  const { data } = await API.delete(`/board/remove-member/${boardId}/${userId}`);
  return data;
};

export const getBoardMembers = async (boardId) => {
  const { data } = await API.get(`/board/members/${boardId}`);
  return data;
};

// Task API Calls
export const createTask = async (taskData) => {
  const { data } = await API.post("/task/create", taskData);
  return data;
};

export const getBoardTasks = async (boardId) => {
  const { data } = await API.get(`/task/getboardtask/${boardId}`);
  return data;
};

export const getSingleTask = async (taskId) => {
  const { data } = await API.get(`/task/${taskId}`);
  return data;
};

export const updateTask = async (taskId, taskData) => {
  const { data } = await API.put(`/task/updatetask/${taskId}`, taskData);
  return data;
};

export const deleteTask = async (taskId) => {
  const { data } = await API.delete(`/task/deletetask/${taskId}`);
  return data;
};

export const updateTaskStatus = async (taskId, statusData) => {
  const { data } = await API.patch(`/task/status/${taskId}`, statusData);
  return data;
};

export const assignTask = async (taskId, assignData) => {
  const { data } = await API.patch(`/task/assign/${taskId}`, assignData);
  return data;
};

export const uploadTaskAttachments = async (taskId, formData, onUploadProgress) => {
  const { data } = await API.post(`/task/attachments/${taskId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress,
  });
  return data;
};

export const queryTasks = async (params) => {
  const { data } = await API.get("/task", { params });
  return data;
};

// Comment API Calls
export const addComment = async (taskId, commentData) => {
  const { data } = await API.post(`/comment/add/${taskId}`, commentData);
  return data;
};

export const getTaskComments = async (taskId) => {
  const { data } = await API.get(`/comment/get/${taskId}`);
  return data;
};

export const updateComment = async (commentId, commentData) => {
  const { data } = await API.put(`/comment/update/${commentId}`, commentData);
  return data;
};

export const deleteComment = async (commentId) => {
  const { data } = await API.delete(`/comment/delete/${commentId}`);
  return data;
};

// Activity Log API Calls
export const getBoardActivity = async (boardId) => {
  const { data } = await API.get(`/activity/board/${boardId}`);
  return data;
};

// Notification API Calls
export const getNotifications = async () => {
  const { data } = await API.get("/notification");
  return data;
};

export const markNotificationRead = async (notificationId) => {
  const { data } = await API.patch(`/notification/${notificationId}/read`);
  return data;
};

export const markAllNotificationsRead = async () => {
  const { data } = await API.patch("/notification/read-all");
  return data;
};

export const deleteNotification = async (notificationId) => {
  const { data } = await API.delete(`/notification/${notificationId}`);
  return data;
};

// Dashboard API Calls
export const getDashboardStats = async () => {
  const { data } = await API.get("/dashboard/stats");
  return data;
};

export const getRecentActivities = async () => {
  const { data } = await API.get("/dashboard/activities");
  return data;
};

export const getTaskPriorityStats = async () => {
  const { data } = await API.get("/dashboard/priorities");
  return data;
};

export const getOverdueTasks = async () => {
  const { data } = await API.get("/dashboard/overdue");
  return data;
};

// Hierarchy & User Management APIs
export const promoteManager = async (userId) => {
  const { data } = await API.patch(`/users/${userId}/promote-manager`);
  return data;
};

export const demoteManager = async (userId) => {
  const { data } = await API.patch(`/users/${userId}/demote-manager`);
  return data;
};

export const assignManager = async (userId, managerData) => {
  const { data } = await API.patch(`/users/${userId}/assign-manager`, managerData);
  return data;
};

export const getProjectManagers = async () => {
  const { data } = await API.get("/users/project-managers");
  return data;
};

export const getManagerTeam = async () => {
  const { data } = await API.get("/users/my-team");
  return data;
};

export const getAssignableTeamMembers = async () => {
  const { data } = await API.get("/users/assignable-team-members");
  return data;
};

export const getAllUsers = async () => {
  const { data } = await API.get("/users");
  return data;
};

export default API;

