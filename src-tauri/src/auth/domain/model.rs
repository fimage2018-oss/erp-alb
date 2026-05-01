use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    pub id: Option<i64>,
    pub username: String,
    pub password: Option<String>,
    pub name: String,
    pub role: String,
    pub status: String,
}

