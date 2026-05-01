use crate::db::database::Database;
use crate::response::ApiResponse;
use crate::tracking::application::service;
use crate::tracking::domain::model::ShipmentTracking;
use tauri::State;

#[tauri::command]
pub async fn add_tracking_log(
    db: State<'_, Database>,
    log: ShipmentTracking,
) -> Result<ApiResponse<String>, String> {
    Ok(
        service::add_tracking_log(&db.pool, log)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(e.to_string())),
    )
}

#[tauri::command]
pub async fn get_tracking_logs(
    db: State<'_, Database>,
    shipment_id: i64,
) -> Result<ApiResponse<Vec<ShipmentTracking>>, String> {
    Ok(
        service::get_tracking_logs(&db.pool, shipment_id)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(e.to_string())),
    )
}

