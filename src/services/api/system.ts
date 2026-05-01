import { apiCall } from "./client";

export const systemApi = {
  getSettings() {
    return apiCall<any>("get_settings");
  },
  saveSettings(settings: Record<string, string>) {
    return apiCall<string>("save_settings", { settings });
  },
  getDbPath() {
    return apiCall<string>("get_db_path");
  },
  backupDatabase(targetPath: string) {
    return apiCall<string>("backup_database", { targetPath });
  },
  restoreDatabase(sourcePath: string) {
    return apiCall<string>("restore_database", { sourcePath });
  },
};

