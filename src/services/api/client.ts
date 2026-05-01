import { invoke as tauriInvoke } from "@tauri-apps/api/core";

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

export async function apiCall<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const response = await tauriInvoke<unknown>(command, args);

  if (
    response !== null &&
    typeof response === "object" &&
    "success" in response &&
    typeof (response as { success: unknown }).success === "boolean"
  ) {
    const wrapped = response as ApiResponse<T>;
    if (wrapped.success) {
      return wrapped.data as T;
    }
    throw new Error(wrapped.error || "Unknown API error");
  }

  return response as T;
}

