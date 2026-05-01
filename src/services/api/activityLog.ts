import { apiCall } from "./client";

export type ActivityLogItem = {
  id: number;
  user: string;
  action: string;
  entity: string;
  entity_id?: number | null;
  metadata?: string | null;
  timestamp: string;
};

export const activityLogApi = {
  getRecent(limit = 100) {
    return apiCall<ActivityLogItem[]>("get_recent_activity", { limit });
  },
};

