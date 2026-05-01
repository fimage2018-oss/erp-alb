use crate::activity_log::domain::model::ActivityLog;
use crate::activity_log::infrastructure::repository;
use crate::error::{AppError, AppResult};
use sqlx::SqlitePool;

pub async fn log_action(
    pool: &SqlitePool,
    user: &str,
    action: &str,
    entity: &str,
    entity_id: Option<i64>,
    metadata: Option<&str>,
) -> AppResult<i64> {
    if action.trim().is_empty() {
        return Err(AppError::Validation("action tidak boleh kosong".to_string()));
    }

    let normalized_user = if user.trim().is_empty() { "SYSTEM" } else { user };
    let normalized_entity = if entity.trim().is_empty() { "unknown" } else { entity };

    tracing::info!(
        user = %normalized_user,
        action = %action,
        entity = %normalized_entity,
        entity_id = ?entity_id,
        "activity_log_action"
    );

    repository::insert_log(
        pool,
        normalized_user,
        action,
        normalized_entity,
        entity_id,
        metadata,
    )
    .await
}

pub async fn get_recent_activity(pool: &SqlitePool, limit: Option<u32>) -> AppResult<Vec<ActivityLog>> {
    let lim = limit.unwrap_or(50).clamp(1, 200) as i64;
    repository::get_recent_logs(pool, lim).await
}

