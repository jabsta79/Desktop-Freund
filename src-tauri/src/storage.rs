use crate::models::SavedGameData;
use std::fs;
use std::io;
use std::path::PathBuf;
use std::sync::RwLock;

/// Thread-safe, atomic local save store inside %LOCALAPPDATA%\DeskMii\deskmii_save.json.
pub struct SaveStore {
    file_path: PathBuf,
    cache: RwLock<Option<SavedGameData>>,
}

impl SaveStore {
    pub fn open() -> io::Result<Self> {
        let base_dir = dirs::data_local_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join("DeskMii");
        fs::create_dir_all(&base_dir)?;

        let file_path = base_dir.join("deskmii_save.json");
        let initial = match fs::read_to_string(&file_path) {
            Ok(raw) => serde_json::from_str::<SavedGameData>(&raw).ok(),
            Err(_) => None,
        };

        Ok(Self {
            file_path,
            cache: RwLock::new(initial),
        })
    }

    pub fn has_data(&self) -> bool {
        self.cache
            .read()
            .map(|guard| guard.is_some())
            .unwrap_or(false)
    }

    pub fn load(&self) -> Option<SavedGameData> {
        self.cache.read().ok().and_then(|guard| guard.clone())
    }

    pub fn save(&self, mut data: SavedGameData) -> io::Result<SavedGameData> {
        if data.last_saved_at == 0 {
            data.last_saved_at = chrono::Utc::now().timestamp_millis().max(0) as u64;
        }

        let serialized = serde_json::to_string_pretty(&data)
            .map_err(|err| io::Error::new(io::ErrorKind::InvalidData, err))?;

        let tmp_path = self.file_path.with_extension("json.tmp");
        fs::write(&tmp_path, serialized)?;
        if self.file_path.exists() {
            let _ = fs::remove_file(&self.file_path);
        }
        if fs::rename(&tmp_path, &self.file_path).is_err() {
            fs::copy(&tmp_path, &self.file_path)?;
            let _ = fs::remove_file(&tmp_path);
        }

        if let Ok(mut guard) = self.cache.write() {
            *guard = Some(data.clone());
        }
        Ok(data)
    }

    pub fn clear(&self) -> io::Result<()> {
        if self.file_path.exists() {
            fs::remove_file(&self.file_path)?;
        }
        if let Ok(mut guard) = self.cache.write() {
            *guard = None;
        }
        Ok(())
    }
}
