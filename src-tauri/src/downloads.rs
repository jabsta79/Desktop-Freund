use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::SystemTime;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OldDownloadItem {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub age_days: u64,
    pub is_dir: bool,
}

fn dir_size_bounded(path: &Path, depth: u8, budget: &mut u32) -> u64 {
    if depth == 0 || *budget == 0 {
        return 0;
    }
    let Ok(entries) = fs::read_dir(path) else {
        return 0;
    };
    let mut total = 0u64;
    for entry in entries.flatten() {
        if *budget == 0 {
            break;
        }
        *budget -= 1;
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if meta.is_file() {
            total = total.saturating_add(meta.len());
        } else if meta.is_dir() && depth > 1 {
            total = total.saturating_add(dir_size_bounded(&entry.path(), depth - 1, budget));
        }
    }
    total
}

fn should_skip_name(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    lower.starts_with('.')
        || lower == "desktop.ini"
        || lower == "thumbs.db"
        || lower.ends_with(".crdownload")
        || lower.ends_with(".part")
        || lower.ends_with(".tmp")
        || lower.ends_with(".opdownload")
}

#[allow(dead_code)]
fn to_shell_path(p: &Path) -> String {
    let s = p.to_string_lossy();
    if let Some(rest) = s.strip_prefix(r"\\?\UNC\") {
        format!(r"\\{}", rest)
    } else if let Some(rest) = s.strip_prefix(r"\\?\") {
        rest.to_string()
    } else {
        s.into_owned()
    }
}

/// Strictly ensures any file action only touches an existing child inside the user's Downloads folder.
fn validate_inside_downloads(raw_path: &str) -> Result<PathBuf, String> {
    let downloads_dir = dirs::download_dir().ok_or_else(|| "Downloads-Ordner nicht gefunden".to_string())?;
    let canon_dir = fs::canonicalize(&downloads_dir)
        .map_err(|e| format!("Downloads-Ordner nicht lesbar: {e}"))?;
    let canon_target = fs::canonicalize(raw_path)
        .map_err(|e| format!("Datei nicht gefunden: {e}"))?;
    if !canon_target.starts_with(&canon_dir) || canon_target == canon_dir {
        return Err("Zugriff außerhalb des Downloads-Ordners blockiert".to_string());
    }
    Ok(canon_target)
}

pub fn scan_old_downloads(min_days: u64) -> Vec<OldDownloadItem> {
    let threshold_days = min_days.max(1);
    let Some(downloads_dir) = dirs::download_dir() else {
        return Vec::new();
    };
    let Ok(entries) = fs::read_dir(&downloads_dir) else {
        return Vec::new();
    };

    let now = SystemTime::now();
    let mut items = Vec::new();

    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if should_skip_name(&name) {
            continue;
        }
        let path = entry.path();
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        let Ok(modified) = meta.modified() else {
            continue;
        };
        let Ok(elapsed) = now.duration_since(modified) else {
            continue;
        };
        let age_days = elapsed.as_secs() / 86_400;
        if age_days < threshold_days {
            continue;
        }
        let is_dir = meta.is_dir();
        let size_bytes = if is_dir {
            let mut budget = 350;
            dir_size_bounded(&path, 2, &mut budget)
        } else {
            meta.len()
        };

        items.push(OldDownloadItem {
            name,
            path: to_shell_path(&path),
            size_bytes,
            age_days,
            is_dir,
        });
    }

    // Oldest downloads first
    items.sort_by(|a, b| b.age_days.cmp(&a.age_days).then_with(|| b.size_bytes.cmp(&a.size_bytes)));
    items.truncate(40);
    items
}

pub fn delete_download_item(raw_path: &str) -> Result<(), String> {
    let canonical = validate_inside_downloads(raw_path)?;

    #[cfg(windows)]
    {
        use windows::core::PCWSTR;
        use windows::Win32::UI::Shell::{
            SHFileOperationW, FOF_ALLOWUNDO, FOF_NOCONFIRMATION, FOF_NOERRORUI, FOF_SILENT,
            FO_DELETE, SHFILEOPSTRUCTW,
        };

        let shell_path = to_shell_path(&canonical);
        // SHFileOperationW requires a double-null-terminated UTF-16 string
        let mut wide: Vec<u16> = shell_path.encode_utf16().collect();
        wide.push(0);
        wide.push(0);

        let mut op = SHFILEOPSTRUCTW {
            wFunc: FO_DELETE,
            pFrom: PCWSTR(wide.as_ptr()),
            fFlags: (FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_NOERRORUI | FOF_SILENT) as u16,
            ..Default::default()
        };

        let code = unsafe { SHFileOperationW(&mut op) };
        if code != 0 || op.fAnyOperationsAborted.as_bool() {
            return Err(format!("Papierkorb-Verschieben fehlgeschlagen (Code {code})"));
        }
        Ok(())
    }

    #[cfg(not(windows))]
    {
        if canonical.is_dir() {
            fs::remove_dir_all(&canonical).map_err(|e| e.to_string())
        } else {
            fs::remove_file(&canonical).map_err(|e| e.to_string())
        }
    }
}

pub fn open_download_in_explorer(raw_path: &str) -> Result<(), String> {
    let canonical = validate_inside_downloads(raw_path)?;

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        use std::process::Command;

        let shell_path = to_shell_path(&canonical);
        if shell_path.contains('"') {
            return Err("Ungültiger Dateipfad".to_string());
        }
        Command::new("explorer.exe")
            .raw_arg(format!("/select,\"{}\"", shell_path))
            .spawn()
            .map_err(|e| format!("Explorer konnte nicht geöffnet werden: {e}"))?;
        Ok(())
    }

    #[cfg(not(windows))]
    {
        let _ = canonical;
        Ok(())
    }
}
