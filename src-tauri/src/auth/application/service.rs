use crate::auth::domain::model::User;
use crate::auth::infrastructure::repository;
use crate::auth::rbac;
use crate::auth::security;
use crate::activity_log::application::service as activity_log_service;
use crate::error::{AppError, AppResult};
use sqlx::SqlitePool;

pub async fn login_user(pool: &SqlitePool, username: String, password: String) -> AppResult<User> {
    if username.trim().is_empty() {
        return Err(AppError::Validation("Username atau Password salah.".to_string()));
    }
    if password.trim().is_empty() {
        return Err(AppError::Validation("Username atau Password salah.".to_string()));
    }

    let row = repository::find_user_login_row(pool, &username).await?;
    let Some(row) = row else {
        return Err(AppError::Validation("Username atau Password salah.".to_string()));
    };

    let verified = if security::looks_like_hash(&row.password) {
        security::verify_password(&password, &row.password)?
    } else {
        // Backward compatibility: support legacy plain-text passwords, then upgrade to hash on success.
        let verified = row.password == password;
        if verified {
            if let Some(id) = row.id {
                let new_hash = security::hash_password(&password)?;
                let _ = repository::update_user_password_hash(pool, id, new_hash).await;
            }
        }
        verified
    };

    if !verified {
        return Err(AppError::Validation("Username atau Password salah.".to_string()));
    }

    if row.status != "ACTIVE" {
        return Err(AppError::Validation(
            "Akun Anda tidak aktif atau sedang menunggu verifikasi.".to_string(),
        ));
    }

    let user = User {
        id: row.id,
        username: row.username,
        password: None,
        name: row.name,
        role: rbac::normalize_role(&row.role),
        status: row.status,
    };

    let _ = activity_log_service::log_action(
        pool,
        &user.username,
        "LOGIN",
        "auth",
        user.id,
        None,
    )
    .await;

    Ok(user)
}

pub async fn register_user(pool: &SqlitePool, username: String, password: String, name: String) -> AppResult<i64> {
    if username.trim().is_empty() {
        return Err(AppError::Validation("username tidak boleh kosong".to_string()));
    }
    if password.trim().is_empty() {
        return Err(AppError::Validation("password tidak boleh kosong".to_string()));
    }
    if password.trim().len() < 8 {
        return Err(AppError::Validation("password terlalu lemah (minimal 8 karakter)".to_string()));
    }
    if name.trim().is_empty() {
        return Err(AppError::Validation("name tidak boleh kosong".to_string()));
    }

    let exists = repository::username_exists(pool, &username).await?;
    if exists {
        return Err(AppError::Validation("Username sudah terdaftar.".to_string()));
    }

    let password_hash = security::hash_password(&password)?;
    repository::insert_user(pool, username, password_hash, name).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::Row;

    async fn setup_test_pool() -> SqlitePool {
        let pool = SqlitePool::connect("sqlite::memory:")
            .await
            .expect("failed to create in-memory sqlite pool");

        sqlx::query(
            "CREATE TABLE users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                status TEXT NOT NULL
            )",
        )
        .execute(&pool)
        .await
        .expect("failed to create users table");

        pool
    }

    #[tokio::test]
    async fn register_user_success_hashes_password() {
        let pool = setup_test_pool().await;

        let id = register_user(
            &pool,
            "tester".to_string(),
            "password123".to_string(),
            "Test User".to_string(),
        )
        .await
        .expect("register should succeed");

        assert!(id > 0);

        let row = sqlx::query("SELECT password FROM users WHERE id = ?")
            .bind(id)
            .fetch_one(&pool)
            .await
            .expect("expected inserted user");

        let stored_password: String = row.get("password");
        assert_ne!(stored_password, "password123");
        assert!(stored_password.starts_with("$argon2"));
    }

    #[tokio::test]
    async fn register_user_validation_fails_on_weak_password() {
        let pool = setup_test_pool().await;

        let err = register_user(
            &pool,
            "tester".to_string(),
            "1234567".to_string(),
            "Test User".to_string(),
        )
        .await
        .expect_err("weak password should fail validation");

        match err {
            AppError::Validation(msg) => {
                assert!(msg.contains("minimal 8 karakter"));
            }
            _ => panic!("expected validation error"),
        }
    }

    #[tokio::test]
    async fn login_user_edge_legacy_plaintext_is_upgraded_to_hash() {
        let pool = setup_test_pool().await;

        sqlx::query(
            "INSERT INTO users (username, password, name, role, status) VALUES (?, ?, ?, ?, ?)",
        )
        .bind("legacy_user")
        .bind("legacy_pass")
        .bind("Legacy User")
        .bind("Super Admin")
        .bind("ACTIVE")
        .execute(&pool)
        .await
        .expect("failed to seed legacy user");

        let user = login_user(&pool, "legacy_user".to_string(), "legacy_pass".to_string())
            .await
            .expect("legacy login should succeed");

        assert_eq!(user.username, "legacy_user");
        assert_eq!(user.role, "admin");

        let row = sqlx::query("SELECT password FROM users WHERE username = ?")
            .bind("legacy_user")
            .fetch_one(&pool)
            .await
            .expect("expected legacy user row");

        let upgraded_password: String = row.get("password");
        assert_ne!(upgraded_password, "legacy_pass");
        assert!(upgraded_password.starts_with("$argon2"));
    }
}

