use crate::db::database::Database;
use crate::response::ApiResponse;
use crate::system::application::service;
use serde_json::Value;
use std::collections::HashMap;
use tauri::{AppHandle, State};

#[tauri::command]
pub async fn backup_database(app_handle: AppHandle, target_path: String) -> Result<ApiResponse<String>, String> {
    tracing::info!(target_path = %target_path, "cmd_backup_database");
    Ok(service::backup_database(&app_handle, target_path)
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| ApiResponse::err(e.to_string())))
}

#[tauri::command]
pub async fn restore_database(app_handle: AppHandle, source_path: String) -> Result<ApiResponse<String>, String> {
    tracing::info!(source_path = %source_path, "cmd_restore_database");
    Ok(service::restore_database(&app_handle, source_path)
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| ApiResponse::err(e.to_string())))
}

#[tauri::command]
pub async fn get_db_path(app_handle: AppHandle) -> Result<ApiResponse<String>, String> {
    Ok(service::get_db_path(&app_handle)
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| ApiResponse::err(e.to_string())))
}

#[tauri::command]
pub async fn get_settings(db: State<'_, Database>) -> Result<ApiResponse<Value>, String> {
    Ok(service::get_settings(&db)
        .await
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| ApiResponse::err(e.to_string())))
}

#[tauri::command]
pub async fn save_settings(
    db: State<'_, Database>,
    settings: HashMap<String, String>,
) -> Result<ApiResponse<String>, String> {
    Ok(service::save_settings(&db, settings)
        .await
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| ApiResponse::err(e.to_string())))
}

