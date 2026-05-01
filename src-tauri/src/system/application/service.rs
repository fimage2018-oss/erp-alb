use crate::db::database::Database;
use crate::error::AppResult;
use crate::system::infrastructure::repository;
use serde_json::Value;
use std::collections::HashMap;
use tauri::AppHandle;

pub fn backup_database(app_handle: &AppHandle, target_path: String) -> AppResult<String> {
    let db_path = repository::resolve_db_path(app_handle)?;
    let final_target = repository::backup_database_file(&db_path, target_path)?;
    Ok(format!("Backup berhasil disimpan di: {:?}", final_target))
}

pub fn restore_database(app_handle: &AppHandle, source_path: String) -> AppResult<String> {
    let db_path = repository::resolve_db_path(app_handle)?;
    repository::restore_database_file(&db_path, source_path)?;
    Ok("Restore berhasil. Silakan restart aplikasi untuk memuat data baru.".to_string())
}

pub fn get_db_path(app_handle: &AppHandle) -> AppResult<String> {
    let db_path = repository::resolve_db_path(app_handle)?;
    Ok(db_path.to_string_lossy().to_string())
}

pub async fn get_settings(db: &Database) -> AppResult<Value> {
    repository::read_settings(db).await
}

pub async fn save_settings(db: &Database, settings: HashMap<String, String>) -> AppResult<String> {
    repository::write_settings(db, settings).await?;
    Ok("Settings saved successfully".to_string())
}

