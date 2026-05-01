use crate::error::{AppError, AppResult};
use sqlx::SqlitePool;

#[derive(Debug, sqlx::FromRow)]
pub struct UserLoginRow {
    pub id: Option<i64>,
    pub username: String,
    pub password: String,
    pub name: String,
    pub role: String,
    pub status: String,
}

pub async fn find_user_login_row(pool: &SqlitePool, username: &str) -> AppResult<Option<UserLoginRow>> {
    let user = sqlx::query_as::<_, UserLoginRow>("SELECT id, username, password, name, role, status FROM users WHERE username = ?")
        .bind(username)
        .fetch_optional(pool)
        .await
        .map_err(AppError::from)?;

    Ok(user)
}

pub async fn username_exists(pool: &SqlitePool, username: &str) -> AppResult<bool> {
    let exists: bool = sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM users WHERE username = ?)")
        .bind(username)
        .fetch_one(pool)
        .await
        .map_err(AppError::from)?;

    Ok(exists)
}

pub async fn insert_user(pool: &SqlitePool, username: String, password_hash: String, name: String) -> AppResult<i64> {
    let result = sqlx::query(
        "INSERT INTO users (username, password, name, role, status) VALUES (?, ?, ?, 'Staff', 'ACTIVE')",
    )
    .bind(username)
    .bind(password_hash)
    .bind(name)
    .execute(pool)
    .await
    .map_err(AppError::from)?;

    Ok(result.last_insert_rowid())
}

pub async fn update_user_password_hash(pool: &SqlitePool, user_id: i64, password_hash: String) -> AppResult<()> {
    sqlx::query("UPDATE users SET password = ? WHERE id = ?")
        .bind(password_hash)
        .bind(user_id)
        .execute(pool)
        .await
        .map_err(AppError::from)?;
    Ok(())
}

