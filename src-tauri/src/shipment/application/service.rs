use crate::activity_log::application::service as activity_log_service;
use crate::modules::tax_engine::{TaxInput, TaxResult};
use crate::shipment::domain::model::{Shipment, ShipmentStatusHistory};
use crate::shipment::infrastructure::repository;
use crate::error::{AppError, AppResult};
use sqlx::SqlitePool;

pub struct AddPettyCashDto {
    pub date: String,
    pub description: String,
    pub amount: f64,
    pub category: String,
    pub transaction_type: String,
    pub status: String,
    pub requested_by: String,
    pub voucher_no: Option<String>,
    pub truck_type: Option<String>,
    pub license_plate: Option<String>,
    pub do_no: Option<String>,
    pub receiver: Option<String>,
    pub attachment_path: Option<String>,
}

pub struct UpdatePettyCashDto {
    pub id: i64,
    pub date: String,
    pub description: String,
    pub amount: f64,
    pub category: String,
    pub voucher_no: Option<String>,
    pub truck_type: Option<String>,
    pub license_plate: Option<String>,
    pub receiver: Option<String>,
    pub attachment_path: Option<String>,
}

pub struct AssignVendorDto {
    pub shipment_id: i64,
    pub vendor_id: i64,
    pub fleet_type_id: i64,
    pub rent_price: f64,
    pub op_cost: f64,
}

pub struct AddShipmentAssignmentDto {
    pub shipment_id: i64,
    pub vendor_id: i64,
    pub rent_price: f64,
    pub op_cost: f64,
    pub license_plate: String,
    pub use_pph23: bool,
}

pub struct RecordPaymentDto {
    pub id: i64,
    pub amount: f64,
    pub is_cash: bool,
}

pub struct UpdateStatusDto {
    pub id: i64,
    pub status: String,
    pub updated_by: Option<String>,
}

pub fn calculate_tax_preview(input: TaxInput) -> TaxResult {
    TaxResult::calculate(&input)
}

pub async fn create_shipment(pool: &SqlitePool, shipment: Shipment) -> AppResult<i64> {
    validate_shipment(&shipment)?;
    tracing::info!(inv_no = %shipment.inv_no, "create_shipment");
    let id = repository::insert_shipment(pool, &shipment).await?;
    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        "CREATE_SHIPMENT",
        "shipment",
        Some(id),
        Some(&format!("inv_no={}", shipment.inv_no)),
    )
    .await;
    Ok(id)
}

pub async fn update_shipment(pool: &SqlitePool, shipment: Shipment) -> AppResult<()> {
    validate_shipment(&shipment)?;
    repository::update_shipment(pool, &shipment).await
}

pub async fn delete_shipment(pool: &SqlitePool, id: i64) -> AppResult<()> {
    validate_id("shipment_id", id)?;
    repository::delete_shipment(pool, id).await
}

pub async fn get_shipments(pool: &SqlitePool) -> AppResult<Vec<Shipment>> {
    repository::get_shipments(pool).await
}

pub async fn get_shipments_detailed(pool: &SqlitePool) -> AppResult<serde_json::Value> {
    repository::get_shipments_detailed(pool).await
}

pub async fn add_petty_cash(
    pool: &SqlitePool,
    dto: AddPettyCashDto,
) -> AppResult<i64> {
    validate_petty_cash_add(&dto)?;
    repository::add_petty_cash(
        pool,
        dto.date,
        dto.description,
        dto.amount,
        dto.category,
        dto.transaction_type,
        dto.status,
        dto.requested_by,
        dto.voucher_no,
        dto.truck_type,
        dto.license_plate,
        dto.do_no,
        dto.receiver,
        dto.attachment_path,
    )
    .await
}

pub async fn get_petty_cash(pool: &SqlitePool) -> AppResult<Vec<crate::shipment::domain::model::PettyCashItem>> {
    repository::get_petty_cash(pool).await
}

pub async fn approve_petty_cash(pool: &SqlitePool, id: i64, approved_by: String) -> AppResult<()> {
    validate_id("petty_cash_id", id)?;
    validate_non_empty("approved_by", &approved_by)?;
    repository::approve_petty_cash(pool, id, approved_by).await
}

pub async fn update_petty_cash(
    pool: &SqlitePool,
    dto: UpdatePettyCashDto,
) -> AppResult<()> {
    validate_petty_cash_update(&dto)?;
    repository::update_petty_cash(
        pool,
        dto.id,
        dto.date,
        dto.description,
        dto.amount,
        dto.category,
        dto.voucher_no,
        dto.truck_type,
        dto.license_plate,
        dto.receiver,
        dto.attachment_path,
    )
    .await
}

pub async fn delete_petty_cash(pool: &SqlitePool, id: i64) -> AppResult<()> {
    validate_id("petty_cash_id", id)?;
    repository::delete_petty_cash(pool, id).await
}

pub async fn get_unassigned_shipments(pool: &SqlitePool) -> AppResult<Vec<Shipment>> {
    repository::get_unassigned_shipments(pool).await
}

pub async fn assign_vendor(
    pool: &SqlitePool,
    dto: AssignVendorDto,
) -> AppResult<()> {
    validate_assign_vendor(&dto)?;
    repository::assign_vendor(
        pool,
        dto.shipment_id,
        dto.vendor_id,
        dto.fleet_type_id,
        dto.rent_price,
        dto.op_cost,
    )
    .await
}

pub async fn unassign_vendor(pool: &SqlitePool, shipment_id: i64) -> AppResult<()> {
    validate_id("shipment_id", shipment_id)?;
    repository::unassign_vendor(pool, shipment_id).await
}

pub async fn add_shipment_assignment(
    pool: &SqlitePool,
    dto: AddShipmentAssignmentDto,
) -> AppResult<i64> {
    validate_add_assignment(&dto)?;
    let id = repository::add_shipment_assignment(
        pool,
        dto.shipment_id,
        dto.vendor_id,
        dto.rent_price,
        dto.op_cost,
        dto.license_plate,
        dto.use_pph23,
    )
    .await?;

    repository::set_shipment_status(pool, dto.shipment_id, "ASSIGNED").await?;
    Ok(id)
}

pub async fn delete_shipment_assignment(pool: &SqlitePool, assignment_id: i64) -> AppResult<()> {
    validate_id("assignment_id", assignment_id)?;
    let shipment_id = repository::get_shipment_id_for_assignment(pool, assignment_id).await?;
    repository::delete_shipment_assignment(pool, assignment_id).await?;

    let count = repository::count_assignments_for_shipment(pool, shipment_id).await?;
    if count == 0 {
        repository::set_shipment_status(pool, shipment_id, "NEW").await?;
    }
    Ok(())
}

pub async fn get_shipment_assignments(pool: &SqlitePool, shipment_id: i64) -> AppResult<serde_json::Value> {
    validate_id("shipment_id", shipment_id)?;
    repository::get_shipment_assignments(pool, shipment_id).await
}

pub async fn record_shipment_payment(pool: &SqlitePool, dto: RecordPaymentDto) -> AppResult<()> {
    validate_payment(&dto)?;
    tracing::info!(id = dto.id, amount = dto.amount, is_cash = dto.is_cash, "record_shipment_payment");
    let (current_paid, total, inv_no) = repository::get_shipment_payment_basis(pool, dto.id).await?;
    let new_paid = current_paid + dto.amount;
    let status = if new_paid >= total { "PAID" } else { "PARTIAL" };

    repository::update_shipment_paid_and_status(pool, dto.id, new_paid, status).await?;

    if dto.is_cash {
        let desc = format!("Pembayaran Piutang: {}", inv_no);
        let date = chrono::Local::now().format("%Y-%m-%d").to_string();
        repository::insert_system_petty_cash(pool, date, desc, dto.amount, "AR PAYMENT", "IN").await?;
    }

    Ok(())
}

pub async fn record_assignment_payment(pool: &SqlitePool, dto: RecordPaymentDto) -> AppResult<()> {
    validate_payment(&dto)?;
    tracing::info!(id = dto.id, amount = dto.amount, is_cash = dto.is_cash, "record_assignment_payment");
    let (current_paid, rent, op, is_pph, vendor_name, inv_no) =
        repository::get_assignment_payment_basis(pool, dto.id).await?;
    let total = rent + op - (if is_pph { rent * 0.02 } else { 0.0 });

    let new_paid = current_paid + dto.amount;
    let status = if new_paid >= total { "PAID" } else { "PARTIAL" };

    repository::update_assignment_paid_and_status(pool, dto.id, new_paid, status).await?;

    if dto.is_cash {
        let desc = format!("Pembayaran Hutang Vendor ({}): {}", vendor_name, inv_no);
        let date = chrono::Local::now().format("%Y-%m-%d").to_string();
        repository::insert_system_petty_cash(pool, date, desc, dto.amount, "AP PAYMENT", "OUT").await?;
    }

    Ok(())
}

pub async fn update_shipment_status(pool: &SqlitePool, dto: UpdateStatusDto) -> AppResult<()> {
    validate_status_update(&dto)?;
    let updated_by = dto
        .updated_by
        .clone()
        .ok_or_else(|| AppError::Validation("updated_by tidak boleh kosong".to_string()))?;
    validate_non_empty("updated_by", &updated_by)?;
    if !repository::shipment_exists(pool, dto.id).await? {
        return Err(AppError::Validation("shipment tidak ditemukan".to_string()));
    }
    let _ = repository::insert_shipment_status_history(pool, dto.id, &dto.status, &updated_by).await?;
    let _ = activity_log_service::log_action(
        pool,
        &updated_by,
        "UPDATE_STATUS",
        "shipment",
        Some(dto.id),
        Some(&format!("status={}", dto.status)),
    )
    .await;
    tracing::info!(shipment_id = dto.id, status = %dto.status, updated_by = %updated_by, "shipment_status_updated");
    Ok(())
}

pub async fn get_shipment_status_history(pool: &SqlitePool, shipment_id: i64) -> AppResult<Vec<ShipmentStatusHistory>> {
    validate_id("shipment_id", shipment_id)?;
    repository::get_shipment_status_history(pool, shipment_id).await
}

pub async fn update_assignment_status(pool: &SqlitePool, dto: UpdateStatusDto) -> AppResult<()> {
    validate_status_update(&dto)?;
    if dto.status == "PAID" {
        let (rent, op, is_pph) = repository::get_assignment_total_inputs(pool, dto.id).await?;
        let total = rent + op - (if is_pph { rent * 0.02 } else { 0.0 });
        repository::set_assignment_paid_to_total(pool, dto.id, total).await?;
    } else {
        repository::reset_assignment_payment(pool, dto.id, &dto.status).await?;
    }
    Ok(())
}

pub async fn get_payables_detailed(pool: &SqlitePool) -> AppResult<serde_json::Value> {
    repository::get_payables_detailed(pool).await
}

fn validate_non_empty(field: &str, value: &str) -> AppResult<()> {
    if value.trim().is_empty() {
        Err(AppError::Validation(format!("{} tidak boleh kosong", field)))
    } else {
        Ok(())
    }
}

fn validate_optional_non_empty(field: &str, value: &Option<String>) -> AppResult<()> {
    if let Some(v) = value {
        if v.trim().is_empty() {
            return Err(AppError::Validation(format!("{} tidak boleh string kosong", field)));
        }
    }
    Ok(())
}

fn validate_id(field: &str, value: i64) -> AppResult<()> {
    if value <= 0 {
        Err(AppError::Validation(format!("{} tidak valid", field)))
    } else {
        Ok(())
    }
}

fn validate_non_negative(field: &str, value: f64) -> AppResult<()> {
    if !value.is_finite() || value < 0.0 {
        Err(AppError::Validation(format!("{} tidak valid", field)))
    } else {
        Ok(())
    }
}

fn validate_shipment(s: &Shipment) -> AppResult<()> {
    validate_optional_non_empty("id", &s.id.map(|v| v.to_string()))?;
    validate_non_empty("inv_no", &s.inv_no)?;
    validate_optional_non_empty("awb", &s.awb)?;
    validate_non_empty("date", &s.date)?;
    validate_id("customer_id", s.customer_id)?;
    if let Some(v) = s.fleet_type_id {
        validate_id("fleet_type_id", v)?;
    }
    if let Some(v) = s.vendor_id {
        validate_id("vendor_id", v)?;
    }
    validate_non_empty("origin_address", &s.origin_address)?;
    validate_non_empty("dest_address", &s.dest_address)?;
    validate_non_empty("route", &s.route)?;
    validate_non_empty("goods", &s.goods)?;
    validate_non_negative("quantity", s.quantity)?;
    validate_non_empty("unit", &s.unit)?;
    validate_non_negative("sell_price", s.sell_price)?;
    validate_non_negative("rent_price", s.rent_price)?;
    validate_non_negative("op_cost", s.op_cost)?;
    validate_non_negative("tax_dpp", s.tax_dpp)?;
    validate_non_negative("tax_ppn", s.tax_ppn)?;
    validate_non_negative("tax_pph23", s.tax_pph23)?;
    validate_non_negative("total_invoice", s.total_invoice)?;
    validate_non_empty("status", &s.status)?;
    Ok(())
}

fn validate_petty_cash_add(dto: &AddPettyCashDto) -> AppResult<()> {
    validate_non_empty("date", &dto.date)?;
    validate_non_empty("description", &dto.description)?;
    validate_non_negative("amount", dto.amount)?;
    validate_non_empty("category", &dto.category)?;
    validate_non_empty("transaction_type", &dto.transaction_type)?;
    validate_non_empty("status", &dto.status)?;
    validate_non_empty("requested_by", &dto.requested_by)?;
    validate_optional_non_empty("voucher_no", &dto.voucher_no)?;
    validate_optional_non_empty("truck_type", &dto.truck_type)?;
    validate_optional_non_empty("license_plate", &dto.license_plate)?;
    validate_optional_non_empty("do_no", &dto.do_no)?;
    validate_optional_non_empty("receiver", &dto.receiver)?;
    validate_optional_non_empty("attachment_path", &dto.attachment_path)?;
    Ok(())
}

fn validate_petty_cash_update(dto: &UpdatePettyCashDto) -> AppResult<()> {
    validate_id("petty_cash_id", dto.id)?;
    validate_non_empty("date", &dto.date)?;
    validate_non_empty("description", &dto.description)?;
    validate_non_negative("amount", dto.amount)?;
    validate_non_empty("category", &dto.category)?;
    validate_optional_non_empty("voucher_no", &dto.voucher_no)?;
    validate_optional_non_empty("truck_type", &dto.truck_type)?;
    validate_optional_non_empty("license_plate", &dto.license_plate)?;
    validate_optional_non_empty("receiver", &dto.receiver)?;
    validate_optional_non_empty("attachment_path", &dto.attachment_path)?;
    Ok(())
}

fn validate_assign_vendor(dto: &AssignVendorDto) -> AppResult<()> {
    validate_id("shipment_id", dto.shipment_id)?;
    validate_id("vendor_id", dto.vendor_id)?;
    validate_id("fleet_type_id", dto.fleet_type_id)?;
    validate_non_negative("rent_price", dto.rent_price)?;
    validate_non_negative("op_cost", dto.op_cost)?;
    Ok(())
}

fn validate_add_assignment(dto: &AddShipmentAssignmentDto) -> AppResult<()> {
    validate_id("shipment_id", dto.shipment_id)?;
    validate_id("vendor_id", dto.vendor_id)?;
    validate_non_negative("rent_price", dto.rent_price)?;
    validate_non_negative("op_cost", dto.op_cost)?;
    validate_non_empty("license_plate", &dto.license_plate)?;
    Ok(())
}

fn validate_payment(dto: &RecordPaymentDto) -> AppResult<()> {
    validate_id("id", dto.id)?;
    if !dto.amount.is_finite() || dto.amount <= 0.0 {
        return Err(AppError::Validation("amount tidak valid".to_string()));
    }
    Ok(())
}

fn validate_status_update(dto: &UpdateStatusDto) -> AppResult<()> {
    validate_id("id", dto.id)?;
    validate_non_empty("status", &dto.status)?;
    Ok(())
}
