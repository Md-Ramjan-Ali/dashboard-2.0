import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import { User, AuthState } from "@/types/auth.types";

// Safely retrieve token from cookies (works in browser & SSR)
const getInitialToken = (): string | null => {
  if (typeof window !== "undefined") {
    return Cookies.get("accessToken") || null;
  }
  return null;
};

// Safely decode token on startup
const getInitialUser = (token: string | null): User | null => {
  if (!token) return null;
  try {
    return jwtDecode<User>(token);
  } catch (error) {
    console.error("Invalid token in cookies", error);
    if (typeof window !== "undefined") {
      Cookies.remove("accessToken");
      Cookies.remove("refreshToken");
    }
    return null;
  }
};

const token = getInitialToken();
const user = getInitialUser(token);

const initialState: AuthState = {
  token: token,
  user: user,
  isAuthenticated: !!token,
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        accessToken: string;
        refreshToken?: string;
        user?: User;
      }>
    ) => {
      const { accessToken, refreshToken, user: userData } = action.payload;
      state.token = accessToken;
      state.isAuthenticated = true;
      try {
        const decoded = jwtDecode<User>(accessToken);
        state.user = userData ? { ...decoded, ...userData } : decoded;
        Cookies.set("accessToken", accessToken, {
          expires: 7,
          sameSite: "lax",
        });
        if (refreshToken) {
          Cookies.set("refreshToken", refreshToken, {
            expires: 7,
            sameSite: "lax",
          });
        }
      } catch (error) {
        console.error("Failed to decode token", error);
      }
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = { ...(state.user || {}), ...action.payload };
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      Cookies.remove("accessToken");
      Cookies.remove("refreshToken");
    },
  },
});

export const { setCredentials, setUser, logout } = authSlice.actions;
export default authSlice.reducer;
