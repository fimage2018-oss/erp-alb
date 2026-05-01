use crate::db::Database;
use crate::error::AppError;
use crate::modules::tax_engine::{TaxInput, TaxResult};
use crate::response::ApiResponse;
use crate::auth::session::AuthSession;
use crate::auth::rbac;
use crate::shipment::application::service;
use crate::shipment::domain::model::{PettyCashItem, Shipment, ShipmentStatusHistory};
use tauri::State;

fn err_to_string(e: AppError) -> String {
    e.to_string()
}

#[tauri::command]
pub async fn calculate_tax_preview(input: TaxInput) -> Result<ApiResponse<TaxResult>, String> {
    tracing::info!("cmd_calculate_tax_preview");
    Ok(ApiResponse::ok(service::calculate_tax_preview(input)))
}

#[tauri::command]
pub async fn create_shipment(db: State<'_, Database>, shipment: Shipment) -> Result<ApiResponse<i64>, String> {
    tracing::info!(inv_no = %shipment.inv_no, "cmd_create_shipment");
    Ok(
        service::create_shipment(&db.pool, shipment)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| {
                tracing::warn!(error = %e, "cmd_create_shipment_failed");
                ApiResponse::err(err_to_string(e))
            }),
    )
}

#[tauri::command]
pub async fn update_shipment(db: State<'_, Database>, shipment: Shipment) -> Result<ApiResponse<()>, String> {
    tracing::info!(id = ?shipment.id, inv_no = %shipment.inv_no, "cmd_update_shipment");
    Ok(
        service::update_shipment(&db.pool, shipment)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| {
                tracing::warn!(error = %e, "cmd_update_shipment_failed");
                ApiResponse::err(err_to_string(e))
            }),
    )
}

#[tauri::command]
pub async fn delete_shipment(
    db: State<'_, Database>,
    session: State<'_, AuthSession>,
    id: i64,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, "cmd_delete_shipment");
    if let Err(e) = rbac::require_admin(&session) {
        return Ok(ApiResponse::err(e.to_string()));
    }
    Ok(
        service::delete_shipment(&db.pool, id)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| {
                tracing::warn!(error = %e, "cmd_delete_shipment_failed");
                ApiResponse::err(err_to_string(e))
            }),
    )
}

#[tauri::command]
pub async fn get_shipments(db: State<'_, Database>) -> Result<ApiResponse<Vec<Shipment>>, String> {
    Ok(
        service::get_shipments(&db.pool)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn get_shipments_detailed(db: State<'_, Database>) -> Result<ApiResponse<serde_json::Value>, String> {
    Ok(
        service::get_shipments_detailed(&db.pool)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn add_petty_cash(
    db: State<'_, Database>,
    date: String,
    description: String,
    amount: f64,
    category: String,
    transaction_type: String,
    status: String,
    requested_by: String,
    voucher_no: Option<String>,
    truck_type: Option<String>,
    license_plate: Option<String>,
    do_no: Option<String>,
    receiver: Option<String>,
    attachment_path: Option<String>,
) -> Result<ApiResponse<i64>, String> {
    tracing::info!(amount, category = %category, "cmd_add_petty_cash");
    Ok(
        service::add_petty_cash(
            &db.pool,
            service::AddPettyCashDto {
                date,
                description,
                amount,
                category,
                transaction_type,
                status,
                requested_by,
                voucher_no,
                truck_type,
                license_plate,
                do_no,
                receiver,
                attachment_path,
            },
        )
        .await
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, "cmd_add_petty_cash_failed");
            ApiResponse::err(err_to_string(e))
        }),
    )
}

#[tauri::command]
pub async fn get_petty_cash(db: State<'_, Database>) -> Result<ApiResponse<Vec<PettyCashItem>>, String> {
    Ok(
        service::get_petty_cash(&db.pool)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn update_petty_cash(
    db: State<'_, Database>,
    id: i64,
    date: String,
    description: String,
    amount: f64,
    category: String,
    voucher_no: Option<String>,
    truck_type: Option<String>,
    license_plate: Option<String>,
    receiver: Option<String>,
    attachment_path: Option<String>,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, "cmd_update_petty_cash");
    Ok(
        service::update_petty_cash(
            &db.pool,
            service::UpdatePettyCashDto {
                id,
                date,
                description,
                amount,
                category,
                voucher_no,
                truck_type,
                license_plate,
                receiver,
                attachment_path,
            },
        )
        .await
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, "cmd_update_petty_cash_failed");
            ApiResponse::err(err_to_string(e))
        }),
    )
}

#[tauri::command]
pub async fn delete_petty_cash(db: State<'_, Database>, id: i64) -> Result<ApiResponse<()>, String> {
    Ok(
        service::delete_petty_cash(&db.pool, id)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn approve_petty_cash(
    db: State<'_, Database>,
    id: i64,
    approved_by: String,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, approved_by = %approved_by, "cmd_approve_petty_cash");
    Ok(
        service::approve_petty_cash(&db.pool, id, approved_by)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| {
                tracing::warn!(error = %e, "cmd_approve_petty_cash_failed");
                ApiResponse::err(err_to_string(e))
            }),
    )
}

#[tauri::command]
pub async fn get_unassigned_shipments(db: State<'_, Database>) -> Result<ApiResponse<Vec<Shipment>>, String> {
    Ok(
        service::get_unassigned_shipments(&db.pool)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn assign_vendor(
    db: State<'_, Database>,
    shipment_id: i64,
    vendor_id: i64,
    fleet_type_id: i64,
    rent_price: f64,
    op_cost: f64,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(shipment_id, vendor_id, "cmd_assign_vendor");
    Ok(
        service::assign_vendor(
            &db.pool,
            service::AssignVendorDto {
                shipment_id,
                vendor_id,
                fleet_type_id,
                rent_price,
                op_cost,
            },
        )
        .await
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, "cmd_assign_vendor_failed");
            ApiResponse::err(err_to_string(e))
        }),
    )
}

#[tauri::command]
pub async fn unassign_vendor(db: State<'_, Database>, shipment_id: i64) -> Result<ApiResponse<()>, String> {
    Ok(
        service::unassign_vendor(&db.pool, shipment_id)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn add_shipment_assignment(
    db: State<'_, Database>,
    shipment_id: i64,
    vendor_id: i64,
    rent_price: f64,
    op_cost: f64,
    license_plate: String,
    use_pph23: bool,
) -> Result<ApiResponse<i64>, String> {
    tracing::info!(shipment_id, vendor_id, use_pph23, "cmd_add_shipment_assignment");
    Ok(
        service::add_shipment_assignment(
            &db.pool,
            service::AddShipmentAssignmentDto {
                shipment_id,
                vendor_id,
                rent_price,
                op_cost,
                license_plate,
                use_pph23,
            },
        )
        .await
        .map(ApiResponse::ok)
        .unwrap_or_else(|e| {
            tracing::warn!(error = %e, "cmd_add_shipment_assignment_failed");
            ApiResponse::err(err_to_string(e))
        }),
    )
}

#[tauri::command]
pub async fn delete_shipment_assignment(
    db: State<'_, Database>,
    assignment_id: i64,
) -> Result<ApiResponse<()>, String> {
    Ok(
        service::delete_shipment_assignment(&db.pool, assignment_id)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn get_shipment_assignments(
    db: State<'_, Database>,
    shipment_id: i64,
) -> Result<ApiResponse<serde_json::Value>, String> {
    Ok(
        service::get_shipment_assignments(&db.pool, shipment_id)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn get_payables_detailed(db: State<'_, Database>) -> Result<ApiResponse<serde_json::Value>, String> {
    Ok(
        service::get_payables_detailed(&db.pool)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn record_shipment_payment(
    db: State<'_, Database>,
    id: i64,
    amount: f64,
    is_cash: bool,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, amount, is_cash, "cmd_record_shipment_payment");
    Ok(
        service::record_shipment_payment(&db.pool, service::RecordPaymentDto { id, amount, is_cash })
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| {
                tracing::warn!(error = %e, "cmd_record_shipment_payment_failed");
                ApiResponse::err(err_to_string(e))
            }),
    )
}

#[tauri::command]
pub async fn record_assignment_payment(
    db: State<'_, Database>,
    session: State<'_, AuthSession>,
    id: i64,
    amount: f64,
    is_cash: bool,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, amount, is_cash, "cmd_record_assignment_payment");
    if let Err(e) = rbac::require_admin(&session) {
        return Ok(ApiResponse::err(e.to_string()));
    }
    Ok(
        service::record_assignment_payment(&db.pool, service::RecordPaymentDto { id, amount, is_cash })
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| {
                tracing::warn!(error = %e, "cmd_record_assignment_payment_failed");
                ApiResponse::err(err_to_string(e))
            }),
    )
}

#[tauri::command]
pub async fn update_shipment_status(
    db: State<'_, Database>,
    id: i64,
    status: String,
    updated_by: Option<String>,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, status = %status, updated_by = ?updated_by, "cmd_update_shipment_status");
    Ok(
        service::update_shipment_status(
            &db.pool,
            service::UpdateStatusDto {
                id,
                status,
                updated_by: Some(updated_by.unwrap_or_else(|| "SYSTEM".to_string())),
            },
        )
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn get_shipment_status_history(
    db: State<'_, Database>,
    shipment_id: i64,
) -> Result<ApiResponse<Vec<ShipmentStatusHistory>>, String> {
    tracing::info!(shipment_id, "cmd_get_shipment_status_history");
    Ok(
        service::get_shipment_status_history(&db.pool, shipment_id)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

#[tauri::command]
pub async fn update_assignment_status(
    db: State<'_, Database>,
    id: i64,
    status: String,
) -> Result<ApiResponse<()>, String> {
    Ok(
        service::update_assignment_status(
            &db.pool,
            service::UpdateStatusDto {
                id,
                status,
                updated_by: None,
            },
        )
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| ApiResponse::err(err_to_string(e))),
    )
}

