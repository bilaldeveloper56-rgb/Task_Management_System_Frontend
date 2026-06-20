import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as api from "../api/api";

export const fetchBoardTasks = createAsyncThunk(
  "tasks/fetchBoardTasks",
  async (boardId, thunkAPI) => {
    try {
      const response = await api.getBoardTasks(boardId);
      return response.data; // response is { success, total, data: tasks }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to fetch board tasks"
      );
    }
  }
);

export const fetchSingleTask = createAsyncThunk(
  "tasks/fetchSingleTask",
  async (taskId, thunkAPI) => {
    try {
      const response = await api.getSingleTask(taskId);
      return response.data; // response is { success, data: task }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to fetch task details"
      );
    }
  }
);

export const addTask = createAsyncThunk("tasks/addTask", async (taskData, thunkAPI) => {
  try {
    const response = await api.createTask(taskData);
    return response.data; // response is { success, message, data: task }
  } catch (error) {
    return thunkAPI.rejectWithValue(
      error.response?.data?.message || "Failed to create task"
    );
  }
});

export const editTask = createAsyncThunk(
  "tasks/editTask",
  async ({ taskId, taskData }, thunkAPI) => {
    try {
      const response = await api.updateTask(taskId, taskData);
      return response.data; // response is { success, message, data: task }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to update task"
      );
    }
  }
);

export const removeTask = createAsyncThunk(
  "tasks/removeTask",
  async (taskId, thunkAPI) => {
    try {
      await api.deleteTask(taskId);
      return taskId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to delete task"
      );
    }
  }
);

export const changeTaskStatus = createAsyncThunk(
  "tasks/changeTaskStatus",
  async ({ taskId, status }, thunkAPI) => {
    try {
      const response = await api.updateTaskStatus(taskId, { status });
      return response.data; // response is { success, message, data: task }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to update task status"
      );
    }
  }
);

export const assignUserToTask = createAsyncThunk(
  "tasks/assignUserToTask",
  async ({ taskId, userId }, thunkAPI) => {
    try {
      const response = await api.assignTask(taskId, { userId });
      return response.data; // response is { success, message, data: task }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to assign task"
      );
    }
  }
);

export const uploadAttachments = createAsyncThunk(
  "tasks/uploadAttachments",
  async ({ taskId, formData, onUploadProgress }, thunkAPI) => {
    try {
      const response = await api.uploadTaskAttachments(taskId, formData, onUploadProgress);
      return response.data; // response is { success, message, data: task }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to upload attachments"
      );
    }
  }
);

export const fetchAllUserTasks = createAsyncThunk(
  "tasks/fetchAllUserTasks",
  async (params, thunkAPI) => {
    try {
      const response = await api.queryTasks(params);
      return response; // response is { success, currentPage, totalPages, totalTasks, data: tasks }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to query tasks"
      );
    }
  }
);

const initialState = {
  tasks: [],
  selectedTask: null,
  allUserTasks: [],
  totalPages: 1,
  totalTasks: 0,
  currentPage: 1,
  loading: false,
  error: null,
  uploadProgress: 0,
  filters: {
    status: "",
    priority: "",
    keyword: "",
    assignedTo: "",
  },
};

const taskSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    setTaskFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearSelectedTask: (state) => {
      state.selectedTask = null;
    },
    setAttachmentUploadProgress: (state, action) => {
      state.uploadProgress = action.payload;
    },
    updateTaskLocally: (state, action) => {
      // For real-time Socket.io updates
      const updatedTask = action.payload;
      state.tasks = state.tasks.map((t) =>
        t._id === updatedTask._id ? { ...t, ...updatedTask } : t
      );
      if (state.selectedTask && state.selectedTask._id === updatedTask._id) {
        state.selectedTask = { ...state.selectedTask, ...updatedTask };
      }
      state.allUserTasks = state.allUserTasks.map((t) =>
        t._id === updatedTask._id ? { ...t, ...updatedTask } : t
      );
    },
    optimisticUpdateTaskStatus: (state, action) => {
      // For drag and drop optimistic updates
      const { taskId, status } = action.payload;
      const task = state.tasks.find((t) => t._id === taskId);
      if (task) {
        task.status = status;
      }
      if (state.selectedTask && state.selectedTask._id === taskId) {
        state.selectedTask.status = status;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Board Tasks
      .addCase(fetchBoardTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBoardTasks.fulfilled, (state, action) => {
        state.tasks = action.payload;
        state.loading = false;
      })
      .addCase(fetchBoardTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Single Task
      .addCase(fetchSingleTask.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSingleTask.fulfilled, (state, action) => {
        state.selectedTask = action.payload;
        state.loading = false;
      })
      .addCase(fetchSingleTask.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Add Task
      .addCase(addTask.fulfilled, (state, action) => {
        state.tasks.push(action.payload);
      })
      // Edit Task
      .addCase(editTask.fulfilled, (state, action) => {
        const updated = action.payload;
        state.tasks = state.tasks.map((t) => (t._id === updated._id ? updated : t));
        if (state.selectedTask && state.selectedTask._id === updated._id) {
          state.selectedTask = { ...state.selectedTask, ...updated };
        }
      })
      // Remove Task
      .addCase(removeTask.fulfilled, (state, action) => {
        state.tasks = state.tasks.filter((t) => t._id !== action.payload);
        if (state.selectedTask && state.selectedTask._id === action.payload) {
          state.selectedTask = null;
        }
      })
      // Change Task Status
      .addCase(changeTaskStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        state.tasks = state.tasks.map((t) => (t._id === updated._id ? updated : t));
        if (state.selectedTask && state.selectedTask._id === updated._id) {
          state.selectedTask = { ...state.selectedTask, ...updated };
        }
      })
      // Assign User
      .addCase(assignUserToTask.fulfilled, (state, action) => {
        const updated = action.payload;
        state.tasks = state.tasks.map((t) => (t._id === updated._id ? updated : t));
        if (state.selectedTask && state.selectedTask._id === updated._id) {
          state.selectedTask = { ...state.selectedTask, ...updated };
        }
      })
      // Upload Attachments
      .addCase(uploadAttachments.pending, (state) => {
        state.error = null;
      })
      .addCase(uploadAttachments.fulfilled, (state, action) => {
        const updated = action.payload;
        state.uploadProgress = 0;
        state.tasks = state.tasks.map((t) => (t._id === updated._id ? updated : t));
        if (state.selectedTask && state.selectedTask._id === updated._id) {
          state.selectedTask = { ...state.selectedTask, ...updated };
        }
      })
      .addCase(uploadAttachments.rejected, (state, action) => {
        state.uploadProgress = 0;
        state.error = action.payload;
      })
      // Fetch All User Tasks (paginated & filtered)
      .addCase(fetchAllUserTasks.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAllUserTasks.fulfilled, (state, action) => {
        state.allUserTasks = action.payload.data;
        state.currentPage = action.payload.currentPage;
        state.totalPages = action.payload.totalPages;
        state.totalTasks = action.payload.totalTasks;
        state.loading = false;
      })
      .addCase(fetchAllUserTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setTaskFilters,
  clearSelectedTask,
  setAttachmentUploadProgress,
  updateTaskLocally,
  optimisticUpdateTaskStatus,
} = taskSlice.actions;
export default taskSlice.reducer;
