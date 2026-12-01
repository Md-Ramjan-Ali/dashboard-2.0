export interface UserProfile {
  id: string;
  userName: string;
  email: string;
  role: string;
  status: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  isVerified?: boolean;
  isPhoneVerified?: boolean;
  avatarUrl?: string;
  profilePhoto?: {
    id: string;
    url: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface User extends Partial<UserProfile> {
  sub?: string;
  userID?: number;
  role: string;
  iat?: number;
  exp?: number;
}

export interface AdminLoginPayload {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    user: UserProfile;
  };
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
}
