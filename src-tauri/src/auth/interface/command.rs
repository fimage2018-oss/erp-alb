use crate::auth::application::service;
use crate::auth::domain::model::User;
use crate::auth::session::{AuthSession, SessionUser};
use crate::db::Database;
use crate::response::ApiResponse;
use tauri::State;

#[tauri::command]
pub async fn login_user(
    db: State<'_, Database>,
    session: State<'_, AuthSession>,
    username: String,
    password: String,
) -> Result<ApiResponse<User>, String> {
    tracing::info!(username = %username, "cmd_login_user");
    let result = service::login_user(&db.pool, username, password).await;
    Ok(match result {
        Ok(user) => {
            session.set_user(SessionUser {
                username: user.username.clone(),
                role: user.role.clone(),
            });
            ApiResponse::ok(user)
        }
        Err(e) => {
            tracing::warn!(error = %e, "cmd_login_user_failed");
            ApiResponse::err(e.to_string())
        }
    })
}

#[tauri::command]
pub async fn register_user(
    db: State<'_, Database>,
    username: String,
    password: String,
    name: String,
) -> Result<ApiResponse<i64>, String> {
    tracing::info!(username = %username, "cmd_register_user");
    Ok(
        service::register_user(&db.pool, username, password, name)
            .await
            .map(ApiResponse::ok)
            .unwrap_or_else(|e| {
                tracing::warn!(error = %e, "cmd_register_user_failed");
                ApiResponse::err(e.to_string())
            }),
    )
}

