use crate::db::database::Database;
use crate::error::{AppError, AppResult};
use serde_json::{Map, Value};
use sqlx::Row;
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

pub fn resolve_db_path(app_handle: &AppHandle) -> AppResult<PathBuf> {
    let app_dir = app_handle.path().app_data_dir().map_err(|e| AppError::Internal(e.to_string()))?;
    Ok(app_dir.join("alb_system.db"))
}

pub fn backup_database_file(db_path: &PathBuf, target_path: String) -> AppResult<PathBuf> {
    if !db_path.exists() {
        return Err(AppError::Validation("Database file not found".to_string()));
    }

    let target = PathBuf::from(target_path);
    let final_target = if target.is_dir() {
        target.join("alb_system_backup.db")
    } else {
        target
    };

    fs::copy(db_path, &final_target)
        .map_err(|e| AppError::Internal(format!("Failed to copy database: {}", e)))?;
    Ok(final_target)
}

pub fn restore_database_file(db_path: &PathBuf, source_path: String) -> AppResult<()> {
    let source = PathBuf::from(source_path);
    if !source.exists() {
        return Err(AppError::Validation("Source backup file not found".to_string()));
    }

    let app_dir = db_path
        .parent()
        .ok_or_else(|| AppError::Internal("Invalid app dir".to_string()))?;
    let backup_of_current = app_dir.join("alb_system.db.old");
    if db_path.exists() {
        fs::rename(db_path, &backup_of_current).map_err(|e| AppError::Internal(e.to_string()))?;
    }

    fs::copy(&source, db_path).map_err(|e| {
        if backup_of_current.exists() {
            let _ = fs::rename(&backup_of_current, db_path);
        }
        AppError::Internal(format!("Failed to restore database: {}", e))
    })?;

    Ok(())
}

pub async fn read_settings(db: &Database) -> AppResult<Value> {
    let rows = sqlx::query("SELECT key, value FROM settings")
        .fetch_all(&db.pool)
        .await
        .map_err(AppError::from)?;

    let mut settings = Map::new();
    for row in rows {
        let key: String = row.get("key");
        let value: String = row.get("value");
        settings.insert(key, Value::String(value));
    }

    Ok(Value::Object(settings))
}

pub async fn write_settings(db: &Database, settings: HashMap<String, String>) -> AppResult<()> {
    for (key, value) in settings {
        sqlx::query("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
            .bind(key)
            .bind(value)
            .execute(&db.pool)
            .await
            .map_err(AppError::from)?;
    }
    Ok(())
}

