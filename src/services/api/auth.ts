import { apiCall } from "./client";

export type AuthUser = {
  id?: number;
  username: string;
  password?: string | null;
  name: string;
  role: string;
  status: string;
};

export const authApi = {
  login(username: string, password: string) {
    return apiCall<AuthUser>("login_user", { username, password });
  },
  register(username: string, password: string, name: string) {
    return apiCall<number>("register_user", { username, password, name });
  },
};

