use crate::error::{AppError, AppResult};
use crate::tracking::domain::model::ShipmentTracking;
use crate::tracking::infrastructure::repository;
use sqlx::SqlitePool;

pub async fn add_tracking_log(pool: &SqlitePool, log: ShipmentTracking) -> AppResult<String> {
    validate_tracking_log(&log)?;
    repository::insert_tracking_log(pool, &log).await?;
    repository::update_shipment_status(pool, log.shipment_id, &log.status).await?;
    Ok("Log tracking berhasil ditambahkan".to_string())
}

pub async fn get_tracking_logs(pool: &SqlitePool, shipment_id: i64) -> AppResult<Vec<ShipmentTracking>> {
    if shipment_id <= 0 {
        return Err(AppError::Validation("shipment_id tidak valid".to_string()));
    }
    repository::get_tracking_logs(pool, shipment_id).await
}

fn validate_tracking_log(log: &ShipmentTracking) -> AppResult<()> {
    if log.shipment_id <= 0 {
        return Err(AppError::Validation("shipment_id tidak valid".to_string()));
    }
    if log.status.trim().is_empty() {
        return Err(AppError::Validation("status tidak boleh kosong".to_string()));
    }
    if log.update_date.trim().is_empty() {
        return Err(AppError::Validation("update_date tidak boleh kosong".to_string()));
    }
    Ok(())
}

