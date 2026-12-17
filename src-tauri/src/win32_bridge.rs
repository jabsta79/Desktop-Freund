use crate::models::{Point2D, WindowsBridgePayload};

pub fn init_platform() {
    #[cfg(windows)]
    win32_impl::enable_dpi_awareness();
}

pub const fn is_native_win32_enabled() -> bool {
    cfg!(windows)
}

/// Fast global cursor position in WebView DIP coordinates (works even when click-through is ON).
pub fn capture_cursor_pos(scale_factor: f64, origin_x: i32, origin_y: i32) -> Option<Point2D> {
    #[cfg(windows)]
    {
        win32_impl::cursor_pos(scale_factor.max(0.5), origin_x, origin_y)
    }
    #[cfg(not(windows))]
    {
        let _ = (scale_factor, origin_x, origin_y);
        None
    }
}

/// Captures live desktop windows, active foreground app activity, cursor, and taskbar height
/// already converted to exact WebView DIP coordinates for crisp alignment on any Windows DPI scale.
pub fn capture_desktop_state(scale_factor: f64, origin_x: i32, origin_y: i32) -> WindowsBridgePayload {
    #[cfg(windows)]
    {
        win32_impl::capture(scale_factor.max(0.5), origin_x, origin_y)
    }
    #[cfg(not(windows))]
    {
        let _ = (scale_factor, origin_x, origin_y);
        WindowsBridgePayload {
            coords_are_dip: true,
            title: String::new(),
            process: String::new(),
            activity: "none".to_string(),
            is_typing: false,
            screen_width: 1920,
            screen_height: 1080,
            taskbar_top: None,
            cursor: None,
            rect: None,
            windows: Vec::new(),
        }
    }
}

#[allow(dead_code)]
fn classify_activity(process: &str, title: &str) -> &'static str {
    let p = process.to_ascii_lowercase();
    let t = title.to_ascii_lowercase();

    if p.contains("spotify")
        || p.contains("music")
        || p.contains("itunes")
        || t.contains("spotify")
        || t.contains("soundcloud")
        || t.contains("apple music")
    {
        return "music";
    }

    if p.contains("vlc")
        || p.contains("mpv")
        || t.contains("youtube")
        || t.contains("netflix")
        || t.contains("twitch")
        || t.contains("prime video")
        || t.contains("disney+")
    {
        return "video";
    }

    if p.contains("outlook")
        || p.contains("thunderbird")
        || p.contains("discord")
        || p.contains("slack")
        || p.contains("teams")
        || t.contains("gmail")
        || t.contains("mail")
    {
        return "mail";
    }

    if p.contains("code")
        || p.contains("winword")
        || p.contains("notepad")
        || p.contains("obsidian")
        || p.contains("notion")
        || p.contains("acrord32")
        || t.contains("docs")
        || t.contains("pdf")
    {
        return "doc";
    }

    "none"
}

#[cfg(windows)]
mod win32_impl {
    use super::classify_activity;
    use crate::models::{Point2D, RealWindowsRect, Rect2D, WindowsBridgePayload};
    use std::ffi::OsString;
    use std::mem::size_of;
    use std::os::windows::ffi::OsStringExt;
    use std::path::Path;
    use std::sync::atomic::{AtomicI64, Ordering};
    use windows::core::{PCWSTR, PWSTR};
    use windows::Win32::Foundation::{CloseHandle, BOOL, HWND, LPARAM, POINT, RECT};
    use windows::Win32::Graphics::Dwm::{
        DwmGetWindowAttribute, DWMWA_CLOAKED, DWMWA_EXTENDED_FRAME_BOUNDS,
    };
    use windows::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows::Win32::UI::HiDpi::{
        SetProcessDpiAwarenessContext, DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2,
    };
    use windows::Win32::UI::Input::KeyboardAndMouse::GetAsyncKeyState;
    use windows::Win32::UI::WindowsAndMessaging::{
        EnumWindows, FindWindowW, GetClassNameW, GetCursorPos, GetForegroundWindow,
        GetSystemMetrics, GetWindowRect, GetWindowTextW, GetWindowThreadProcessId, IsIconic,
        IsWindowVisible, IsZoomed, SystemParametersInfoW, SM_CXSCREEN, SM_CYSCREEN,
        SPI_GETWORKAREA, SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS,
    };

    static LAST_TYPING_MS: AtomicI64 = AtomicI64::new(0);

    const TYPING_VKEYS: &[i32] = &[
        0x08, 0x09, 0x0D, 0x20, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x41,
        0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4A, 0x4B, 0x4C, 0x4D, 0x4E, 0x4F, 0x50,
        0x51, 0x52, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5A,
    ];

    pub fn enable_dpi_awareness() {
        unsafe {
            let _ = SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
        }
    }

    fn to_wide_null(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    fn to_dip(px: i32, scale: f64) -> i32 {
        (px as f64 / scale).round() as i32
    }

    pub fn cursor_pos(scale: f64, origin_x: i32, origin_y: i32) -> Option<Point2D> {
        let mut pt = POINT::default();
        unsafe {
            if GetCursorPos(&mut pt).is_ok() {
                return Some(Point2D {
                    x: to_dip(pt.x - origin_x, scale),
                    y: to_dip(pt.y - origin_y, scale),
                });
            }
        }
        None
    }

    fn check_is_actively_typing() -> bool {
        let now_ms = chrono::Utc::now().timestamp_millis();
        unsafe {
            for &vk in TYPING_VKEYS {
                if (GetAsyncKeyState(vk) as u16 & 0x8001) != 0 {
                    LAST_TYPING_MS.store(now_ms, Ordering::Relaxed);
                }
            }
        }
        let last = LAST_TYPING_MS.load(Ordering::Relaxed);
        now_ms.saturating_sub(last) < 4000
    }

    fn get_accurate_rect(hwnd: HWND) -> Option<RECT> {
        let mut rect = RECT::default();
        unsafe {
            if DwmGetWindowAttribute(
                hwnd,
                DWMWA_EXTENDED_FRAME_BOUNDS,
                (&mut rect as *mut RECT).cast(),
                size_of::<RECT>() as u32,
            )
            .is_ok()
            {
                return Some(rect);
            }
            if GetWindowRect(hwnd, &mut rect).is_ok() {
                return Some(rect);
            }
        }
        None
    }

    fn is_cloaked(hwnd: HWND) -> bool {
        let mut cloaked: u32 = 0;
        unsafe {
            DwmGetWindowAttribute(
                hwnd,
                DWMWA_CLOAKED,
                (&mut cloaked as *mut u32).cast(),
                size_of::<u32>() as u32,
            )
            .is_ok()
                && cloaked != 0
        }
    }

    fn get_window_text(hwnd: HWND) -> String {
        let mut buf = [0u16; 256];
        let len = unsafe { GetWindowTextW(hwnd, &mut buf) };
        if len <= 0 {
            return String::new();
        }
        OsString::from_wide(&buf[..len as usize])
            .to_string_lossy()
            .trim()
            .to_string()
    }

    fn get_class_name(hwnd: HWND) -> String {
        let mut buf = [0u16; 128];
        let len = unsafe { GetClassNameW(hwnd, &mut buf) };
        if len <= 0 {
            return String::new();
        }
        OsString::from_wide(&buf[..len as usize])
            .to_string_lossy()
            .to_string()
    }

    fn get_process_name(hwnd: HWND) -> String {
        let mut pid: u32 = 0;
        unsafe {
            GetWindowThreadProcessId(hwnd, Some(&mut pid));
            if pid == 0 {
                return String::new();
            }
            let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) else {
                return String::new();
            };
            let mut buf = [0u16; 260];
            let mut size = buf.len() as u32;
            let ok = QueryFullProcessImageNameW(
                handle,
                PROCESS_NAME_WIN32,
                PWSTR(buf.as_mut_ptr()),
                &mut size,
            )
            .is_ok();
            let _ = CloseHandle(handle);
            if !ok || size == 0 {
                return String::new();
            }
            let full = OsString::from_wide(&buf[..size as usize])
                .to_string_lossy()
                .to_string();
            Path::new(&full)
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("")
                .to_string()
        }
    }

    struct EnumState {
        windows: Vec<RealWindowsRect>,
        z_order: i32,
        screen_w: i32,
        screen_h: i32,
        scale: f64,
        origin_x: i32,
        origin_y: i32,
        own_pid: u32,
    }

    unsafe extern "system" fn enum_proc(hwnd: HWND, lparam: LPARAM) -> BOOL {
        let state = &mut *(lparam.0 as *mut EnumState);
        if state.windows.len() >= 14 {
            return BOOL(0);
        }
        if !IsWindowVisible(hwnd).as_bool() || IsIconic(hwnd).as_bool() || is_cloaked(hwnd) {
            return BOOL(1);
        }

        let mut pid: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == state.own_pid {
            return BOOL(1);
        }

        let title = get_window_text(hwnd);
        if title.is_empty() {
            return BOOL(1);
        }

        let cls = get_class_name(hwnd);
        if matches!(
            cls.as_str(),
            "Progman" | "WorkerW" | "Shell_TrayWnd" | "Windows.UI.Core.CoreWindow"
        ) {
            return BOOL(1);
        }

        let process = get_process_name(hwnd);
        if process.eq_ignore_ascii_case("deskmii") {
            return BOOL(1);
        }

        let Some(rect) = get_accurate_rect(hwnd) else {
            return BOOL(1);
        };
        let raw_w = rect.right - rect.left;
        let raw_h = rect.bottom - rect.top;
        let width = to_dip(raw_w, state.scale);
        let height = to_dip(raw_h, state.scale);
        if width < 140 || height < 100 {
            return BOOL(1);
        }

        let is_fullscreen = IsZoomed(hwnd).as_bool()
            || (raw_w >= (state.screen_w as f32 * 0.94) as i32
                && raw_h >= (state.screen_h as f32 * 0.90) as i32);

        state.windows.push(RealWindowsRect {
            id: format!("win-{:x}", hwnd.0 as usize),
            title,
            process,
            x: to_dip(rect.left - state.origin_x, state.scale),
            y: to_dip(rect.top - state.origin_y, state.scale),
            width,
            height,
            z_index: state.z_order,
            is_fullscreen,
        });
        state.z_order -= 1;

        BOOL(1)
    }

    pub fn capture(scale: f64, origin_x: i32, origin_y: i32) -> WindowsBridgePayload {
        unsafe {
            let screen_w = GetSystemMetrics(SM_CXSCREEN).max(1);
            let screen_h = GetSystemMetrics(SM_CYSCREEN).max(1);

            let fg = GetForegroundWindow();
            let active_title = if !fg.0.is_null() {
                get_window_text(fg)
            } else {
                String::new()
            };
            let active_proc = if !fg.0.is_null() {
                get_process_name(fg)
            } else {
                String::new()
            };
            let fg_rect = if !fg.0.is_null() {
                get_accurate_rect(fg).map(|r| Rect2D {
                    x: to_dip(r.left - origin_x, scale),
                    y: to_dip(r.top - origin_y, scale),
                    width: to_dip(r.right - r.left, scale),
                    height: to_dip(r.bottom - r.top, scale),
                })
            } else {
                None
            };

            let mut pt = POINT::default();
            let cursor = if GetCursorPos(&mut pt).is_ok() {
                Some(Point2D {
                    x: to_dip(pt.x - origin_x, scale),
                    y: to_dip(pt.y - origin_y, scale),
                })
            } else {
                None
            };

            let tray_class = to_wide_null("Shell_TrayWnd");
            let tray_top_raw = FindWindowW(PCWSTR(tray_class.as_ptr()), PCWSTR::null())
                .ok()
                .and_then(|h| {
                    let mut r = RECT::default();
                    GetWindowRect(h, &mut r).ok().map(|_| r.top)
                })
                .filter(|&top| top > origin_y + 200 && top < origin_y + screen_h - 4);

            let work_bottom_raw = {
                let mut wa = RECT::default();
                if SystemParametersInfoW(
                    SPI_GETWORKAREA,
                    0,
                    Some((&mut wa as *mut RECT).cast()),
                    SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
                )
                .is_ok()
                    && wa.bottom > origin_y + 200
                    && wa.bottom < origin_y + screen_h - 4
                {
                    Some(wa.bottom)
                } else {
                    None
                }
            };

            let taskbar_top = tray_top_raw
                .or(work_bottom_raw)
                .map(|raw_y| to_dip(raw_y - origin_y, scale));

            let mut enum_state = EnumState {
                windows: Vec::new(),
                z_order: 100,
                screen_w,
                screen_h,
                scale,
                origin_x,
                origin_y,
                own_pid: std::process::id(),
            };
            let _ = EnumWindows(
                Some(enum_proc),
                LPARAM((&mut enum_state as *mut EnumState) as isize),
            );

            let activity = classify_activity(&active_proc, &active_title).to_string();

            WindowsBridgePayload {
                coords_are_dip: true,
                title: active_title,
                process: active_proc,
                activity,
                is_typing: check_is_actively_typing(),
                screen_width: to_dip(screen_w, scale),
                screen_height: to_dip(screen_h, scale),
                taskbar_top,
                cursor,
                rect: fg_rect,
                windows: enum_state.windows,
            }
        }
    }
}
