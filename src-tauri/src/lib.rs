mod models;
mod storage;
mod win32_bridge;

use models::{
    HealthResponse, SaveResponse, SavedGameData, SlapstickResponse, WindowsBridgePayload,
};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use storage::SaveStore;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{Manager, PhysicalPosition, PhysicalSize, State, WebviewWindow};

struct AppState {
    store: SaveStore,
    prank_counter: AtomicU64,
}

#[tauri::command]
fn set_click_through(window: WebviewWindow, ignore: bool) -> Result<(), String> {
    window
        .set_ignore_cursor_events(ignore)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn get_backend_health(state: State<'_, Arc<AppState>>) -> HealthResponse {
    HealthResponse {
        status: "ok",
        engine: "tauri-rust",
        version: env!("CARGO_PKG_VERSION"),
        native_win32_bridge: win32_bridge::is_native_win32_enabled(),
        has_saved_state: state.store.has_data(),
        timestamp_utc: chrono::Utc::now().to_rfc3339(),
    }
}

#[tauri::command]
fn load_game_state(state: State<'_, Arc<AppState>>) -> Option<SavedGameData> {
    state.store.load()
}

#[tauri::command]
fn save_game_state(
    state: State<'_, Arc<AppState>>,
    data: SavedGameData,
) -> Result<SaveResponse, String> {
    if data.slots.is_empty() {
        return Err("slots must not be empty".to_string());
    }
    let saved = state.store.save(data).map_err(|e| e.to_string())?;
    Ok(SaveResponse {
        ok: true,
        last_saved_at: saved.last_saved_at,
        slot_count: saved.slots.len(),
    })
}

#[tauri::command]
fn clear_game_state(state: State<'_, Arc<AppState>>) -> Result<(), String> {
    state.store.clear().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_desktop_windows(window: WebviewWindow) -> WindowsBridgePayload {
    let scale = window.scale_factor().unwrap_or(1.0);
    let mut origin_x = 0;
    let mut origin_y = 0;
    if let Ok(Some(monitor)) = window.current_monitor().or_else(|_| window.primary_monitor()) {
        origin_x = monitor.position().x;
        origin_y = monitor.position().y;
    }
    win32_bridge::capture_desktop_state(scale, origin_x, origin_y)
}

#[tauri::command]
fn record_slapstick(state: State<'_, Arc<AppState>>, gag: String) -> SlapstickResponse {
    let total = state.prank_counter.fetch_add(1, Ordering::Relaxed) + 1;
    let reaction_line = match gag.as_str() {
        "hammer" => "BONK! Mei Birn brummt wie a Bienenstock!",
        "boxing_glove" => "POW! Wo kummt denn der Boxhandschuh her?!",
        "anvil" => "KLONK! Hundert Tonnen auf mei scheene Frisur!",
        "zap" => "BZZZT! Mei Haar steht ja zu Berg!",
        _ => "Allmächd! Etz langts awer langsam, du Schlawiner!",
    };
    SlapstickResponse {
        gag,
        total_pranks: total,
        reaction_line,
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    win32_bridge::init_platform();

    let store = SaveStore::open().expect("Failed to initialize DeskMii save store");
    let shared_state = Arc::new(AppState {
        store,
        prank_counter: AtomicU64::new(0),
    });

    tauri::Builder::default()
        .manage(shared_state)
        .setup(|app| {
            // Fit transparent frameless overlay cleanly to the primary monitor
            if let Some(window) = app.get_webview_window("main") {
                if let Ok(Some(monitor)) = window.primary_monitor() {
                    let pos = monitor.position();
                    let size = monitor.size();
                    let _ = window.set_position(PhysicalPosition::new(pos.x, pos.y));
                    let _ = window.set_size(PhysicalSize::new(size.width, size.height));
                }
                let _ = window.set_shadow(false);
                let _ = window.set_ignore_cursor_events(true);
            }

            // Clean Windows system tray icon so the user can quit DeskMii anytime
            let quit_item =
                MenuItem::with_id(app, "quit", "DeskMii beenden", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&quit_item])?;
            let mut tray_builder = TrayIconBuilder::new()
                .tooltip("DeskMii")
                .menu(&menu)
                .on_menu_event(|app, event| {
                    if event.id.as_ref() == "quit" {
                        app.exit(0);
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _tray = tray_builder.build(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            set_click_through,
            get_backend_health,
            load_game_state,
            save_game_state,
            clear_game_state,
            get_desktop_windows,
            record_slapstick,
        ])
        .run(tauri::generate_context!())
        .expect("error while running DeskMii");
}
