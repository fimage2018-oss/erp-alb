use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct Customer {
    pub id: i64,
    pub name: String,
    pub legal_type: Option<String>,
    pub business_field: Option<String>,
    pub address: Option<String>,
    pub npwp: Option<String>,
    pub npwp_name: Option<String>,
    pub npwp_address: Option<String>,
    pub is_pkp: Option<i64>,
    pub pic_name: Option<String>,
    pub pic_title: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub bank_name: Option<String>,
    pub bank_account: Option<String>,
    pub bank_account_name: Option<String>,
    pub top: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct Vendor {
    pub id: i64,
    pub name: String,
    pub legal_type: Option<String>,
    pub address: Option<String>,
    pub phone: Option<String>,
    pub pic_name: Option<String>,
    pub email: Option<String>,
    pub bank_info: Option<String>,
    pub bank_account_name: Option<String>,
    pub npwp: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct FleetType {
    pub id: i64,
    pub name: String,
    pub capacity: String,
    pub description: String,
}

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct Location {
    pub id: i64,
    pub island: String,
    pub province: String,
    pub city: String,
}

