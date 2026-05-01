use crate::activity_log::domain::model::ActivityLog;
use crate::error::{AppError, AppResult};
use sqlx::SqlitePool;

pub async fn insert_log(
    pool: &SqlitePool,
    user: &str,
    action: &str,
    entity: &str,
    entity_id: Option<i64>,
    metadata: Option<&str>,
) -> AppResult<i64> {
    let result = sqlx::query(
        "INSERT INTO activity_logs (user, action, entity, entity_id, metadata, timestamp)
         VALUES (?, ?, ?, ?, ?, datetime('now'))",
    )
    .bind(user)
    .bind(action)
    .bind(entity)
    .bind(entity_id)
    .bind(metadata)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(result.last_insert_rowid())
}

pub async fn get_recent_logs(pool: &SqlitePool, limit: i64) -> AppResult<Vec<ActivityLog>> {
    sqlx::query_as::<_, ActivityLog>(
        "SELECT id, user, action, entity, entity_id, metadata, timestamp
         FROM activity_logs
         ORDER BY timestamp DESC, id DESC
         LIMIT ?",
    )
    .bind(limit)
    .fetch_all(pool)
    .await
    .map_err(AppError::from)
}

pub async fn get_logs_by_entity(
    pool: &SqlitePool,
    entity: &str,
    entity_id: i64,
) -> AppResult<Vec<ActivityLog>> {
    sqlx::query_as::<_, ActivityLog>(
        "SELECT id, user, action, entity, entity_id, metadata, timestamp
         FROM activity_logs
         WHERE entity = ? AND entity_id = ?
         ORDER BY timestamp DESC, id DESC",
    )
    .bind(entity)
    .bind(entity_id)
    .fetch_all(pool)
    .await
    .map_err(AppError::from)
}

