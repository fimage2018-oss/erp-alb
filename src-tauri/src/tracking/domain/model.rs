use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct ShipmentTracking {
    pub id: Option<i64>,
    pub shipment_id: i64,
    pub status: String,
    pub update_date: String,
    pub location: Option<String>,
    pub notes: Option<String>,
    pub updated_by: Option<String>,
}

