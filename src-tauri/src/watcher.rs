use notify::{Watcher, RecursiveMode, Event, EventKind};
use std::path::Path;
use std::sync::mpsc::channel;
use tauri::Emitter;
use std::thread;
use std::sync::{Arc, Mutex};
use std::sync::atomic::{AtomicBool, Ordering};
use std::collections::HashMap;
use lazy_static::lazy_static;

lazy_static! {
    pub static ref WATCHER_SIGNALS: Mutex<HashMap<String, Arc<AtomicBool>>> = Mutex::new(HashMap::new());
}

#[tauri::command]
pub fn watch_achievements(app: tauri::AppHandle, appid: String, prefix_dir: String) -> Result<(), String> {
    let stop_signal = Arc::new(AtomicBool::new(false));
    {
        let mut map = WATCHER_SIGNALS.lock().unwrap();
        map.insert(appid.clone(), stop_signal.clone());
    }

    thread::spawn(move || {
        let (tx, rx) = channel();
        let mut watcher = match notify::recommended_watcher(tx) {
            Ok(w) => w,
            Err(_) => return,
        };

        let paths_to_watch = vec![
            format!("{}/drive_c/users/Public/Documents/Steam/CODEX/{}", prefix_dir, appid),
            format!("{}/drive_c/users/Public/Documents/Steam/RUNE/{}", prefix_dir, appid),
            format!("{}/drive_c/users/Public/Documents/Steam/TENOKE/{}", prefix_dir, appid),
            format!("{}/drive_c/users/steamuser/AppData/Roaming/Goldberg SteamEmu Saves/{}", prefix_dir, appid),
        ];

        let mut watching_any = false;
        for path in &paths_to_watch {
            if Path::new(path).exists()
                && watcher.watch(Path::new(path), RecursiveMode::Recursive).is_ok() {
                    watching_any = true;
                }
        }

        if !watching_any {
            // Wait a bit and try again, as the folder might be created upon game start
            thread::sleep(std::time::Duration::from_secs(10));
            for path in &paths_to_watch {
                if Path::new(path).exists()
                    && watcher.watch(Path::new(path), RecursiveMode::Recursive).is_ok() {
                        watching_any = true;
                    }
            }
        }

        if !watching_any {
            return;
        }

        loop {
            if stop_signal.load(Ordering::SeqCst) {
                break;
            }

            match rx.recv_timeout(std::time::Duration::from_secs(2)) {
                Ok(Ok(Event { kind, paths, .. })) => {
                    if matches!(kind, EventKind::Modify(_)) || matches!(kind, EventKind::Create(_)) {
                        for path in paths {
                            // Debounce by sleeping slightly
                            thread::sleep(std::time::Duration::from_millis(100));
                            if let Ok(content) = std::fs::read_to_string(&path) {
                                let _ = app.emit("achievement_file_changed", serde_json::json!({
                                    "appid": appid,
                                    "path": path.to_string_lossy().to_string(),
                                    "content": content
                                }));
                            }
                        }
                    }
                },
                Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
                    continue;
                },
                _ => {
                    break;
                }
            }
        }
        
        if let Ok(mut map) = WATCHER_SIGNALS.lock() {
            map.remove(&appid);
        }
    });

    Ok(())
}
