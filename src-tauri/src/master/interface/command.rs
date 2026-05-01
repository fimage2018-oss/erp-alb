use crate::db::Database;
use crate::master::application::service;
use crate::master::domain::model::{Customer, FleetType, Location, Vendor};
use crate::response::ApiResponse;
use tauri::State;

fn map_service_result<T>(
    result: crate::error::AppResult<T>,
    event: &'static str,
) -> ApiResponse<T>
where
    T: serde::Serialize,
{
    match result {
        Ok(data) => ApiResponse::ok(data),
        Err(e) => {
            tracing::warn!(error = %e, event, "master_command_failed");
            ApiResponse::err(e.to_string())
        }
    }
}

#[tauri::command]
pub async fn get_customers(db: State<'_, Database>) -> Result<ApiResponse<Vec<Customer>>, String> {
    tracing::info!("cmd_get_customers");
    Ok(map_service_result(
        service::get_customers(&db.pool).await,
        "cmd_get_customers",
    ))
}

#[tauri::command]
pub async fn add_customer(
    db: State<'_, Database>,
    name: String,
    legal_type: String,
    business_field: String,
    address: String,
    npwp: String,
    npwp_name: String,
    npwp_address: String,
    is_pkp: i64,
    pic_name: String,
    pic_title: String,
    email: String,
    phone: String,
    bank_name: String,
    bank_account: String,
    bank_account_name: String,
    top: String,
) -> Result<ApiResponse<i64>, String> {
    tracing::info!(name = %name, "cmd_add_customer");
    Ok(map_service_result(
        service::add_customer(
            &db.pool,
            name,
            legal_type,
            business_field,
            address,
            npwp,
            npwp_name,
            npwp_address,
            is_pkp,
            pic_name,
            pic_title,
            email,
            phone,
            bank_name,
            bank_account,
            bank_account_name,
            top,
        )
        .await,
        "cmd_add_customer",
    ))
}

#[tauri::command]
pub async fn get_vendors(db: State<'_, Database>) -> Result<ApiResponse<Vec<Vendor>>, String> {
    tracing::info!("cmd_get_vendors");
    Ok(map_service_result(
        service::get_vendors(&db.pool).await,
        "cmd_get_vendors",
    ))
}

#[tauri::command]
pub async fn add_vendor(
    db: State<'_, Database>,
    name: String,
    legal_type: String,
    address: String,
    phone: String,
    pic_name: String,
    email: String,
    bank_info: String,
    bank_account_name: String,
    npwp: String,
) -> Result<ApiResponse<i64>, String> {
    tracing::info!(name = %name, "cmd_add_vendor");
    Ok(map_service_result(
        service::add_vendor(
            &db.pool,
            name,
            legal_type,
            address,
            phone,
            pic_name,
            email,
            bank_info,
            bank_account_name,
            npwp,
        )
        .await,
        "cmd_add_vendor",
    ))
}

#[tauri::command]
pub async fn get_fleet_types(db: State<'_, Database>) -> Result<ApiResponse<Vec<FleetType>>, String> {
    tracing::info!("cmd_get_fleet_types");
    Ok(map_service_result(
        service::get_fleet_types(&db.pool).await,
        "cmd_get_fleet_types",
    ))
}

#[tauri::command]
pub async fn add_fleet_type(
    db: State<'_, Database>,
    name: String,
    capacity: String,
    description: String,
) -> Result<ApiResponse<i64>, String> {
    tracing::info!(name = %name, "cmd_add_fleet_type");
    Ok(map_service_result(
        service::add_fleet_type(&db.pool, name, capacity, description).await,
        "cmd_add_fleet_type",
    ))
}

#[tauri::command]
pub async fn get_locations(db: State<'_, Database>) -> Result<ApiResponse<Vec<Location>>, String> {
    tracing::info!("cmd_get_locations");
    Ok(map_service_result(
        service::get_locations(&db.pool).await,
        "cmd_get_locations",
    ))
}

#[tauri::command]
pub async fn add_location(db: State<'_, Database>, island: String, province: String, city: String) -> Result<ApiResponse<i64>, String> {
    tracing::info!(island = %island, province = %province, city = %city, "cmd_add_location");
    Ok(map_service_result(
        service::add_location(&db.pool, island, province, city).await,
        "cmd_add_location",
    ))
}

#[tauri::command]
pub async fn bulk_add_fleets(db: State<'_, Database>, data: String) -> Result<ApiResponse<String>, String> {
    tracing::info!(payload_len = data.len(), "cmd_bulk_add_fleets");
    Ok(map_service_result(
        service::bulk_add_fleets(&db.pool, data).await,
        "cmd_bulk_add_fleets",
    ))
}

#[tauri::command]
pub async fn bulk_add_customers(db: State<'_, Database>, data: String) -> Result<ApiResponse<String>, String> {
    tracing::info!(payload_len = data.len(), "cmd_bulk_add_customers");
    Ok(map_service_result(
        service::bulk_add_customers(&db.pool, data).await,
        "cmd_bulk_add_customers",
    ))
}

#[tauri::command]
pub async fn bulk_add_vendors(db: State<'_, Database>, data: String) -> Result<ApiResponse<String>, String> {
    tracing::info!(payload_len = data.len(), "cmd_bulk_add_vendors");
    Ok(map_service_result(
        service::bulk_add_vendors(&db.pool, data).await,
        "cmd_bulk_add_vendors",
    ))
}

#[tauri::command]
pub async fn delete_master(db: State<'_, Database>, table: String, id: i64) -> Result<ApiResponse<()>, String> {
    tracing::info!(table = %table, id, "cmd_delete_master");
    Ok(map_service_result(
        service::delete_master(&db.pool, table, id).await,
        "cmd_delete_master",
    ))
}

#[tauri::command]
pub async fn update_customer(
    db: State<'_, Database>,
    id: i64,
    name: String,
    legal_type: String,
    business_field: String,
    address: String,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, name = %name, "cmd_update_customer");
    Ok(map_service_result(
        service::update_customer(&db.pool, id, name, legal_type, business_field, address).await,
        "cmd_update_customer",
    ))
}

#[tauri::command]
pub async fn update_vendor(
    db: State<'_, Database>,
    id: i64,
    name: String,
    phone: String,
    address: String,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, name = %name, "cmd_update_vendor");
    Ok(map_service_result(
        service::update_vendor(&db.pool, id, name, phone, address).await,
        "cmd_update_vendor",
    ))
}

#[tauri::command]
pub async fn update_fleet_type(
    db: State<'_, Database>,
    id: i64,
    name: String,
    capacity: String,
    description: String,
) -> Result<ApiResponse<()>, String> {
    tracing::info!(id, name = %name, "cmd_update_fleet_type");
    Ok(map_service_result(
        service::update_fleet_type(&db.pool, id, name, capacity, description).await,
        "cmd_update_fleet_type",
    ))
}

