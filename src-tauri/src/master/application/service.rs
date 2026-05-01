use crate::activity_log::application::service as activity_log_service;
use crate::error::{AppError, AppResult};
use crate::master::domain::model::{Customer, FleetType, Location, Vendor};
use crate::master::infrastructure::repository;
use sqlx::SqlitePool;

pub async fn get_customers(pool: &SqlitePool) -> AppResult<Vec<Customer>> {
    repository::get_customers(pool).await
}

pub async fn add_customer(
    pool: &SqlitePool,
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
) -> AppResult<i64> {
    if name.trim().is_empty() {
        return Err(AppError::Validation("name tidak boleh kosong".to_string()));
    }
    tracing::info!(name = %name, "master_service_add_customer");
    let id = repository::insert_customer(
        pool,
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
    .await?;

    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        "CREATE_CUSTOMER",
        "master",
        Some(id),
        None,
    )
    .await;

    Ok(id)
}

#[tracing::instrument(skip(pool), fields(id))]
pub async fn update_customer(pool: &SqlitePool, id: i64, name: String, legal_type: String, business_field: String, address: String) -> AppResult<()> {
    if id <= 0 {
        return Err(AppError::Validation("id tidak valid".to_string()));
    }
    repository::update_customer(pool, id, name, legal_type, business_field, address).await?;
    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        "UPDATE_CUSTOMER",
        "master",
        Some(id),
        None,
    )
    .await;
    Ok(())
}

pub async fn get_vendors(pool: &SqlitePool) -> AppResult<Vec<Vendor>> {
    repository::get_vendors(pool).await
}

pub async fn add_vendor(
    pool: &SqlitePool,
    name: String,
    legal_type: String,
    address: String,
    phone: String,
    pic_name: String,
    email: String,
    bank_info: String,
    bank_account_name: String,
    npwp: String,
) -> AppResult<i64> {
    if name.trim().is_empty() {
        return Err(AppError::Validation("name tidak boleh kosong".to_string()));
    }
    tracing::info!(name = %name, "master_service_add_vendor");
    let id = repository::insert_vendor(
        pool,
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
    .await?;
    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        "CREATE_VENDOR",
        "master",
        Some(id),
        None,
    )
    .await;
    Ok(id)
}

#[tracing::instrument(skip(pool), fields(id))]
pub async fn update_vendor(pool: &SqlitePool, id: i64, name: String, phone: String, address: String) -> AppResult<()> {
    if id <= 0 {
        return Err(AppError::Validation("id tidak valid".to_string()));
    }
    repository::update_vendor(pool, id, name, phone, address).await?;
    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        "UPDATE_VENDOR",
        "master",
        Some(id),
        None,
    )
    .await;
    Ok(())
}

pub async fn get_fleet_types(pool: &SqlitePool) -> AppResult<Vec<FleetType>> {
    repository::get_fleet_types(pool).await
}

pub async fn add_fleet_type(pool: &SqlitePool, name: String, capacity: String, description: String) -> AppResult<i64> {
    if name.trim().is_empty() {
        return Err(AppError::Validation("name tidak boleh kosong".to_string()));
    }
    tracing::info!(name = %name, "master_service_add_fleet_type");
    let id = repository::insert_fleet_type(pool, name, capacity, description).await?;
    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        "CREATE_FLEET_TYPE",
        "master",
        Some(id),
        None,
    )
    .await;
    Ok(id)
}

pub async fn update_fleet_type(pool: &SqlitePool, id: i64, name: String, capacity: String, description: String) -> AppResult<()> {
    if id <= 0 {
        return Err(AppError::Validation("id tidak valid".to_string()));
    }
    tracing::info!(id, name = %name, "master_service_update_fleet_type");
    repository::update_fleet_type(pool, id, name, capacity, description).await?;
    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        "UPDATE_FLEET_TYPE",
        "master",
        Some(id),
        None,
    )
    .await;
    Ok(())
}

pub async fn get_locations(pool: &SqlitePool) -> AppResult<Vec<Location>> {
    repository::get_locations(pool).await
}

pub async fn add_location(pool: &SqlitePool, island: String, province: String, city: String) -> AppResult<i64> {
    if island.trim().is_empty() || province.trim().is_empty() || city.trim().is_empty() {
        return Err(AppError::Validation("island/province/city tidak boleh kosong".to_string()));
    }
    tracing::info!(island = %island, province = %province, city = %city, "master_service_add_location");
    repository::insert_location(pool, island, province, city).await
}

pub async fn bulk_add_fleets(pool: &SqlitePool, data: String) -> AppResult<String> {
    let lines = data.lines();
    let mut count = 0;

    for line in lines {
        let trimmed = line.trim();
        if trimmed.is_empty() || !trimmed.contains(':') {
            continue;
        }

        let parts: Vec<&str> = trimmed.split(':').collect();
        if parts.len() >= 2 {
            let name = parts[0].trim().to_string();
            let desc_parts: Vec<&str> = parts[1].split(',').collect();
            let capacity = if desc_parts.len() >= 1 {
                desc_parts[0].trim().to_string()
            } else {
                "".to_string()
            };
            let description = if desc_parts.len() >= 2 {
                desc_parts[1..].join(",").trim().to_string()
            } else {
                parts[1].trim().to_string()
            };

            let _ = repository::insert_fleet_type_simple(pool, name, capacity, description).await?;
            count += 1;
        }
    }

    tracing::info!(count, "master_service_bulk_add_fleets");
    Ok(format!("Berhasil mengimport {} armada", count))
}

pub async fn bulk_add_customers(pool: &SqlitePool, data: String) -> AppResult<String> {
    let lines = data.lines();
    let mut count = 0;
    for line in lines {
        let parts: Vec<&str> = line.split('|').collect();
        if parts.len() >= 2 {
            let name = parts[0].trim();
            let legal_type = parts[1].trim();
            let biz = if parts.len() >= 3 { parts[2].trim() } else { "" };
            let addr = if parts.len() >= 4 { parts[3].trim() } else { "" };

            let _ = repository::insert_customer_simple(pool, name, legal_type, biz, addr).await?;
            count += 1;
        }
    }
    tracing::info!(count, "master_service_bulk_add_customers");
    Ok(format!("Berhasil mengimport {} pelanggan", count))
}

pub async fn bulk_add_vendors(pool: &SqlitePool, data: String) -> AppResult<String> {
    let lines = data.lines();
    let mut count = 0;
    for line in lines {
        let parts: Vec<&str> = line.split('|').collect();
        if parts.len() >= 2 {
            let name = parts[0].trim();
            let phone = parts[1].trim();
            let addr = if parts.len() >= 3 { parts[2].trim() } else { "" };

            let _ = repository::insert_vendor_simple(pool, name, phone, addr).await?;
            count += 1;
        }
    }
    tracing::info!(count, "master_service_bulk_add_vendors");
    Ok(format!("Berhasil mengimport {} vendor", count))
}

#[tracing::instrument(skip(pool), fields(id))]
pub async fn delete_master(pool: &SqlitePool, table: String, id: i64) -> AppResult<()> {
    let query = match table.as_str() {
        "customers" => "DELETE FROM customers WHERE id = ?",
        "vendors" => "DELETE FROM vendors WHERE id = ?",
        "fleet_types" => "DELETE FROM fleet_types WHERE id = ?",
        _ => return Err(AppError::Validation("Invalid table".into())),
    };
    repository::delete_master(pool, query, id).await?;
    let action = match table.as_str() {
        "customers" => "DELETE_CUSTOMER",
        "vendors" => "DELETE_VENDOR",
        "fleet_types" => "DELETE_FLEET_TYPE",
        _ => "DELETE_MASTER",
    };
    let _ = activity_log_service::log_action(
        pool,
        "SYSTEM",
        action,
        "master",
        Some(id),
        None,
    )
    .await;
    Ok(())
}

