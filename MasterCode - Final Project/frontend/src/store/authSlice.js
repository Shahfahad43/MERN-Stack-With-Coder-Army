// src/store/authSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../api/axiosInstance";

export const fetchCurrentUser = createAsyncThunk(
  "auth/fetchCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.get("/auth/me");
      return res.data?.user || res.data || null;
    } catch (err) {
      if (err?.response?.status === 401 || err?.status === 401) {
        return rejectWithValue(null);
      }
      return rejectWithValue(
        err?.response?.data?.message || err?.message || "Auth check failed",
      );
    }
  },
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (credentials, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.post("/auth/login", credentials);
      return res.data.user;
    } catch (err) {
      const message =
        typeof err === "string" ? err : err?.message || "Login failed";
      return rejectWithValue(message);
    }
  },
);

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.post("/auth/register", payload);
      return res.data.user;
    } catch (err) {
      const message =
        typeof err === "string" ? err : err?.message || "Registration failed";
      return rejectWithValue(message);
    }
  },
);

export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      await axiosInstance.post("/auth/logout");
      return null;
    } catch (err) {
      const message =
        typeof err === "string" ? err : err?.message || "Logout failed";
      return rejectWithValue(message);
    }
  },
);

export const updateUserProfile = createAsyncThunk(
  "auth/updateUserProfile",
  async (profileData, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.patch("/auth/profile", profileData);
      return res.data?.user || res.data;
    } catch (err) {
      const message =
        typeof err === "string"
          ? err
          : err?.message || "Failed to update profile";
      return rejectWithValue(message);
    }
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    status: "idle", // 'idle' | 'loading' | 'succeeded' | 'failed'
    error: null,
    initialized: false,
  },
  reducers: {
    addSolvedProblemLocal: (state, action) => {
      if (!state.user) return;
      const pid = String(action.payload || "");
      if (!pid) return;

      const existing = Array.isArray(state.user.solvedProblems)
        ? state.user.solvedProblems
        : [];

      const alreadySolved = existing.some((item) => {
        if (!item) return false;
        if (typeof item === "string") return item === pid;
        return (
          String(
            item.problemId || item._id || item.id || item.problem || "",
          ) === pid
        );
      });

      if (!alreadySolved) {
        state.user.solvedProblems = [...existing, { problemId: pid }];
      }
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload;
        state.initialized = true;
        state.error = null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.status = "succeeded";
        state.user = null;
        state.initialized = true;
      })
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error =
          typeof action.payload === "string"
            ? action.payload
            : action.error?.message || "Login failed";
      })
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.status = "succeeded";
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        if (action.payload) {
          state.user = { ...state.user, ...action.payload };
        }
      });
  },
});

export const { clearAuthError, addSolvedProblemLocal } = authSlice.actions;
export default authSlice.reducer;
