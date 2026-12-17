use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct FaceCrop {
    pub scale: f64,
    pub offset_x: f64,
    pub offset_y: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NeedsState {
    pub hunger: f64,
    pub hygiene: f64,
    pub happiness: f64,
    pub energy: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BuddyProgress {
    pub level: u32,
    pub xp: f64,
    pub coins: u64,
    pub care_actions: u64,
    pub best_ball_combo: u32,
    pub created_at: u64,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct MiiProfile {
    pub id: String,
    pub name: String,
    pub face_mode: String,
    pub mii_face: Value,
    pub face_preset_id: String,
    pub custom_face_data_url: Option<String>,
    pub crop: FaceCrop,
    pub skin_tone: String,
    pub body_height: f64,
    pub body_width: f64,
    pub hair_style: String,
    pub hair_color: String,
    pub glasses: String,
    pub glasses_color: String,
    pub earrings: String,
    pub earrings_color: String,
    pub necklace: String,
    pub necklace_color: String,
    pub shoes_style: String,
    pub shoes_color: String,
    pub top_style: String,
    pub shirt_color: String,
    pub pants_style: String,
    pub pants_color: String,
    pub hat: String,
    pub hat_color: String,
    pub shirt_texture_data_url: Option<String>,
    pub pants_texture_data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedMiiSlot {
    pub profile: MiiProfile,
    pub needs: NeedsState,
    pub progress: BuddyProgress,
    pub is_sleeping: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedGameData {
    pub slots: Vec<SavedMiiSlot>,
    pub active_slot_id: String,
    #[serde(default)]
    pub saved_outfits: Vec<Value>,
    #[serde(default = "default_view_mode")]
    pub view_mode: String,
    #[serde(default = "default_true")]
    pub muted: bool,
    #[serde(default = "default_true")]
    pub windows_bridge_enabled: bool,
    #[serde(default)]
    pub kept_download_paths: Vec<String>,
    #[serde(default)]
    pub last_saved_at: u64,
}

fn default_view_mode() -> String {
    "DESKTOP".to_string()
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthResponse {
    pub status: &'static str,
    pub engine: &'static str,
    pub version: &'static str,
    pub native_win32_bridge: bool,
    pub has_saved_state: bool,
    pub timestamp_utc: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveResponse {
    pub ok: bool,
    pub last_saved_at: u64,
    pub slot_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Point2D {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Rect2D {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RealWindowsRect {
    pub id: String,
    pub title: String,
    pub process: String,
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
    pub z_index: i32,
    pub is_fullscreen: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowsBridgePayload {
    pub coords_are_dip: bool,
    pub title: String,
    pub process: String,
    pub activity: String,
    pub is_typing: bool,
    pub screen_width: i32,
    pub screen_height: i32,
    pub taskbar_top: Option<i32>,
    pub cursor: Option<Point2D>,
    pub rect: Option<Rect2D>,
    pub windows: Vec<RealWindowsRect>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SlapstickResponse {
    pub gag: String,
    pub total_pranks: u64,
    pub reaction_line: &'static str,
}
