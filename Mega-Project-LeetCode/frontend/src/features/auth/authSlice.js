import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../api/axios";

// async thunks
export const registerUser = createAsyncThunk(
  "auth/register",
  async (userData, { rejectWithValue }) => {
    try {
      const res = await api.post("/auth/register", userData);
      return res.data.user;
    } catch (error) {
      1;
      return rejectWithValue(error.response?.data || "Registeration failed");
    }
  },
);

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const res = await api.post("/auth/login", credentials);
      return res.data.user;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Login failed!");
    }
  },
);

export const CheckAuth = createAsyncThunk(
  "/auth/check",
  async (_, { rejectWithValue }) => {
    // I have nothing to send for checking => useing "_"
    try {
      const { data } = await api.post("/auth/check");
      return data.user;
    } catch (error) {
      return rejectWithValue(error);
    }
  },
);

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await api.post("/auth/logout");
      return null;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Logout failed!");
    }
  },
);

// creating slice
const initialState = {
  user: null,
  isAuthenticated: false,
  status: "idle", // idle - loading - succeeded - failed
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // register
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.isAuthenticated = !!action.payload; // true
        state.user = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      //login user
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.isAuthenticated = !!action.payload; // true
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      // check user
      .addCase(CheckAuth.pending, (state) => {
        state.status = "loading";
        state.user = null;
      })
      .addCase(CheckAuth.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.isAuthenticated = !!action.payload;
        state.user = action.payload;
      })
      .addCase(CheckAuth.rejected, (state, action) => {
        ((state.status = "rejected"), (state.error = action.payload?.message));
        state.isAuthenticated = false;
      })
      // logout user
      .addCase(logoutUser.pending, (state) => {
        state.user = null; // clear immediately
        state.status = "loading";
        state.error = null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.status = "idle";
        ((state.user = null), (state.isAuthenticated = false));
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.status = "idle";
        state.error = action.payload;
        state.isAuthenticated = false;
        state.user = null;
      });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;
