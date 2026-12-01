import { baseApi } from "@/redux/api/baseApi";
import { TAG_TYPES } from "@/redux/api/tagTypes";
import { setCredentials, logout } from "@/redux/slices/authSlice";
import {
  AdminLoginPayload,
  UserProfile,
  AdminLoginResponse,
} from "@/types/auth.types";

export type { AdminLoginPayload, UserProfile, AdminLoginResponse };

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // 1. Admin Login
    adminLogin: builder.mutation<AdminLoginResponse, AdminLoginPayload>({
      query: (credentials) => ({
        url: "/auth/admin/login",
        method: "POST",
        body: credentials,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data?.accessToken) {
            dispatch(
              setCredentials({
                accessToken: data.data.accessToken,
                refreshToken: data.data.refreshToken,
                user: data.data.user,
              })
            );
          }
        } catch {
          // Handled in component
        }
      },
      invalidatesTags: [TAG_TYPES.AUTH],
    }),

    // 2. Get Logged-in Admin Profile
    getProfile: builder.query<{ success: boolean; data: UserProfile }, void>({
      query: () => ({
        url: "/auth/profile",
        method: "GET",
      }),
      providesTags: [TAG_TYPES.AUTH],
    }),

    // 3. Update Profile
    updateProfile: builder.mutation<
      { success: boolean; data: UserProfile },
      Partial<UserProfile>
    >({
      query: (data) => ({
        url: "/auth/profile",
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: [TAG_TYPES.AUTH],
    }),

    // 4. Logout
    logout: builder.mutation<{ success: boolean; message: string }, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(logout());
        } catch {
          // Handled in component
        }
      },
      invalidatesTags: [TAG_TYPES.AUTH],
    }),

    // 5. Change Password
    changePassword: builder.mutation<
      { success: boolean; message: string },
      { oldPassword: string; newPassword: string }
    >({
      query: (data) => ({
        url: "/auth/change-password",
        method: "POST",
        body: data,
      }),
    }),
  }),
});

export const {
  useAdminLoginMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useLogoutMutation,
} = authApi;
