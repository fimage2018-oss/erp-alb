use sqlx::{sqlite::SqliteConnectOptions, ConnectOptions, SqlitePool};
use std::str::FromStr;
use tauri::AppHandle;
use tauri::Manager;

pub struct Database {
    pub pool: SqlitePool,
}

impl Database {
    pub async fn init(app_handle: &AppHandle) -> anyhow::Result<Self> {
        let app_dir = app_handle.path().app_data_dir()?;
        if !app_dir.exists() {
            std::fs::create_dir_all(&app_dir)?;
        }
        let db_path = app_dir.join("alb_system.db");
        let db_url = format!("sqlite:{}", db_path.to_str().unwrap());

        let opt = SqliteConnectOptions::from_str(&db_url)?
            .create_if_missing(true)
            .disable_statement_logging();

        let pool = SqlitePool::connect_with(opt).await?;

        // 1. Ensure Shipments table has all columns (Dev Migration)
        sqlx::query("CREATE TABLE IF NOT EXISTS shipments (id INTEGER PRIMARY KEY AUTOINCREMENT, inv_no TEXT UNIQUE)").execute(&pool).await?;
        
        let cols = vec![
            ("awb", "TEXT"),
            ("date", "TEXT"),
            ("customer_id", "INTEGER"),
            ("fleet_type_id", "INTEGER"),
            ("vendor_id", "INTEGER"),
            ("origin_address", "TEXT"),
            ("dest_address", "TEXT"),
            ("route", "TEXT"),
            ("goods", "TEXT"),
            ("quantity", "REAL"),
            ("unit", "TEXT"),
            ("sell_price", "REAL"),
            ("rent_price", "REAL"),
            ("op_cost", "REAL"),
            ("tax_dpp", "REAL"),
            ("tax_ppn", "REAL"),
            ("tax_pph23", "REAL"),
            ("total_invoice", "REAL"),
            ("status", "TEXT")
        ];

        for (name, dtype) in cols {
            let query = format!("ALTER TABLE shipments ADD COLUMN {} {}", name, dtype);
            let _ = sqlx::query(&query).execute(&pool).await; // Ignore error if column exists
        }
        let _ = sqlx::query("ALTER TABLE shipments ADD COLUMN paid_amount REAL DEFAULT 0").execute(&pool).await;

        // 1.5 Ensure shipment_assignments has license_plate and status
        let _ = sqlx::query("ALTER TABLE shipment_assignments ADD COLUMN license_plate TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE shipment_assignments ADD COLUMN status TEXT DEFAULT 'UNPAID'").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE shipment_assignments ADD COLUMN paid_amount REAL DEFAULT 0").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN requested_by TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN approved_by TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN voucher_no TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN truck_type TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN license_plate TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN do_no TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN receiver TEXT").execute(&pool).await;
        let _ = sqlx::query("ALTER TABLE petty_cash ADD COLUMN attachment_path TEXT").execute(&pool).await;

        // 2. Initialize other tables
        sqlx::query(
            "CREATE TABLE IF NOT EXISTS customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                legal_type TEXT,
                business_field TEXT,
                address TEXT,
                npwp TEXT,
                npwp_name TEXT,
                npwp_address TEXT,
                is_pkp INTEGER,
                pic_name TEXT,
                pic_title TEXT,
                email TEXT,
                phone TEXT,
                bank_name TEXT,
                bank_account TEXT,
                bank_account_name TEXT,
                top TEXT
            );

            CREATE TABLE IF NOT EXISTS vendors (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                legal_type TEXT,
                address TEXT,
                phone TEXT,
                pic_name TEXT,
                email TEXT,
                bank_info TEXT,
                bank_account_name TEXT,
                npwp TEXT
            );

            CREATE TABLE IF NOT EXISTS petty_cash (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT,
                description TEXT,
                amount REAL,
                category TEXT,
                type TEXT, -- 'IN' (Pemasukan) or 'OUT' (Pengeluaran)
                status TEXT, -- 'PENDING', 'APPROVED', 'REJECTED'
                requested_by TEXT,
                approved_by TEXT,
                voucher_no TEXT,
                truck_type TEXT,
                license_plate TEXT,
                do_no TEXT,
                receiver TEXT,
                attachment_path TEXT
            );
            
            CREATE TABLE IF NOT EXISTS locations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                island TEXT,
                province TEXT,
                city TEXT
            );
            
            CREATE TABLE IF NOT EXISTS fleet_types (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                capacity TEXT,
                description TEXT
            );
            
            CREATE TABLE IF NOT EXISTS shipment_assignments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                shipment_id INTEGER,
                vendor_id INTEGER,
                rent_price REAL,
                op_cost REAL,
                driver_name TEXT,
                license_plate TEXT,
                notes TEXT,
                status TEXT DEFAULT 'UNPAID',
                paid_amount REAL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE,
                password TEXT,
                name TEXT,
                role TEXT,
                status TEXT DEFAULT 'ACTIVE'
            );
            CREATE TABLE IF NOT EXISTS shipment_tracking (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                shipment_id INTEGER,
                status TEXT,
                update_date TEXT,
                location TEXT,
                notes TEXT,
                updated_by TEXT
            );

            CREATE TABLE IF NOT EXISTS shipment_status_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                shipment_id INTEGER NOT NULL,
                status TEXT NOT NULL,
                updated_by TEXT NOT NULL,
                timestamp TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user TEXT NOT NULL,
                action TEXT NOT NULL,
                entity TEXT NOT NULL,
                entity_id INTEGER,
                metadata TEXT,
                timestamp TEXT NOT NULL DEFAULT (datetime('now'))
            );
            
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT
            );
            
            INSERT OR IGNORE INTO settings (key, value) VALUES ('company_name', 'ALB LOGISTICS');
            INSERT OR IGNORE INTO settings (key, value) VALUES ('company_address', 'Jl. Raya Logistik No. 123, Jakarta');
            INSERT OR IGNORE INTO settings (key, value) VALUES ('company_phone', '021-1234567');
            INSERT OR IGNORE INTO settings (key, value) VALUES ('tax_ppn', '11');
            INSERT OR IGNORE INTO settings (key, value) VALUES ('tax_pph23', '2');
            "
        )
        .execute(&pool)
        .await?;

        // Seed admin if not exists
        let admin_hash = {
            use argon2::{Argon2, PasswordHasher};
            use password_hash::SaltString;
            use rand_core::OsRng;
            let salt = SaltString::generate(&mut OsRng);
            Argon2::default()
                .hash_password("admin".as_bytes(), &salt)
                .map(|h| h.to_string())
                .unwrap_or_else(|_| "admin".to_string())
        };
        sqlx::query("INSERT OR IGNORE INTO users (username, password, name, role, status) VALUES ('admin', ?, 'Administrator', 'Super Admin', 'ACTIVE')")
            .bind(admin_hash)
            .execute(&pool)
            .await?;

        Ok(Self { pool })
    }
}
