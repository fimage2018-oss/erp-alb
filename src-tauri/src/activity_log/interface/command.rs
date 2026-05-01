use crate::activity_log::application::service;
use crate::activity_log::domain::model::ActivityLog;
use crate::db::Database;
use crate::response::ApiResponse;
use tauri::State;

#[tauri::command]
pub async fn get_recent_activity(
    db: State<'_, Database>,
    limit: Option<u32>,
) -> Result<ApiResponse<Vec<ActivityLog>>, String> {
    tracing::info!(limit = ?limit, "cmd_get_recent_activity");
    Ok(
        service::get_recent_activity(&db.pool, limit)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(e.to_string())),
    )
}

