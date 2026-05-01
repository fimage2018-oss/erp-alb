use crate::error::{AppError, AppResult};
use crate::tracking::domain::model::ShipmentTracking;
use sqlx::SqlitePool;

pub async fn insert_tracking_log(pool: &SqlitePool, log: &ShipmentTracking) -> AppResult<()> {
    sqlx::query(
        "INSERT INTO shipment_tracking (shipment_id, status, update_date, location, notes, updated_by) 
         VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(log.shipment_id)
    .bind(&log.status)
    .bind(&log.update_date)
    .bind(log.location.as_deref())
    .bind(log.notes.as_deref())
    .bind(log.updated_by.as_deref())
    .execute(pool)
    .await
    .map_err(AppError::from)?;
    Ok(())
}

pub async fn update_shipment_status(pool: &SqlitePool, shipment_id: i64, status: &str) -> AppResult<()> {
    sqlx::query("UPDATE shipments SET status = ? WHERE id = ?")
        .bind(status)
        .bind(shipment_id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_tracking_logs(pool: &SqlitePool, shipment_id: i64) -> AppResult<Vec<ShipmentTracking>> {
    sqlx::query_as::<_, ShipmentTracking>(
        "SELECT * FROM shipment_tracking WHERE shipment_id = ? ORDER BY id DESC",
    )
    .bind(shipment_id)
    .fetch_all(pool)
    .await
    .map_err(AppError::from)
}

