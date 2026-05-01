use crate::auth::session::AuthSession;
use crate::error::{AppError, AppResult};

pub fn normalize_role(role: &str) -> String {
    let r = role.trim().to_lowercase();
    if r == "admin" || r == "super admin" || r == "super_admin" {
        "admin".to_string()
    } else {
        "user".to_string()
    }
}

pub fn require_admin(session: &AuthSession) -> AppResult<()> {
    let Some(user) = session.get_user() else {
        return Err(AppError::Unauthorized(
            "Unauthorized: silakan login terlebih dahulu".to_string(),
        ));
    };

    if normalize_role(&user.role) != "admin" {
        return Err(AppError::Unauthorized(
            "Forbidden: hanya admin yang boleh menjalankan aksi ini".to_string(),
        ));
    }
    Ok(())
}

