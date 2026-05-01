use crate::shipment::domain::model::{PettyCashItem, Shipment, ShipmentStatusHistory};
use crate::error::{AppError, AppResult};
use sqlx::{Row, SqlitePool};

pub async fn insert_shipment(pool: &SqlitePool, shipment: &Shipment) -> AppResult<i64> {
    let result = sqlx::query(
        "INSERT INTO shipments (
            inv_no, awb, date, customer_id, fleet_type_id, vendor_id, 
            origin_address, dest_address, route, goods, quantity, unit,
            sell_price, rent_price, op_cost, tax_dpp, tax_ppn, tax_pph23, 
            total_invoice, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&shipment.inv_no)
    .bind(&shipment.awb)
    .bind(&shipment.date)
    .bind(shipment.customer_id)
    .bind(shipment.fleet_type_id)
    .bind(shipment.vendor_id)
    .bind(&shipment.origin_address)
    .bind(&shipment.dest_address)
    .bind(&shipment.route)
    .bind(&shipment.goods)
    .bind(shipment.quantity)
    .bind(&shipment.unit)
    .bind(shipment.sell_price)
    .bind(shipment.rent_price)
    .bind(shipment.op_cost)
    .bind(shipment.tax_dpp)
    .bind(shipment.tax_ppn)
    .bind(shipment.tax_pph23)
    .bind(shipment.total_invoice)
    .bind(&shipment.status)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(result.last_insert_rowid())
}

pub async fn update_shipment(pool: &SqlitePool, shipment: &Shipment) -> AppResult<()> {
    sqlx::query(
        "UPDATE shipments SET 
            inv_no = ?, awb = ?, date = ?, customer_id = ?, fleet_type_id = ?, 
            origin_address = ?, dest_address = ?, route = ?, goods = ?, 
            quantity = ?, unit = ?, sell_price = ?, tax_dpp = ?, tax_ppn = ?, 
            total_invoice = ?
         WHERE id = ?",
    )
    .bind(&shipment.inv_no)
    .bind(&shipment.awb)
    .bind(&shipment.date)
    .bind(shipment.customer_id)
    .bind(shipment.fleet_type_id)
    .bind(&shipment.origin_address)
    .bind(&shipment.dest_address)
    .bind(&shipment.route)
    .bind(&shipment.goods)
    .bind(shipment.quantity)
    .bind(&shipment.unit)
    .bind(shipment.sell_price)
    .bind(shipment.tax_dpp)
    .bind(shipment.tax_ppn)
    .bind(shipment.total_invoice)
    .bind(shipment.id)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(())
}

pub async fn delete_shipment(pool: &SqlitePool, id: i64) -> AppResult<()> {
    sqlx::query("DELETE FROM shipments WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_shipments(pool: &SqlitePool) -> AppResult<Vec<Shipment>> {
    sqlx::query_as::<_, Shipment>(
        "SELECT 
            s.id, s.inv_no, s.awb, s.date, s.customer_id, s.fleet_type_id, s.vendor_id,
            s.origin_address, s.dest_address, s.route, s.goods, s.quantity, s.unit,
            s.sell_price, s.rent_price, s.op_cost, s.tax_dpp, s.tax_ppn, s.tax_pph23, s.total_invoice,
            COALESCE(
                (SELECT h.status FROM shipment_status_history h WHERE h.shipment_id = s.id ORDER BY h.timestamp DESC, h.id DESC LIMIT 1),
                s.status
            ) as status
         FROM shipments s
         ORDER BY s.id DESC",
    )
        .fetch_all(pool)
        .await
        .map_err(AppError::from)
}

pub async fn get_shipments_detailed(pool: &SqlitePool) -> AppResult<serde_json::Value> {
    let rows = sqlx::query(
        "SELECT s.*, 
                c.name as customer_name, c.legal_type as customer_legal_type, 
                v.name as vendor_name, 
                f.name as fleet_type_name,
                COALESCE(
                    (SELECT h.status FROM shipment_status_history h WHERE h.shipment_id = s.id ORDER BY h.timestamp DESC, h.id DESC LIMIT 1),
                    s.status
                ) as latest_status,
                (SELECT COUNT(*) FROM shipment_assignments WHERE shipment_id = s.id) as assignment_count
         FROM shipments s 
         LEFT JOIN customers c ON s.customer_id = c.id
         LEFT JOIN vendors v ON s.vendor_id = v.id
         LEFT JOIN fleet_types f ON s.fleet_type_id = f.id
         ORDER BY s.id DESC",
    )
    .fetch_all(pool)
    .await
    .map_err(AppError::from)?;

    let mut result = Vec::new();
    for row in rows {
        let map = serde_json::json!({
            "id": row.get::<i64, _>("id"),
            "inv_no": row.get::<String, _>("inv_no"),
            "awb": row.get::<Option<String>, _>("awb"),
            "date": row.get::<String, _>("date"),
            "customer_id": row.get::<i64, _>("customer_id"),
            "customer_name": row.get::<Option<String>, _>("customer_name"),
            "customer_legal_type": row.get::<Option<String>, _>("customer_legal_type"),
            "vendor_name": row.get::<Option<String>, _>("vendor_name"),
            "vendor_id": row.get::<Option<i64>, _>("vendor_id"),
            "fleet_type_name": row.get::<Option<String>, _>("fleet_type_name"),
            "fleet_type_id": row.get::<Option<i64>, _>("fleet_type_id"),
            "route": row.get::<String, _>("route"),
            "status": row.get::<String, _>("latest_status"),
            "sell_price": row.get::<f64, _>("sell_price"),
            "rent_price": row.get::<f64, _>("rent_price"),
            "op_cost": row.get::<f64, _>("op_cost"),
            "total_invoice": row.get::<f64, _>("total_invoice"),
            "assignment_count": row.get::<i64, _>("assignment_count"),
            "goods": row.get::<String, _>("goods"),
            "quantity": row.get::<f64, _>("quantity"),
            "unit": row.get::<String, _>("unit"),
            "origin_address": row.get::<String, _>("origin_address"),
            "dest_address": row.get::<String, _>("dest_address"),
            "tax_dpp": row.get::<f64, _>("tax_dpp"),
            "tax_ppn": row.get::<f64, _>("tax_ppn"),
            "paid_amount": row.get::<f64, _>("paid_amount"),
        });
        result.push(map);
    }
    Ok(serde_json::Value::Array(result))
}

pub async fn add_petty_cash(
    pool: &SqlitePool,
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
) -> AppResult<i64> {
    let result = sqlx::query(
        "INSERT INTO petty_cash (
            date, description, amount, category, type, status, requested_by,
            voucher_no, truck_type, license_plate, do_no, receiver, attachment_path
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(date)
    .bind(description)
    .bind(amount)
    .bind(category)
    .bind(transaction_type)
    .bind(status)
    .bind(requested_by)
    .bind(voucher_no)
    .bind(truck_type)
    .bind(license_plate)
    .bind(do_no)
    .bind(receiver)
    .bind(attachment_path)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(result.last_insert_rowid())
}

pub async fn get_petty_cash(pool: &SqlitePool) -> AppResult<Vec<PettyCashItem>> {
    sqlx::query_as::<_, PettyCashItem>(
        "SELECT * FROM (
            SELECT id, date, description, amount, category, type as type_field, status, requested_by, approved_by,
                   voucher_no, truck_type, license_plate, do_no, receiver, attachment_path
            FROM petty_cash
         ) ORDER BY id DESC",
    )
    .fetch_all(pool)
    .await
    .map_err(AppError::from)
}

pub async fn approve_petty_cash(pool: &SqlitePool, id: i64, approved_by: String) -> AppResult<()> {
    sqlx::query("UPDATE petty_cash SET status = 'APPROVED', approved_by = ? WHERE id = ?")
        .bind(approved_by)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn update_petty_cash(
    pool: &SqlitePool,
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
) -> AppResult<()> {
    sqlx::query(
        "UPDATE petty_cash SET 
            date = ?, description = ?, amount = ?, category = ?, 
            voucher_no = ?, truck_type = ?, license_plate = ?, 
            receiver = ?, attachment_path = ?
         WHERE id = ?",
    )
    .bind(date)
    .bind(description)
    .bind(amount)
    .bind(category)
    .bind(voucher_no)
    .bind(truck_type)
    .bind(license_plate)
    .bind(receiver)
    .bind(attachment_path)
    .bind(id)
    .execute(pool)
    .await
    .map_err(AppError::from)?;
    Ok(())
}

pub async fn delete_petty_cash(pool: &SqlitePool, id: i64) -> AppResult<()> {
    sqlx::query("DELETE FROM petty_cash WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_unassigned_shipments(pool: &SqlitePool) -> AppResult<Vec<Shipment>> {
    sqlx::query_as::<_, Shipment>("SELECT * FROM shipments WHERE vendor_id IS NULL ORDER BY id DESC")
        .fetch_all(pool)
        .await
        .map_err(AppError::from)
}

pub async fn assign_vendor(
    pool: &SqlitePool,
    shipment_id: i64,
    vendor_id: i64,
    fleet_type_id: i64,
    rent_price: f64,
    op_cost: f64,
) -> AppResult<()> {
    sqlx::query(
        "UPDATE shipments SET vendor_id = ?, fleet_type_id = ?, rent_price = ?, op_cost = ?, status = 'ASSIGNED' WHERE id = ?",
    )
    .bind(vendor_id)
    .bind(fleet_type_id)
    .bind(rent_price)
    .bind(op_cost)
    .bind(shipment_id)
    .execute(pool)
    .await
    .map_err(AppError::from)?;
    Ok(())
}

pub async fn unassign_vendor(pool: &SqlitePool, shipment_id: i64) -> AppResult<()> {
    sqlx::query("UPDATE shipments SET vendor_id = NULL, rent_price = 0, op_cost = 0, status = 'NEW' WHERE id = ?")
        .bind(shipment_id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn add_shipment_assignment(
    pool: &SqlitePool,
    shipment_id: i64,
    vendor_id: i64,
    rent_price: f64,
    op_cost: f64,
    license_plate: String,
    use_pph23: bool,
) -> AppResult<i64> {
    let result = sqlx::query(
        "INSERT INTO shipment_assignments (shipment_id, vendor_id, rent_price, op_cost, license_plate, notes) 
         VALUES (?, ?, ?, ?, ?, ?)",
    )
    .bind(shipment_id)
    .bind(vendor_id)
    .bind(rent_price)
    .bind(op_cost)
    .bind(license_plate)
    .bind(if use_pph23 { "PPH23" } else { "" })
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(result.last_insert_rowid())
}

pub async fn set_shipment_status(pool: &SqlitePool, shipment_id: i64, status: &str) -> AppResult<()> {
    sqlx::query("UPDATE shipments SET status = ? WHERE id = ?")
        .bind(status)
        .bind(shipment_id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn shipment_exists(pool: &SqlitePool, shipment_id: i64) -> AppResult<bool> {
    let exists: i64 = sqlx::query_scalar("SELECT COUNT(1) FROM shipments WHERE id = ?")
        .bind(shipment_id)
        .fetch_one(pool)
        .await
        .map_err(AppError::from)?;
    Ok(exists > 0)
}

pub async fn insert_shipment_status_history(
    pool: &SqlitePool,
    shipment_id: i64,
    status: &str,
    updated_by: &str,
) -> AppResult<i64> {
    let result = sqlx::query(
        "INSERT INTO shipment_status_history (shipment_id, status, updated_by, timestamp)
         VALUES (?, ?, ?, datetime('now'))",
    )
    .bind(shipment_id)
    .bind(status)
    .bind(updated_by)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(result.last_insert_rowid())
}

pub async fn get_shipment_status_history(
    pool: &SqlitePool,
    shipment_id: i64,
) -> AppResult<Vec<ShipmentStatusHistory>> {
    sqlx::query_as::<_, ShipmentStatusHistory>(
        "SELECT id, shipment_id, status, updated_by, timestamp
         FROM shipment_status_history
         WHERE shipment_id = ?
         ORDER BY timestamp DESC, id DESC",
    )
    .bind(shipment_id)
    .fetch_all(pool)
    .await
    .map_err(AppError::from)
}

pub async fn get_shipment_id_for_assignment(pool: &SqlitePool, assignment_id: i64) -> AppResult<i64> {
    let row = sqlx::query("SELECT shipment_id FROM shipment_assignments WHERE id = ?")
        .bind(assignment_id)
        .fetch_one(pool)
        .await
        .map_err(AppError::from)?;

    Ok(Row::get(&row, "shipment_id"))
}

pub async fn delete_shipment_assignment(pool: &SqlitePool, assignment_id: i64) -> AppResult<()> {
    sqlx::query("DELETE FROM shipment_assignments WHERE id = ?")
        .bind(assignment_id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn count_assignments_for_shipment(pool: &SqlitePool, shipment_id: i64) -> AppResult<i64> {
    sqlx::query_scalar("SELECT COUNT(*) FROM shipment_assignments WHERE shipment_id = ?")
        .bind(shipment_id)
        .fetch_one(pool)
        .await
        .map_err(AppError::from)
}

pub async fn get_shipment_assignments(pool: &SqlitePool, shipment_id: i64) -> AppResult<serde_json::Value> {
    let rows = sqlx::query(
        "SELECT a.*, v.name as vendor_name 
         FROM shipment_assignments a 
         JOIN vendors v ON a.vendor_id = v.id 
         WHERE a.shipment_id = ?",
    )
    .bind(shipment_id)
    .fetch_all(pool)
    .await
    .map_err(AppError::from)?;

    let mut result = Vec::new();
    for row in rows {
        result.push(serde_json::json!({
            "id": row.get::<i64, _>("id"),
            "vendor_id": row.get::<i64, _>("vendor_id"),
            "vendor_name": row.get::<String, _>("vendor_name"),
            "rent_price": row.get::<f64, _>("rent_price"),
            "op_cost": row.get::<f64, _>("op_cost"),
            "license_plate": row.get::<Option<String>, _>("license_plate"),
            "use_pph23": row.get::<String, _>("notes") == "PPH23",
            "paid_amount": row.get::<f64, _>("paid_amount"),
            "status": row.get::<String, _>("status")
        }));
    }
    Ok(serde_json::Value::Array(result))
}

pub async fn get_shipment_payment_basis(pool: &SqlitePool, id: i64) -> AppResult<(f64, f64, String)> {
    let row = sqlx::query("SELECT paid_amount, total_invoice, inv_no FROM shipments WHERE id = ?")
        .bind(id)
        .fetch_one(pool)
        .await
        .map_err(AppError::from)?;

    Ok((row.get("paid_amount"), row.get("total_invoice"), row.get("inv_no")))
}

pub async fn update_shipment_paid_and_status(pool: &SqlitePool, id: i64, paid_amount: f64, status: &str) -> AppResult<()> {
    sqlx::query("UPDATE shipments SET paid_amount = ?, status = ? WHERE id = ?")
        .bind(paid_amount)
        .bind(status)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn insert_system_petty_cash(
    pool: &SqlitePool,
    date: String,
    description: String,
    amount: f64,
    category: &'static str,
    transaction_type: &'static str,
) -> AppResult<()> {
    sqlx::query("INSERT INTO petty_cash (date, description, amount, category, type, status, requested_by) VALUES (?, ?, ?, ?, ?, 'APPROVED', 'SYSTEM')")
        .bind(date)
        .bind(description)
        .bind(amount)
        .bind(category)
        .bind(transaction_type)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_assignment_payment_basis(pool: &SqlitePool, id: i64) -> AppResult<(f64, f64, f64, bool, String, String)> {
    let row = sqlx::query(
        "SELECT a.paid_amount, a.rent_price, a.op_cost, a.notes, v.name as vendor_name, s.inv_no 
                           FROM shipment_assignments a 
                           JOIN vendors v ON a.vendor_id = v.id 
                           JOIN shipments s ON a.shipment_id = s.id
                           WHERE a.id = ?",
    )
    .bind(id)
    .fetch_one(pool)
    .await
    .map_err(AppError::from)?;

    let current_paid: f64 = row.get("paid_amount");
    let rent: f64 = row.get("rent_price");
    let op: f64 = row.get("op_cost");
    let is_pph = row.get::<String, _>("notes") == "PPH23";
    let vendor_name: String = row.get("vendor_name");
    let inv_no: String = row.get("inv_no");

    Ok((current_paid, rent, op, is_pph, vendor_name, inv_no))
}

pub async fn update_assignment_paid_and_status(pool: &SqlitePool, id: i64, paid_amount: f64, status: &str) -> AppResult<()> {
    sqlx::query("UPDATE shipment_assignments SET paid_amount = ?, status = ? WHERE id = ?")
        .bind(paid_amount)
        .bind(status)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_assignment_total_inputs(pool: &SqlitePool, id: i64) -> AppResult<(f64, f64, bool)> {
    let row = sqlx::query("SELECT rent_price, op_cost, notes FROM shipment_assignments WHERE id = ?")
        .bind(id)
        .fetch_one(pool)
        .await
        .map_err(AppError::from)?;

    let rent: f64 = row.get("rent_price");
    let op: f64 = row.get("op_cost");
    let is_pph = row.get::<String, _>("notes") == "PPH23";
    Ok((rent, op, is_pph))
}

pub async fn set_assignment_paid_to_total(pool: &SqlitePool, id: i64, paid_amount: f64) -> AppResult<()> {
    sqlx::query("UPDATE shipment_assignments SET status = 'PAID', paid_amount = ? WHERE id = ?")
        .bind(paid_amount)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn reset_assignment_payment(pool: &SqlitePool, id: i64, status: &str) -> AppResult<()> {
    sqlx::query("UPDATE shipment_assignments SET status = ?, paid_amount = 0 WHERE id = ?")
        .bind(status)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn set_shipment_paid_status_to_total(pool: &SqlitePool, id: i64) -> AppResult<()> {
    sqlx::query("UPDATE shipments SET status = 'PAID', paid_amount = total_invoice WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn reset_shipment_payment(pool: &SqlitePool, id: i64, status: String) -> AppResult<()> {
    sqlx::query("UPDATE shipments SET status = ?, paid_amount = 0 WHERE id = ?")
        .bind(status)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_payables_detailed(pool: &SqlitePool) -> AppResult<serde_json::Value> {
    let rows = sqlx::query(
        "SELECT a.*, v.name as vendor_name, s.inv_no, s.date as shipment_date, s.route
         FROM shipment_assignments a
         JOIN vendors v ON a.vendor_id = v.id
         JOIN shipments s ON a.shipment_id = s.id
         ORDER BY a.id DESC",
    )
    .fetch_all(pool)
    .await
    .map_err(AppError::from)?;

    let mut result = Vec::new();
    for row in rows {
        let rent = row.get::<f64, _>("rent_price");
        let op = row.get::<f64, _>("op_cost");
        let is_pph = row.get::<String, _>("notes") == "PPH23";
        let net = rent + op - (if is_pph { rent * 0.02 } else { 0.0 });

        result.push(serde_json::json!({
            "id": row.get::<i64, _>("id"),
            "shipment_id": row.get::<i64, _>("shipment_id"),
            "inv_no": row.get::<String, _>("inv_no"),
            "shipment_date": row.get::<String, _>("shipment_date"),
            "route": row.get::<String, _>("route"),
            "vendor_name": row.get::<String, _>("vendor_name"),
            "license_plate": row.get::<Option<String>, _>("license_plate"),
            "rent_price": rent,
            "op_cost": op,
            "use_pph23": is_pph,
            "total_payable": net,
            "paid_amount": row.get::<f64, _>("paid_amount"),
            "status": row.get::<String, _>("status")
        }));
    }
    Ok(serde_json::Value::Array(result))
}

