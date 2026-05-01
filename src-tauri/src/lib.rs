pub mod db;
pub mod modules;
pub mod commands;
pub mod shipment;
pub mod error;
pub mod auth;
pub mod response;
pub mod tracking;
pub mod system;
pub mod master;
pub mod activity_log;

use db::Database;
use tauri::Manager;
use auth::session::AuthSession;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let _ = tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .with_target(false)
        .compact()
        .try_init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let db = tauri::async_runtime::block_on(async {
                Database::init(&handle).await.expect("Failed to initialize database")
            });
            handle.manage(db);
            handle.manage(AuthSession::new());
            tracing::info!("app_initialized");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::shipment::calculate_tax_preview,
            commands::shipment::create_shipment,
            commands::shipment::update_shipment,
            commands::shipment::delete_shipment,
            commands::shipment::get_shipments,
            commands::shipment::get_shipments_detailed,
            commands::shipment::get_unassigned_shipments,
            commands::shipment::assign_vendor,
            commands::shipment::unassign_vendor,
            commands::shipment::add_shipment_assignment,
            commands::shipment::delete_shipment_assignment,
            commands::shipment::get_shipment_assignments,
            commands::shipment::add_petty_cash,
            commands::shipment::get_petty_cash,
            commands::shipment::update_petty_cash,
            commands::shipment::delete_petty_cash,
            commands::shipment::approve_petty_cash,
            commands::shipment::update_shipment_status,
            commands::shipment::get_shipment_status_history,
            commands::shipment::update_assignment_status,
            commands::shipment::get_payables_detailed,
            commands::shipment::record_shipment_payment,
            commands::shipment::record_assignment_payment,
            commands::master::get_locations,
            commands::master::add_location,
            commands::master::get_customers,
            commands::master::add_customer,
            commands::master::get_vendors,
            commands::master::add_vendor,
            commands::master::get_fleet_types,
            commands::master::add_fleet_type,
            commands::master::bulk_add_fleets,
            commands::master::bulk_add_customers,
            commands::master::bulk_add_vendors,
            commands::master::delete_master,
            commands::master::update_customer,
            commands::master::update_vendor,
            commands::master::update_fleet_type,
            commands::auth::login_user,
            commands::auth::register_user,
            commands::system::backup_database,
            commands::system::restore_database,
            commands::system::get_db_path,
            commands::system::get_settings,
            commands::system::save_settings,
            commands::activity_log::get_recent_activity,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
