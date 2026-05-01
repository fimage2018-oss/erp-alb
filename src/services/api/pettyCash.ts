import { apiCall } from "./client";

export const pettyCashApi = {
  getAll() {
    return apiCall<any[]>("get_petty_cash");
  },
  add(payload: Record<string, unknown>) {
    return apiCall<number>("add_petty_cash", payload);
  },
  update(payload: Record<string, unknown>) {
    return apiCall<void>("update_petty_cash", payload);
  },
  delete(id: number) {
    return apiCall<void>("delete_petty_cash", { id });
  },
};

