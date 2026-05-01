use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct Shipment {
    pub id: Option<i64>,
    pub inv_no: String,
    pub awb: Option<String>,
    pub date: String,
    pub customer_id: i64,
    pub fleet_type_id: Option<i64>,
    pub vendor_id: Option<i64>,
    pub origin_address: String,
    pub dest_address: String,
    pub route: String,
    pub goods: String,
    pub quantity: f64,
    pub unit: String,
    pub sell_price: f64,
    pub rent_price: f64,
    pub op_cost: f64,
    pub tax_dpp: f64,
    pub tax_ppn: f64,
    pub tax_pph23: f64,
    pub total_invoice: f64,
    pub status: String,
}

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct PettyCashItem {
    pub id: i64,
    pub date: String,
    pub description: String,
    pub amount: f64,
    pub category: String,
    pub type_field: String,
    pub status: String,
    pub requested_by: Option<String>,
    pub approved_by: Option<String>,
    pub voucher_no: Option<String>,
    pub truck_type: Option<String>,
    pub license_plate: Option<String>,
    pub do_no: Option<String>,
    pub receiver: Option<String>,
    pub attachment_path: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct ShipmentStatusHistory {
    pub id: i64,
    pub shipment_id: i64,
    pub status: String,
    pub updated_by: String,
    pub timestamp: String,
}

