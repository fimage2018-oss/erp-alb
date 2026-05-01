use crate::error::{AppError, AppResult};
use crate::master::domain::model::{Customer, FleetType, Location, Vendor};
use sqlx::SqlitePool;

pub async fn get_customers(pool: &SqlitePool) -> AppResult<Vec<Customer>> {
    sqlx::query_as::<_, Customer>("SELECT * FROM customers ORDER BY name")
        .fetch_all(pool)
        .await
        .map_err(AppError::from)
}

pub async fn insert_customer(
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
    let res = sqlx::query(
        "INSERT INTO customers (
            name, legal_type, business_field, address, npwp, npwp_name, npwp_address, 
            is_pkp, pic_name, pic_title, email, phone, bank_name, bank_account, 
            bank_account_name, top
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(name)
    .bind(legal_type)
    .bind(business_field)
    .bind(address)
    .bind(npwp)
    .bind(npwp_name)
    .bind(npwp_address)
    .bind(is_pkp)
    .bind(pic_name)
    .bind(pic_title)
    .bind(email)
    .bind(phone)
    .bind(bank_name)
    .bind(bank_account)
    .bind(bank_account_name)
    .bind(top)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(res.last_insert_rowid())
}

pub async fn update_customer(
    pool: &SqlitePool,
    id: i64,
    name: String,
    legal_type: String,
    business_field: String,
    address: String,
) -> AppResult<()> {
    sqlx::query("UPDATE customers SET name=?, legal_type=?, business_field=?, address=? WHERE id=?")
        .bind(name)
        .bind(legal_type)
        .bind(business_field)
        .bind(address)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_vendors(pool: &SqlitePool) -> AppResult<Vec<Vendor>> {
    sqlx::query_as::<_, Vendor>("SELECT * FROM vendors ORDER BY name")
        .fetch_all(pool)
        .await
        .map_err(AppError::from)
}

pub async fn insert_vendor(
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
    let res = sqlx::query(
        "INSERT INTO vendors (name, legal_type, address, phone, pic_name, email, bank_info, bank_account_name, npwp) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(name)
    .bind(legal_type)
    .bind(address)
    .bind(phone)
    .bind(pic_name)
    .bind(email)
    .bind(bank_info)
    .bind(bank_account_name)
    .bind(npwp)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(res.last_insert_rowid())
}

pub async fn update_vendor(pool: &SqlitePool, id: i64, name: String, phone: String, address: String) -> AppResult<()> {
    sqlx::query("UPDATE vendors SET name=?, phone=?, address=? WHERE id=?")
        .bind(name)
        .bind(phone)
        .bind(address)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_fleet_types(pool: &SqlitePool) -> AppResult<Vec<FleetType>> {
    sqlx::query_as::<_, FleetType>("SELECT * FROM fleet_types ORDER BY name")
        .fetch_all(pool)
        .await
        .map_err(AppError::from)
}

pub async fn insert_fleet_type(pool: &SqlitePool, name: String, capacity: String, description: String) -> AppResult<i64> {
    let res = sqlx::query("INSERT INTO fleet_types (name, capacity, description) VALUES (?, ?, ?)")
        .bind(name)
        .bind(capacity)
        .bind(description)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(res.last_insert_rowid())
}

pub async fn update_fleet_type(
    pool: &SqlitePool,
    id: i64,
    name: String,
    capacity: String,
    description: String,
) -> AppResult<()> {
    sqlx::query("UPDATE fleet_types SET name=?, capacity=?, description=? WHERE id=?")
        .bind(name)
        .bind(capacity)
        .bind(description)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn get_locations(pool: &SqlitePool) -> AppResult<Vec<Location>> {
    sqlx::query_as::<_, Location>("SELECT * FROM locations ORDER BY island, province, city")
        .fetch_all(pool)
        .await
        .map_err(AppError::from)
}

pub async fn insert_location(pool: &SqlitePool, island: String, province: String, city: String) -> AppResult<i64> {
    let res = sqlx::query("INSERT INTO locations (island, province, city) VALUES (?, ?, ?)")
        .bind(island)
        .bind(province)
        .bind(city)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(res.last_insert_rowid())
}

pub async fn insert_fleet_type_simple(pool: &SqlitePool, name: String, capacity: String, description: String) -> AppResult<()> {
    let _ = insert_fleet_type(pool, name, capacity, description).await?;
    Ok(())
}

pub async fn insert_customer_simple(pool: &SqlitePool, name: &str, legal_type: &str, biz: &str, addr: &str) -> AppResult<()> {
    sqlx::query("INSERT INTO customers (name, legal_type, business_field, address) VALUES (?, ?, ?, ?)")
        .bind(name)
        .bind(legal_type)
        .bind(biz)
        .bind(addr)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn insert_vendor_simple(pool: &SqlitePool, name: &str, phone: &str, addr: &str) -> AppResult<()> {
    sqlx::query("INSERT INTO vendors (name, phone, address) VALUES (?, ?, ?)")
        .bind(name)
        .bind(phone)
        .bind(addr)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

pub async fn delete_master(pool: &SqlitePool, query: &str, id: i64) -> AppResult<()> {
    sqlx::query(query)
        .bind(id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

