import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as api from "../api/api";

export const fetchComments = createAsyncThunk(
  "comments/fetchComments",
  async (taskId, thunkAPI) => {
    try {
      const response = await api.getTaskComments(taskId);
      return response.data; // response is { success, total, data: comments }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to fetch comments"
      );
    }
  }
);

export const postComment = createAsyncThunk(
  "comments/postComment",
  async ({ taskId, message, currentUser }, thunkAPI) => {
    try {
      const response = await api.addComment(taskId, { message });
      // Since the backend returns the raw comment object, we inject populated user data locally for an instant, complete update.
      const newComment = {
        ...response.data,
        user: {
          _id: currentUser._id,
          name: currentUser.name,
          email: currentUser.email,
          avatar: currentUser.avatar || { url: "" },
        },
      };
      return newComment;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to post comment"
      );
    }
  }
);

export const editComment = createAsyncThunk(
  "comments/editComment",
  async ({ commentId, message }, thunkAPI) => {
    try {
      const response = await api.updateComment(commentId, { message });
      return response.data; // response is { success, message, data: comment }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to edit comment"
      );
    }
  }
);

export const removeComment = createAsyncThunk(
  "comments/removeComment",
  async (commentId, thunkAPI) => {
    try {
      await api.deleteComment(commentId);
      return commentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to delete comment"
      );
    }
  }
);

const initialState = {
  comments: [],
  loading: false,
  error: null,
};

const commentSlice = createSlice({
  name: "comments",
  initialState,
  reducers: {
    addCommentLocally: (state, action) => {
      // For real-time updates via Socket.io
      const newComment = action.payload;
      if (!state.comments.some((c) => c._id === newComment._id)) {
        state.comments.unshift(newComment);
      }
    },
    removeCommentLocally: (state, action) => {
      state.comments = state.comments.filter((c) => c._id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Comments
      .addCase(fetchComments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        state.comments = action.payload;
        state.loading = false;
      })
      .addCase(fetchComments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Post Comment
      .addCase(postComment.fulfilled, (state, action) => {
        state.comments.unshift(action.payload);
      })
      // Edit Comment
      .addCase(editComment.fulfilled, (state, action) => {
        const updated = action.payload;
        state.comments = state.comments.map((c) => {
          if (c._id === updated._id) {
            // retain populated user
            return { ...c, message: updated.message, isEdited: updated.isEdited };
          }
          return c;
        });
      })
      // Remove Comment
      .addCase(removeComment.fulfilled, (state, action) => {
        state.comments = state.comments.filter((c) => c._id !== action.payload);
      });
  },
});

export const { addCommentLocally, removeCommentLocally } = commentSlice.actions;
export default commentSlice.reducer;
