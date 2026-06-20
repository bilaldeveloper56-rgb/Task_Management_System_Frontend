import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as api from "../api/api";

export const fetchBoards = createAsyncThunk("boards/fetchBoards", async (_, thunkAPI) => {
  try {
    const response = await api.getAllBoards();
    return response.data; // response is { message, data: boards, total }
  } catch (error) {
    return thunkAPI.rejectWithValue(
      error.response?.data?.message || "Failed to fetch boards"
    );
  }
});

export const fetchSingleBoard = createAsyncThunk(
  "boards/fetchSingleBoard",
  async (boardId, thunkAPI) => {
    try {
      const response = await api.getSingleBoard(boardId);
      return response.data; // response is { message, success, data: board }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to fetch board details"
      );
    }
  }
);

export const addBoard = createAsyncThunk("boards/addBoard", async (formData, thunkAPI) => {
  try {
    const response = await api.createBoard(formData);
    return response.data; // response is { success, message, data: newBoard }
  } catch (error) {
    return thunkAPI.rejectWithValue(
      error.response?.data?.message || "Failed to create board"
    );
  }
});

export const editBoard = createAsyncThunk(
  "boards/editBoard",
  async ({ boardId, formData }, thunkAPI) => {
    try {
      const response = await api.updateBoard(boardId, formData);
      return response.data; // response is { message, success, data: board }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to update board"
      );
    }
  }
);

export const removeBoard = createAsyncThunk(
  "boards/removeBoard",
  async (boardId, thunkAPI) => {
    try {
      await api.deleteBoard(boardId);
      return boardId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to delete board"
      );
    }
  }
);

export const inviteMember = createAsyncThunk(
  "boards/inviteMember",
  async ({ boardId, email }, thunkAPI) => {
    try {
      const response = await api.inviteBoardMember(boardId, { email });
      return response.data; // response is { success, message, data: board }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to invite member"
      );
    }
  }
);

export const removeMember = createAsyncThunk(
  "boards/removeMember",
  async ({ boardId, userId }, thunkAPI) => {
    try {
      const response = await api.removeBoardMember(boardId, userId);
      return response.data; // response is { success, message, data: board }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to remove member"
      );
    }
  }
);

export const fetchBoardMembers = createAsyncThunk(
  "boards/fetchBoardMembers",
  async (boardId, thunkAPI) => {
    try {
      const response = await api.getBoardMembers(boardId);
      return response.data; // response is { success, totalMembers, data: members }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Failed to fetch board members"
      );
    }
  }
);

const initialState = {
  boards: [],
  selectedBoard: null,
  boardMembers: [],
  loading: false,
  error: null,
  filters: {
    search: "",
    sortBy: "newest", // newest, oldest, alphabetical
  },
};

const boardSlice = createSlice({
  name: "boards",
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearSelectedBoard: (state) => {
      state.selectedBoard = null;
      state.boardMembers = [];
    },
    updateBoardLocally: (state, action) => {
      // For real-time updates from socket
      const updatedBoard = action.payload;
      state.boards = state.boards.map((b) =>
        b._id === updatedBoard._id ? updatedBoard : b
      );
      if (state.selectedBoard && state.selectedBoard._id === updatedBoard._id) {
        state.selectedBoard = { ...state.selectedBoard, ...updatedBoard };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Boards
      .addCase(fetchBoards.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBoards.fulfilled, (state, action) => {
        state.boards = action.payload;
        state.loading = false;
      })
      .addCase(fetchBoards.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Single Board
      .addCase(fetchSingleBoard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSingleBoard.fulfilled, (state, action) => {
        state.selectedBoard = action.payload;
        state.loading = false;
      })
      .addCase(fetchSingleBoard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Add Board
      .addCase(addBoard.fulfilled, (state, action) => {
        state.boards.unshift(action.payload);
      })
      // Edit Board
      .addCase(editBoard.fulfilled, (state, action) => {
        const updated = action.payload;
        state.boards = state.boards.map((b) => (b._id === updated._id ? updated : b));
        if (state.selectedBoard && state.selectedBoard._id === updated._id) {
          state.selectedBoard = updated;
        }
      })
      // Remove Board
      .addCase(removeBoard.fulfilled, (state, action) => {
        state.boards = state.boards.filter((b) => b._id !== action.payload);
        if (state.selectedBoard && state.selectedBoard._id === action.payload) {
          state.selectedBoard = null;
        }
      })
      // Invite Member
      .addCase(inviteMember.fulfilled, (state, action) => {
        const updated = action.payload;
        if (state.selectedBoard && state.selectedBoard._id === updated._id) {
          state.selectedBoard.members = updated.members;
        }
      })
      // Remove Member
      .addCase(removeMember.fulfilled, (state, action) => {
        const updated = action.payload;
        if (state.selectedBoard && state.selectedBoard._id === updated._id) {
          state.selectedBoard.members = updated.members;
        }
        // Remove from members list if open
        const removedUserId = action.meta.arg.userId;
        state.boardMembers = state.boardMembers.filter((m) => m._id !== removedUserId);
      })
      // Fetch Board Members
      .addCase(fetchBoardMembers.fulfilled, (state, action) => {
        state.boardMembers = action.payload;
      });
  },
});

export const { setFilters, clearSelectedBoard, updateBoardLocally } = boardSlice.actions;
export default boardSlice.reducer;
