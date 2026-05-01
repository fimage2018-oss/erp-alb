use std::sync::Mutex;

#[derive(Clone, Debug)]
pub struct SessionUser {
    pub username: String,
    pub role: String,
}

pub struct AuthSession {
    current_user: Mutex<Option<SessionUser>>,
}

impl AuthSession {
    pub fn new() -> Self {
        Self {
            current_user: Mutex::new(None),
        }
    }

    pub fn set_user(&self, user: SessionUser) {
        if let Ok(mut guard) = self.current_user.lock() {
            *guard = Some(user);
        }
    }

    pub fn get_user(&self) -> Option<SessionUser> {
        self.current_user.lock().ok().and_then(|g| g.clone())
    }
}

