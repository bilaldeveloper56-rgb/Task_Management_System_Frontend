import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as api from "../api/api";

export const checkAuth = createAsyncThunk("auth/checkAuth", async (_, thunkAPI) => {
  try {
    const response = await api.getProfile();
    return response.data; // response is { success: true, data: user }
  } catch (error) {
    return thunkAPI.rejectWithValue(
      error.response?.data?.message || "Not authenticated"
    );
  }
});

export const login = createAsyncThunk("auth/login", async (credentials, thunkAPI) => {
  try {
    const response = await api.loginUser(credentials);
    return response.data; // response is { message, data: user }
  } catch (error) {
    return thunkAPI.rejectWithValue(
      error.response?.data?.message || "Invalid credentials"
    );
  }
});

export const register = createAsyncThunk("auth/register", async (userData, thunkAPI) => {
  try {
    const response = await api.registerUser(userData);
    return response.data; // response is { message, data: user }
  } catch (error) {
    return thunkAPI.rejectWithValue(
      error.response?.data?.message || "Registration failed"
    );
  }
});

export const logout = createAsyncThunk("auth/logout", async (_, thunkAPI) => {
  try {
    await api.logoutUser();
    return null;
  } catch (error) {
    return thunkAPI.rejectWithValue(
      error.response?.data?.message || "Logout failed"
    );
  }
});

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (profileData, thunkAPI) => {
    try {
      const response = await api.updateProfile(profileData);
      return response.data; // response is { success: true, data: user }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Profile update failed"
      );
    }
  }
);

export const updateAvatar = createAsyncThunk(
  "auth/updateAvatar",
  async ({ formData, onUploadProgress }, thunkAPI) => {
    try {
      const response = await api.updateAvatar(formData, onUploadProgress);
      return response.data; // response is { success: true, data: user }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Avatar update failed"
      );
    }
  }
);

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: false, // Default to false so cached persisted state renders immediately
  error: null,
  uploadProgress: 0,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUploadProgress: (state, action) => {
      state.uploadProgress = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateUserLocally: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      // Check Auth
      .addCase(checkAuth.pending, (state) => {
        if (!state.user) {
          state.loading = true;
        }
      })
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
        state.error = null;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.loading = false;
      })
      // Login
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Register
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state) => {
        // Registration does not auto-login in this backend (returns user data)
        state.loading = false;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.loading = false;
        state.error = null;
      })
      // Update Profile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.error = action.payload;
      })
      // Update Avatar
      .addCase(updateAvatar.fulfilled, (state, action) => {
        state.user = action.payload;
        state.uploadProgress = 0;
        state.error = null;
      })
      .addCase(updateAvatar.rejected, (state, action) => {
        state.uploadProgress = 0;
        state.error = action.payload;
      });
  },
});

export const { setUploadProgress, clearError, updateUserLocally } = authSlice.actions;
export default authSlice.reducer;
