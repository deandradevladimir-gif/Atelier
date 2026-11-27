use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use flate2::read::GzDecoder;
use rusqlite::{params, Connection};
use std::fs::File;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::thread;
use sysinfo::Disks;
use tar::Archive;
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};
use tauri::{AppHandle, Emitter, Manager};
use tiny_http::{Response, Server};

mod watcher;
use watcher::watch_achievements;

#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct UserProfile {
    pub email: String,
    pub name: String,
    pub picture: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub password_hash: Option<String>,
}

use std::collections::{HashMap, HashSet};
use std::sync::{Mutex, OnceLock};

static TRANSFER_PIDS: OnceLock<Mutex<HashMap<String, u32>>> = OnceLock::new();
static ACTIVE_TRANSFERS: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();

fn get_pids() -> &'static Mutex<HashMap<String, u32>> {
    TRANSFER_PIDS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn get_active_transfers() -> &'static Mutex<HashSet<String>> {
    ACTIVE_TRANSFERS.get_or_init(|| Mutex::new(HashSet::new()))
}

struct TransferGuard(String);
impl TransferGuard {
    fn new(id: String) -> Result<Self, String> {
        if get_active_transfers().lock().unwrap().insert(id.clone()) {
            Ok(Self(id))
        } else {
            Err("Transferencia ya en progreso.".to_string())
        }
    }
}
impl Drop for TransferGuard {
    fn drop(&mut self) {
        if let Ok(mut set) = get_active_transfers().lock() {
            set.remove(&self.0);
        }
    }
}



mod social;

#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct ApiCredentials {
    pub client_id: String,
    pub client_secret: String,
}

#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct NextcloudCredentials {
    pub url: String,
    pub user: String,
    pub pass: String,
}

pub fn get_app_dir() -> String {
    let home = std::env::var("HOME").unwrap_or_default();
    format!("{}/.config/ludus", home)
}

pub fn get_remote_name() -> String {
    "gvault".to_string()
}



pub fn get_tmp_dir(base: &str) -> String {
    format!("{}/.gvault_tmp", base)
}

pub fn get_profile_tmp() -> String {
    let _home = std::env::var("HOME").unwrap_or_default();
    format!("{}/.gvault_profile.json", get_app_dir())
}


#[tauri::command]
fn get_master_key() -> String {
    let home = std::env::var("HOME").unwrap_or_default();
    let dir = format!("{}/.config/ludus", home);
    let path = format!("{}/master_key.txt", dir);
    if !std::path::Path::new(&dir).exists() {
        let _ = std::fs::create_dir_all(&dir);
    }
    if let Ok(key) = std::fs::read_to_string(&path) {
        let key = key.trim().to_string();
        if !key.is_empty() {
            return key;
        }
    }
    
    let new_key = format!("LUDUS-{}", uuid::Uuid::new_v4().to_string().to_uppercase().replace("-", "").chars().take(12).collect::<String>());
    let _ = std::fs::write(&path, &new_key);
    new_key
}

#[tauri::command]
fn check_api_credentials() -> bool {
    if let Ok(entry) = keyring::Entry::new("ludus", "client_id") {
        entry.get_password().is_ok()
    } else {
        false
    }
}

#[tauri::command]
fn save_api_credentials(client_id: String, client_secret: String) -> Result<(), String> {
    if client_id != "ignore" {
        if let Ok(entry_id) = keyring::Entry::new("ludus", "client_id") {
            entry_id.set_password(&client_id).map_err(|e| e.to_string())?;
        }
    }
    if client_secret != "ignore" {
        if let Ok(entry_secret) = keyring::Entry::new("ludus", "client_secret") {
            entry_secret.set_password(&client_secret).map_err(|e| e.to_string())?;
        }
    }
    if let Ok(entry_prov) = keyring::Entry::new("ludus", "cloud_provider") {
        let _ = entry_prov.set_password("google");
    }
    Ok(())
}

fn load_api_credentials() -> Result<ApiCredentials, String> {
    let entry_id = keyring::Entry::new("ludus", "client_id").map_err(|e| format!("Error en gestor de claves (client_id): {}. Si usas Hyprland o i3, asegúrate de tener instalado libsecret y gnome-keyring ejecutándose.", e))?;
    let client_id = entry_id.get_password().map_err(|e| format!("Error leyendo clave (client_id): {}", e))?;

    let entry_secret = keyring::Entry::new("ludus", "client_secret").map_err(|e| format!("Error en gestor de claves (secret): {}", e))?;
    let client_secret = entry_secret.get_password().map_err(|e| format!("Error leyendo clave (secret): {}", e))?;

    Ok(ApiCredentials { client_id, client_secret })
}

#[tauri::command]
fn save_nextcloud_credentials(url: String, user: String, pass: String) -> Result<(), String> {
    if let Ok(e) = keyring::Entry::new("ludus", "nc_url") { let _ = e.set_password(&url); }
    if let Ok(e) = keyring::Entry::new("ludus", "nc_user") { let _ = e.set_password(&user); }
    if let Ok(e) = keyring::Entry::new("ludus", "nc_pass") { let _ = e.set_password(&pass); }
    if let Ok(e) = keyring::Entry::new("ludus", "cloud_provider") { let _ = e.set_password("nextcloud"); }
    Ok(())
}

fn load_nextcloud_credentials() -> Result<NextcloudCredentials, String> {
    let url = keyring::Entry::new("ludus", "nc_url").map_err(|e| e.to_string())?.get_password().map_err(|e| e.to_string())?;
    let user = keyring::Entry::new("ludus", "nc_user").map_err(|e| e.to_string())?.get_password().map_err(|e| e.to_string())?;
    let pass = keyring::Entry::new("ludus", "nc_pass").map_err(|e| e.to_string())?.get_password().map_err(|e| e.to_string())?;
    Ok(NextcloudCredentials { url, user, pass })
}

#[tauri::command]
fn get_current_provider() -> String {
    if let Ok(entry) = keyring::Entry::new("ludus", "cloud_provider") {
        entry.get_password().unwrap_or_else(|_| "google".to_string())
    } else {
        "google".to_string()
    }
}

static JSON_LOG_SUPPORTED: std::sync::atomic::AtomicI8 = std::sync::atomic::AtomicI8::new(-1);

pub fn rclone_supports_json_log() -> bool {
    let status = JSON_LOG_SUPPORTED.load(std::sync::atomic::Ordering::SeqCst);
    if status != -1 {
        return status == 1;
    }
    let rclone_path = crate::social::get_rclone_bin();
    let supported = match Command::new(&rclone_path).args(["help", "flags"]).output() {
        Ok(out) => {
            String::from_utf8_lossy(&out.stdout).contains("use-json-log")
        },
        Err(_) => false,
    };
    JSON_LOG_SUPPORTED.store(if supported { 1 } else { 0 }, std::sync::atomic::Ordering::SeqCst);
    supported
}

fn safe_rclone_upload(local_path: &str, remote_path: &str, folder_id: &str) -> Result<(), String> {
    let rclone_path = crate::social::get_rclone_bin();
    let tmp_remote = format!("{}_tmp", remote_path);

    // Upload to tmp
    let output1 = Command::new(&rclone_path)
        .args([
            "copyto",
            local_path,
            &tmp_remote,
            "--drive-root-folder-id",
            folder_id,
            "--drive-chunk-size",
            "128M",
            "--timeout=30s",
            "--contimeout=15s",
        ])
        .output()
        .map_err(|e| e.to_string())?;

    if !output1.status.success() {
        return Err(format!(
            "Upload to tmp failed: {}",
            String::from_utf8_lossy(&output1.stderr)
        ));
    }

    // Move tmp to final (atomic replace)
    let output2 = Command::new(&rclone_path)
        .args(["moveto", &tmp_remote, remote_path, "--drive-root-folder-id", folder_id])
        .output()
        .map_err(|e| e.to_string())?;

    if !output2.status.success() {
        return Err(format!(
            "Move failed: {}",
            String::from_utf8_lossy(&output2.stderr)
        ));
    }
    Ok(())
}

#[tauri::command]
async fn start_google_login(_app: AppHandle) -> Result<UserProfile, String> {
    let creds = load_api_credentials()?;
    let client_id = creds.client_id;
    let client_secret = creds.client_secret;
    let redirect_uri = "http://127.0.0.1:3456";
    let auth_url = format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={}&redirect_uri={}&response_type=code&scope=email%20profile&prompt=select_account",
        client_id, redirect_uri
    );

    let server = Server::http("127.0.0.1:3456").map_err(|e| e.to_string())?;
    open::that(&auth_url).map_err(|e| e.to_string())?;

    for request in server.incoming_requests() {
        let url = request.url().to_string();
        if url.contains("code=") {
            let code = url
                .split("code=")
                .nth(1)
                .unwrap_or("")
                .split('&')
                .next()
                .unwrap_or("");

            let html = "<html><body><h1>¡Inicio de sesión exitoso! Puedes cerrar esta ventana.</h1></body></html>";
            let response = Response::from_string(html).with_header(
                tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"text/html"[..]).unwrap(),
            );
            let _ = request.respond(response);

            let form_data = format!(
                "client_id={}&client_secret={}&code={}&grant_type=authorization_code&redirect_uri={}",
                client_id, client_secret, code, redirect_uri
            );

            let client = reqwest::Client::new();
            let token_res = client
                .post("https://oauth2.googleapis.com/token")
                .header("Content-Type", "application/x-www-form-urlencoded")
                .body(form_data)
                .send()
                .await
                .map_err(|e| e.to_string())?;

            if token_res.status().is_success() {
                let token_json: serde_json::Value =
                    token_res.json().await.map_err(|e| e.to_string())?;
                let access_token = token_json["access_token"].as_str().unwrap_or("");

                let res = client
                    .get("https://www.googleapis.com/oauth2/v2/userinfo")
                    .header("Authorization", format!("Bearer {}", access_token))
                    .send()
                    .await
                    .map_err(|e| e.to_string())?;

                if res.status().is_success() {
                    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;
                    let profile = UserProfile {
                        email: json["email"].as_str().unwrap_or("").to_string(),
                        name: json["name"].as_str().unwrap_or("").to_string(),
                        picture: json["picture"].as_str().unwrap_or("").to_string(),
                        password_hash: None,
                    };
                    return Ok(profile);
                } else {
                    return Err("Error obteniendo perfil de Google".into());
                }
            } else {
                return Err("Error obteniendo access_token".into());
            }
        } else if url.starts_with("/?error=") {
            let html = "<html><body><h1>Error de inicio de sesión. Puedes cerrar esta ventana.</h1></body></html>";
            let response = Response::from_string(html).with_header(
                tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"text/html"[..]).unwrap(),
            );
            let _ = request.respond(response);
            return Err("Autenticación cancelada o rechazada".into());
        }
    }

    Err("Servidor local cerrado inesperadamente".into())
}

#[tauri::command]
fn hash_password(password: String) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    let password_hash = argon2
        .hash_password(password.as_bytes(), &salt)
        .map_err(|e| e.to_string())?
        .to_string();
    Ok(password_hash)
}

#[tauri::command]
fn verify_password(password: String, hash: String) -> bool {
    let parsed_hash = match PasswordHash::new(&hash) {
        Ok(h) => h,
        Err(_) => return false,
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok()
}

#[tauri::command]
async fn fetch_user_profile() -> Result<Option<UserProfile>, String> {
    let rclone_bin = crate::social::get_rclone_bin();
    let remote = crate::get_remote_name();
    let path = format!("{}:G-Vault/user_profile.json", remote);

    if let Ok(output) = std::process::Command::new(&rclone_bin).args(["cat", &path]).output() {
        if output.status.success() {
            if let Ok(text) = String::from_utf8(output.stdout) {
                if let Ok(profile) = serde_json::from_str::<UserProfile>(&text) {
                    return Ok(Some(profile));
                }
            }
        }
    }
    Ok(None)
}

#[tauri::command]
async fn save_user_profile(profile: UserProfile) -> Result<(), String> {
    let mut cloud_profile = profile.clone();
    cloud_profile.password_hash = None; // NUNCA subir el hash a la nube
    
    let json = serde_json::to_string(&cloud_profile).map_err(|e| e.to_string())?;

    let rclone_bin = crate::social::get_rclone_bin();
    let remote = crate::get_remote_name();
    
    // Ensure directory exists for WebDAV (Nextcloud doesn't auto-create with rcat)
    let dir_path = format!("{}:G-Vault", remote);
    let _ = std::process::Command::new(&rclone_bin)
        .args(["mkdir", &dir_path])
        .output();

    let dest_path = format!("{}:G-Vault/user_profile.json", remote);
    
    let mut child = std::process::Command::new(&rclone_bin)
        .args(["rcat", &dest_path])
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;
        
    if let Some(mut stdin) = child.stdin.take() {
        use std::io::Write;
        stdin.write_all(json.as_bytes()).map_err(|e| e.to_string())?;
    }
    
    let output = child.wait_with_output().map_err(|e| e.to_string())?;
    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr);
        if err.contains("401") || err.contains("incorrect") {
            return Err("Nextcloud rechazó el usuario o la contraseña. Si entras a Nextcloud con Google o tienes 2FA, usa una 'Contraseña de aplicación' (Ajustes > Seguridad).".to_string());
        }
        let last = err.lines().last().unwrap_or("").to_string();
        return Err(format!("Error subiendo el perfil con rclone: {}", last));
    }

    Ok(())
}

fn get_dir_size(path: &std::path::Path) -> u64 {
    let mut size = 0;
    if let Ok(entries) = std::fs::read_dir(path) {
        for entry in entries.flatten() {
            if let Ok(metadata) = entry.metadata() {
                if metadata.is_dir() {
                    size += get_dir_size(&entry.path());
                } else {
                    size += metadata.len();
                }
            }
        }
    }
    size
}

#[tauri::command]
fn check_local_file(library_dirs: Vec<String>, game_id: &str) -> Option<String> {
    for dir in library_dirs {
        let sqfs_path = format!("{}/sqfs/{}.sqfs", dir, game_id);
        if Path::new(&sqfs_path).exists() {
            return Some(dir);
        }
    }
    None
}

#[derive(Clone, serde::Serialize, serde::Deserialize, Debug)]
pub struct Friend {
    pub name: String,
    pub email: String,
    pub picture: String,
    pub library_id: Option<String>,
    pub is_pending: Option<bool>,
}

pub fn sanitize_id(id: &str) -> Result<String, String> {
    if id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        Ok(id.to_string())
    } else {
        Err("Invalid ID format".to_string())
    }
}

#[derive(Clone, serde::Serialize)]
struct TransferStats {
    game_id: String,
    text: String,
    progress: f64,
    speed_mbps: f64,
    eta_seconds: f64,
    transferred_bytes: f64,
    total_bytes: f64,
    is_upload: bool,
}

#[tauri::command]
async fn download_game(
    app: AppHandle,
    install_dir: String,
    game_id: String,
    cloud_sqfs: String,
    cloud_prefix: Option<String>,
    cloud_lutris: Option<String>,
    cloud_runner: Option<String>,
    cloud_sqfs_chunks: Option<String>,
    bw_limit: Option<u64>,
    friend_library_id: Option<String>,
) -> Result<(), String> {
    tokio::task::spawn_blocking(move || -> Result<(), String> {
        let rclone_path = crate::social::get_rclone_bin();
        let target_path = std::path::Path::new(&install_dir);
        if !target_path.exists() {
            return Err(format!(
                "El disco o directorio de instalación no existe o no está montado:\n'{}'\n\nConecta tu disco o cambia el directorio en Ajustes > Almacenamiento.",
                install_dir
            ));
        }

        let sqfs_dir = format!("{}/sqfs", install_dir);
        if let Err(e) = std::fs::create_dir_all(&sqfs_dir) {
            return Err(format!(
                "No se pudo crear la carpeta de descargas en:\n'{}'\n(Error: {}).\n\nVerifica que el disco esté montado con permisos de escritura o elige otro directorio en Ajustes.",
                sqfs_dir, e
            ));
        }
        let sqfs_dest = format!("{}/{}.sqfs", sqfs_dir, game_id);

        // Sustituir el prefijo estático GoogleDrive por nuestro remote real
        let real_cloud_prefix = if let Some(ref cp) = cloud_prefix {
            cp.replace("GoogleDrive:", "gvault:")
        } else {
            String::new()
        };

        let prefix_dest = format!("{}/archives/{}.tar.gz", install_dir, game_id);
        if !real_cloud_prefix.is_empty() {
            std::fs::create_dir_all(format!("{}/archives", install_dir)).map_err(|e| e.to_string())?;
        }

        let friend_id_for_rclone = friend_library_id.clone();
        // Helper to download a single file and map progress
        let run_download = |remote: &str,
                            local: &str,
                            action: &str,
                            base_prog: f64,
                            max_prog: f64,
                            step_text: &str|
         -> Result<(), String> {
            let mut args = vec![action.to_string(), remote.to_string()];

            // If action is copyto, we write to a part file first
            let mut target_local = local.to_string();
            if action == "copyto" {
                target_local = format!("{}.part", local);
            }
            args.push(target_local.clone());

            if let Some(ref fid) = friend_id_for_rclone {
                args.extend(vec!["--drive-root-folder-id".to_string(), fid.clone()]);
            }

            let mut base_args = vec![
                "--drive-chunk-size".to_string(),
                "128M".to_string(),
                "--multi-thread-streams".to_string(),
                "4".to_string(),
                "--multi-thread-cutoff".to_string(),
                "64M".to_string(),
                "--ignore-checksum".to_string(),
                "--stats=1s".to_string(),
                "--timeout=2m".to_string(),
                "--contimeout=2m".to_string(),
                "-v".to_string(),
            ];
            if rclone_supports_json_log() {
                base_args.push("--use-json-log".to_string());
            }
            args.extend(base_args);

            if action == "copyto" {
                args.extend(vec!["--retries=1".to_string()]);
            }

            let bw_arg;
            if let Some(limit) = bw_limit {
                if limit > 0 {
                    bw_arg = format!("{}M", limit);
                    args.push("--bwlimit".to_string());
                    args.push(bw_arg);
                }
            }

            let mut child = Command::new(&rclone_path)
                .args(&args)
                .stdout(Stdio::piped())
                .stderr(Stdio::piped())
                .spawn()
                .map_err(|e| e.to_string())?;

            let child_pid = child.id();
            let mut progress_handle = None;
            if let Ok(mut map) = get_pids().lock() {
                map.insert(game_id.clone(), child_pid);
                if let Some(stderr) = child.stderr.take() {
                    progress_handle = Some(spawn_rclone_progress_thread(
                        app.clone(),
                        stderr,
                        game_id.clone(),
                        step_text.to_string(),
                        false,
                        base_prog,
                        max_prog,
                    ));
                }
            }

            let status = child.wait().map_err(|e| e.to_string())?;
            if let Ok(mut map) = get_pids().lock() {
                map.remove(&game_id.clone());
            }

            if let Some(handle) = progress_handle {
                let _ = handle.join();
            }

            if status.success() {
                if action == "copyto" {
                    if let Err(e) = std::fs::rename(&target_local, local) {
                        return Err(format!("Error al finalizar archivo descargado: {}", e));
                    }
                }
                Ok(())
            } else {
                Err("rclone download failed".to_string())
            }
        };

        let _ = app.emit(
            "transfer_progress",
            TransferStats {
                game_id: game_id.clone(),
                text: "Iniciando descarga...".to_string(),
                progress: 0.0,
                speed_mbps: 0.0,
                eta_seconds: 0.0,
                transferred_bytes: 0.0,
                total_bytes: 1.0,
                is_upload: false,
            },
        );

        let has_prefix = !real_cloud_prefix.is_empty();
        let (game_max_prog, chunk_max_prog) = if has_prefix {
            (90.0, 85.0)
        } else {
            (100.0, 95.0)
        };

        // 1. Download SQFS
        if let Some(chunks_url) = cloud_sqfs_chunks {
            let real_chunks = chunks_url.replace("GoogleDrive:", "gvault:");
            let chunks_dir = format!("{}/sqfs/chunks_{}", install_dir, game_id);
            std::fs::create_dir_all(&chunks_dir).map_err(|e| e.to_string())?;

            run_download(
                &real_chunks,
                &chunks_dir,
                "sync",
                0.0,
                chunk_max_prog,
                "Descargando juego...",
            )?;

            let _ = app.emit(
                "transfer_progress",
                TransferStats {
                    game_id: game_id.clone(),
                    text: "Ensamblando fragmentos del juego...".to_string(),
                    progress: chunk_max_prog,
                    speed_mbps: 0.0,
                    eta_seconds: 0.0,
                    transferred_bytes: 0.0,
                    total_bytes: 1.0,
                    is_upload: false,
                },
            );

            // Ensamblar fragmentos en Rust, ordenando explícitamente por nombre
            let assembly_result = (|| -> Result<(), String> {
                let mut parts: Vec<std::path::PathBuf> = std::fs::read_dir(&chunks_dir)
                    .map_err(|e| e.to_string())?
                    .filter_map(|e| e.ok())
                    .map(|e| e.path())
                    .filter(|p| {
                        p.file_name()
                            .and_then(|n| n.to_str())
                            .map(|n| n.starts_with("part."))
                            .unwrap_or(false)
                    })
                    .collect();
                // Ordenar lexicográficamente para que part.aa < part.ab < ... < part.jj
                parts.sort();
                if parts.is_empty() {
                    return Err("No se encontraron fragmentos para ensamblar.".to_string());
                }
                let mut dest_file = std::fs::File::create(&sqfs_dest).map_err(|e| e.to_string())?;
                for part_path in &parts {
                    let mut part_file = std::fs::File::open(part_path).map_err(|e| e.to_string())?;
                    std::io::copy(&mut part_file, &mut dest_file).map_err(|e| e.to_string())?;
                    drop(part_file); // Cerrar el archivo antes de borrarlo
                    // Optimización de espacio: borrar el fragmento inmediatamente después de añadirlo
                    let _ = std::fs::remove_file(part_path);
                }
                drop(dest_file);
                // Limpiar directorio de fragmentos
                std::fs::remove_dir_all(&chunks_dir).map_err(|e| e.to_string())?;
                Ok(())
            })();
            if let Err(e) = assembly_result {
                return Err(format!("Falló el ensamblado de fragmentos: {}", e));
            }
        } else {
            let real_cloud_sqfs = cloud_sqfs.replace("GoogleDrive:", "gvault:");
            run_download(
                &real_cloud_sqfs,
                &sqfs_dest,
                "copyto",
                0.0,
                game_max_prog,
                "Descargando juego...",
            )?;
        }

        // 2. Download Prefix (solo si tiene prefix)
        if has_prefix {
            run_download(
                &real_cloud_prefix,
                &prefix_dest,
                "copyto",
                90.0,
                100.0,
                "Descargando prefix...",
            )?;

            if let Some(cloud_lutris_url) = cloud_lutris {
                let real_cloud_lutris = cloud_lutris_url.replace("GoogleDrive:", "gvault:");
                let lutris_dest = format!("{}/archives/{}.yml", install_dir, game_id);
                let _ = run_download(
                    &real_cloud_lutris,
                    &lutris_dest,
                    "copyto",
                    100.0,
                    100.0,
                    "Descargando configuración...",
                );
            }

            if let Some(cloud_runner_url) = cloud_runner {
                if !cloud_runner_url.is_empty() {
                    let real_cloud_runner = cloud_runner_url.replace("GoogleDrive:", "gvault:");
                    let runner_dest = format!("{}/archives/{}_runner.tar.gz", install_dir, game_id);
                    let _ = run_download(
                        &real_cloud_runner,
                        &runner_dest,
                        "copyto",
                        100.0,
                        100.0,
                        "Descargando Runner personalizado...",
                    );

                    // Extract it
                    let lutris_wine_dir = format!(
                        "{}/.local/share/lutris/runners/wine",
                        std::env::var("HOME").unwrap_or_default()
                    );
                    let _ = std::fs::create_dir_all(&lutris_wine_dir);
                    let _ = Command::new("tar")
                        .current_dir(&lutris_wine_dir)
                        .args(["-xzf", &runner_dest])
                        .output();
                }
            }

            let _ = app.emit(
                "transfer_progress",
                TransferStats {
                    game_id: game_id.clone(),
                    text: "Configurando prefix de Wine...".to_string(),
                    progress: 100.0,
                    speed_mbps: 0.0,
                    eta_seconds: 0.0,
                    transferred_bytes: 1.0,
                    total_bytes: 1.0,
                    is_upload: false,
                },
            );

            // Extraer y configurar automáticamente el juego si es de PC
            tokio::runtime::Handle::current().block_on(async {
                let _ = configure_lutris(
                    install_dir,
                    game_id.clone(),
                    game_id.clone(),
                    game_id.clone(),
                    "wine".to_string(),
                    "".to_string()
                ).await;
            });
        }

        let _ = app.emit(
            "transfer_progress",
            TransferStats {
                game_id: game_id.clone(),
                text: "Descarga completada".to_string(),
                progress: 100.0,
                speed_mbps: 0.0,
                eta_seconds: 0.0,
                transferred_bytes: 1.0,
                total_bytes: 1.0,
                is_upload: false,
            },
        );

        Ok(())
    }).await.map_err(|e| format!("Task error: {}", e))??;
    Ok(())
}

#[tauri::command]
async fn cancel_transfer(game_id: String, is_upload: bool, temp_dir: Option<String>) -> Result<(), String> {
    let game_id_sanitized = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    if let Ok(mut map) = get_pids().lock() {
        if let Some(pid) = map.remove(&game_id_sanitized) {
            let _ = Command::new("kill").arg("-9").arg(pid.to_string()).output();
        }
    }

    if is_upload {
        let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
        let rclone_path = crate::social::get_rclone_bin();
        let remote_path = format!("{}:Games/{}", get_remote_name(), game_id_sanitized);
        let _ = Command::new(&rclone_path)
            .args(["purge", &remote_path, "--drive-root-folder-id", &folder_id])
            .output();
            
        // Eliminar la carpeta local temporal si existe
        if let Some(td) = temp_dir {
            let base_tmp = get_tmp_dir(&td);
            let tmp_folder = format!("{}/{}", base_tmp, game_id_sanitized);
            let _ = std::fs::remove_dir_all(&tmp_folder);
        }
    }

    Ok(())
}

#[tauri::command]
fn pause_download(game_id: String) {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(_) => return };
    if let Ok(map) = get_pids().lock() {
        if let Some(pid) = map.get(&game_id) {
            let _ = Command::new("kill")
                .arg("-STOP")
                .arg(pid.to_string())
                .output();
        }
    }
}

#[tauri::command]
fn resume_download(game_id: String) {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(_) => return };
    if let Ok(map) = get_pids().lock() {
        if let Some(pid) = map.get(&game_id) {
            let _ = Command::new("kill")
                .arg("-CONT")
                .arg(pid.to_string())
                .output();
        }
    }
}

#[tauri::command]
fn stop_lutris_game(_install_dir: String, game_id: String) -> Result<(), String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    let home_dir = std::env::var("HOME").unwrap_or_default();
    let prefix_dir = format!("{}/.local/share/ludus/prefixes/{}", home_dir, game_id);

    // Matar el servidor de Wine para este prefix, lo que cierra todos los procesos del juego
    let _ = Command::new("wineserver")
        .env("WINEPREFIX", &prefix_dir)
        .arg("-k")
        .output();


    // Detener el hilo del watcher de logros si estaba activo
    if let Ok(map) = crate::watcher::WATCHER_SIGNALS.lock() {
        if let Some(signal) = map.get(&game_id) {
            signal.store(true, std::sync::atomic::Ordering::SeqCst);
        }
    }

    Ok(())
}

#[tauri::command]
async fn delete_local_game(install_dir: String, game_id: String) -> Result<(), String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    // 1. Desmontar si está montado
    let _ = unmount_game(install_dir.clone(), game_id.clone()).await;

    // 2. No llamamos a lutris -d porque abre la interfaz gráfica.
    // Si queremos borrar de lutris silenciosamente, requeriría modificar pga.db,
    // pero por ahora lo omitimos para evitar ventanas emergentes indeseadas.

    // 3. Eliminar archivos temporales de subida por si acaso
    let _ = std::fs::remove_dir_all(format!("{}/{}", get_tmp_dir(&install_dir), game_id));

    let _ = std::fs::remove_file(format!("{}/sqfs/{}.sqfs", install_dir, game_id));
    let _ = std::fs::remove_file(format!("{}/archives/{}.tar.gz", install_dir, game_id));
    let _ = std::fs::remove_file(format!("{}/archives/{}.yml", install_dir, game_id));
    let _ = std::fs::remove_file(format!(
        "{}/archives/{}_runner.tar.gz",
        install_dir, game_id
    ));

    // Eliminar también las partes parciales si existen (por descargas canceladas)
    let _ = std::fs::remove_file(format!("{}/sqfs/{}.sqfs.part", install_dir, game_id));
    let _ = std::fs::remove_file(format!("{}/archives/{}.tar.gz.part", install_dir, game_id));
    let _ = std::fs::remove_file(format!("{}/archives/{}.yml.part", install_dir, game_id));
    let _ = std::fs::remove_file(format!(
        "{}/archives/{}_runner.tar.gz.part",
        install_dir, game_id
    ));
    let _ = std::fs::remove_dir_all(format!("{}/.local/share/ludus/upperdirs/{}_upper", std::env::var("HOME").unwrap_or_default(), game_id));
    let _ = std::fs::remove_dir_all(format!("{}/.local/share/ludus/upperdirs/{}_work", std::env::var("HOME").unwrap_or_default(), game_id));
    let _ = std::fs::remove_dir_all(format!("{}/.local/share/ludus/prefixes/{}", std::env::var("HOME").unwrap_or_default(), game_id));
    let _ = std::fs::remove_dir_all(format!("{}/mounts/{}", install_dir, game_id));

    Ok(())
}

#[tauri::command]
async fn sync_cloud_prefix(install_dir: String, game_id: String) -> Result<(), String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    let prefix_folder = format!("{}/.local/share/ludus/prefixes/{}", std::env::var("HOME").unwrap_or_default(), game_id);
    let archive_path = format!("{}/archives/{}_save.tar.gz", install_dir, game_id);

    // Verificar que el prefix existe y es válido
    if !std::path::Path::new(&prefix_folder).exists() {
        return Err(
            "La carpeta del prefix no existe. Debes descargar o inicializar el juego primero."
                .to_string(),
        );
    }

    // Empaquetar todo el prefix de Wine (incluye partidas guardadas, reg, drive_c)
    // Usamos --ignore-failed-read para evitar que falle por archivos de caché bloqueados por vkd3d
    let tar_output = Command::new("tar")
        .current_dir(&prefix_folder)
        .args(["-czf", &archive_path, "--ignore-failed-read", "."])
        .output()
        .map_err(|e| e.to_string())?;

    if !tar_output.status.success() {
        return Err(format!(
            "Error empacando prefix: {}",
            String::from_utf8_lossy(&tar_output.stderr)
        ));
    }

    // Subir a la nube reemplazando el prefix original
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let remote_path = format!(
        "{}:Games/{}/prefix.tar.gz",
        get_remote_name(),
        game_id
    );
    safe_rclone_upload(&archive_path, &remote_path, &folder_id)?;

    // Limpiar temporal
    let _ = std::fs::remove_file(&archive_path);

    Ok(())
}

#[tauri::command]
async fn mount_game(install_dir: String, game_id: String, enabled_mods: Vec<String>) -> Result<(), String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    let sqfs_path = format!("{}/sqfs/{}.sqfs", install_dir, game_id);
    let home_dir = std::env::var("HOME").unwrap_or_default();
    let ludus_mounts_base = format!("{}/.local/share/ludus/mounts", home_dir);
    std::fs::create_dir_all(&ludus_mounts_base).unwrap_or_default();
    let mount_ro = format!("{}/{}_ro", ludus_mounts_base, game_id);
    let mount_overlay = format!("{}/{}_overlay", ludus_mounts_base, game_id);
    let upperdirs_base = format!("{}/.local/share/ludus/upperdirs", home_dir);
    std::fs::create_dir_all(&upperdirs_base).unwrap_or_default();
    let prefix_upper = format!("{}/{}_upper", upperdirs_base, game_id);
    let prefix_work = format!("{}/{}_work", upperdirs_base, game_id);

    // Intentar desmontar preventivamente en caso de estado previo sucio
    let _ = Command::new("fusermount")
        .args(["-u", "-z", &mount_overlay])
        .output();
    let _ = Command::new("fusermount")
        .args(["-u", "-z", &mount_ro])
        .output();

    std::fs::create_dir_all(&mount_ro).map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&mount_overlay).map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&prefix_upper).map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&prefix_work).map_err(|e| e.to_string())?;

    // Montar SquashFS (solo lectura)
    let output1 = Command::new("squashfuse")
        .args([&sqfs_path, &mount_ro])
        .output();

    match output1 {
        Ok(out) if !out.status.success() => {
            return Err(format!(
                "Error mounting squashfuse: {}",
                String::from_utf8_lossy(&out.stderr)
            ));
        }
        Err(e) => return Err(format!("Failed to execute squashfuse: {}", e)),
        _ => {}
    }

    let mut lowerdirs = vec![];

    // Montar mods habilitados
    for mod_name in &enabled_mods {
        let mod_sqfs_path = format!("{}/mods/{}/{}.sqfs", install_dir, game_id, mod_name);
        if Path::new(&mod_sqfs_path).exists() {
            let mod_mount_ro = format!("{}/{}_mod_{}_ro", ludus_mounts_base, game_id, mod_name);
            let _ = Command::new("fusermount").args(["-u", "-z", &mod_mount_ro]).output();
            std::fs::create_dir_all(&mod_mount_ro).map_err(|e| e.to_string())?;
            
            let output = Command::new("squashfuse").args([&mod_sqfs_path, &mod_mount_ro]).output();
            if let Ok(out) = output {
                if out.status.success() {
                    lowerdirs.push(mod_mount_ro);
                } else {
                    println!("Error mounting mod {}: {}", mod_name, String::from_utf8_lossy(&out.stderr));
                }
            }
        } else {
            // Si no existe, descargar en bloque (idealmente deberíamos descargarlo antes de montar, pero por simplicidad lo intentaremos aquí o el frontend debería bajarlo)
            println!("Mod {} not found locally, skipping mount.", mod_name);
        }
    }

    // Agregar el juego base al final de los lowerdirs (la capa más baja)
    lowerdirs.push(mount_ro.clone());

    // Montar OverlayFS
    let overlay_opts = format!(
        "lowerdir={},upperdir={},workdir={}",
        lowerdirs.join(":"), prefix_upper, prefix_work
    );
    let output2 = Command::new("fuse-overlayfs")
        .args(["-o", &overlay_opts, &mount_overlay])
        .output();

    match output2 {
        Ok(out) if out.status.success() => Ok(()),
        Ok(out) => {
            let stderr = String::from_utf8_lossy(&out.stderr);
            // Revert squashfs mount
            let _ = Command::new("fusermount")
                .args(["-u", "-z", &mount_ro])
                .output();
            Err(format!("Error mounting overlay: {}", stderr))
        }
        Err(e) => Err(format!("Failed to execute fuse-overlayfs: {}", e)),
    }
}

fn spawn_rclone_progress_thread(
    app: tauri::AppHandle,
    stderr: std::process::ChildStderr,
    game_id: String,
    step_text: String,
    is_upload: bool,
    base_prog: f64,
    max_prog: f64,
) -> std::thread::JoinHandle<()> {
    let reader = BufReader::new(stderr);
    
    thread::spawn(move || {
        for line in reader.lines().map_while(Result::ok) {
            if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&line) {
                if let Some(stats) = parsed.get("stats") {
                    let bytes = stats.get("bytes").and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let total = stats.get("totalBytes").and_then(|v| v.as_f64()).unwrap_or(1.0);
                    let speed = stats.get("speed").and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let eta = stats.get("eta").and_then(|v| v.as_f64()).unwrap_or(0.0);
                    
                    let prog = (bytes / total.max(1.0)).min(1.0);
                    let final_prog = base_prog + (prog * (max_prog - base_prog));

                    let _ = app.emit(
                        "transfer_progress",
                        TransferStats {
                            game_id: game_id.clone(),
                            text: step_text.clone(),
                            progress: final_prog,
                            speed_mbps: speed / 1024.0 / 1024.0,
                            eta_seconds: eta,
                            transferred_bytes: bytes,
                            total_bytes: total,
                            is_upload,
                        },
                    );
                }
            }
        }
    })
}

#[tauri::command]
async fn unmount_game(_install_dir: String, game_id: String) -> Result<(), String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    let home_dir = std::env::var("HOME").unwrap_or_default();
    let ludus_mounts_base = format!("{}/.local/share/ludus/mounts", home_dir);
    let mount_ro = format!("{}/{}_ro", ludus_mounts_base, game_id);
    let mount_overlay = format!("{}/{}_overlay", ludus_mounts_base, game_id);

    // Se eliminaron los comandos fuser -k -m porque si el directorio no estaba montado,
    // fuser mataba todos los procesos del sistema de archivos padre (provocando el cierre de sesión).
    // fusermount -u -z (lazy unmount) es suficiente y seguro.

    // Desmontar overlay primero
    let out1 = Command::new("fusermount")
        .args(["-u", "-z", &mount_overlay])
        .output();

    // Desmontar squashfs
    let out2 = Command::new("fusermount")
        .args(["-u", "-z", &mount_ro])
        .output();

    if out1.is_err() || out2.is_err() {
        return Err("Error executing fusermount".to_string());
    }

    let _ = std::fs::remove_dir(&mount_overlay);
    let _ = std::fs::remove_dir(&mount_ro);

    // Encontrar y desmontar todas las capas de mods asociadas
    let mounts_dir = format!("{}/.local/share/ludus/mounts", std::env::var("HOME").unwrap_or_default());
    if let Ok(entries) = std::fs::read_dir(&mounts_dir) {
        for entry in entries.filter_map(Result::ok) {
            let path = entry.path();
            if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                if name.starts_with(&format!("{}_mod_", game_id)) && name.ends_with("_ro") {
                    let path_str = path.to_string_lossy().to_string();
                    let _ = Command::new("fuser").args(["-k", "-m", &path_str]).output();
                    let _ = Command::new("fusermount").args(["-u", "-z", &path_str]).output();
                    let _ = std::fs::remove_dir(&path);
                }
            }
        }
    }

    Ok(())
}

fn get_runner_directories() -> Vec<String> {
    let home = std::env::var("HOME").unwrap_or_default();
    vec![
        format!("{}/.local/share/Steam/compatibilitytools.d", home),
        format!("{}/.steam/root/compatibilitytools.d", home),
        format!("{}/.local/share/lutris/runners/wine", home),
    ]
}

fn get_runner_weight(name: &str) -> i32 {
    let mut weight = 0;
    let lower = name.to_lowercase();
    if lower.contains("ge-proton") { weight += 20000; }
    else if lower.contains("proton") { weight += 10000; }
    else if lower.contains("wine-ge") { weight += 5000; }
    
    let num_str: String = name.chars().skip_while(|c| !c.is_ascii_digit()).take_while(|c| c.is_ascii_digit()).collect();
    if let Ok(num) = num_str.parse::<i32>() {
        weight += num;
    }
    weight
}

fn get_best_wine_runner() -> String {
    let mut best_runner = "wine".to_string();
    let mut max_weight = -1;
    
    for base in get_runner_directories() {
        if let Ok(entries) = std::fs::read_dir(&base) {
            for entry in entries.flatten() {
                if entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
                    let name = entry.file_name().to_string_lossy().to_string();
                    let weight = get_runner_weight(&name);
                    if weight > max_weight {
                        max_weight = weight;
                        best_runner = name;
                    }
                }
            }
        }
    }
    
    best_runner
}

fn resolve_wine_binary(version_name: &str) -> Option<String> {
    if version_name == "wine" || version_name.trim().is_empty() {
        return None;
    }
    
    for base in get_runner_directories() {
        let path = format!("{}/{}", base, version_name);
        if std::path::Path::new(&path).exists() {
            let proton_wine = format!("{}/files/bin/wine", path);
            let normal_wine = format!("{}/bin/wine", path);
            
            if std::path::Path::new(&proton_wine).exists() {
                return Some(proton_wine);
            } else if std::path::Path::new(&normal_wine).exists() {
                return Some(normal_wine);
            }
        }
    }
    None
}

fn apply_xinput_overrides(prefix_folder: &str) {
    let system_reg = format!("{}/system.reg", prefix_folder);
    let user_reg = format!("{}/user.reg", prefix_folder);
    
    if !std::path::Path::new(&system_reg).exists() || !std::path::Path::new(&user_reg).exists() {
        return;
    }
    
    let mut names = std::collections::HashSet::new();
    
    // Parse system.reg for previously connected gamepads
    if let Ok(reg_content) = std::fs::read_to_string(&system_reg) {
        let mut in_name_prop = false;
        let mut current_hex = String::new();
        for line in reg_content.lines() {
            if line.starts_with("[System\\\\ControlSet001\\\\Enum\\\\WINEBUS\\\\") && line.contains("\\\\Properties\\\\{540B947E-8B40-45BC-A8A2-6A0B894CBDA2}\\\\0004]") {
                in_name_prop = true;
                current_hex.clear();
                continue;
            }
            if in_name_prop {
                if line.starts_with("@=hex(ffff0012):") {
                    current_hex.push_str(line.trim_start_matches("@=hex(ffff0012):"));
                } else if line.starts_with("  ") {
                    current_hex.push_str(line.trim());
                } else if line.starts_with("[") || line.is_empty() {
                    in_name_prop = false;
                    if !current_hex.is_empty() {
                        let hex_clean = current_hex.replace("\\", "");
                        let mut bytes = Vec::new();
                        for p in hex_clean.split(',') {
                            let p = p.trim();
                            if p.is_empty() { continue; }
                            if let Ok(b) = u8::from_str_radix(p, 16) { bytes.push(b); }
                        }
                        let mut u16_chars = Vec::new();
                        for i in (0..bytes.len()).step_by(2) {
                            if i + 1 < bytes.len() {
                                u16_chars.push(u16::from_le_bytes([bytes[i], bytes[i+1]]));
                            }
                        }
                        let name = String::from_utf16_lossy(&u16_chars).trim_end_matches('\0').to_string();
                        let lower = name.to_lowercase();
                        if !name.is_empty() && !lower.contains("mouse") && !lower.contains("keyboard") {
                            names.insert(name);
                        }
                    }
                }
            }
        }
    }
    
    // Parse /proc/bus/input/devices for currently plugged in gamepads
    if let Ok(input_devices) = std::fs::read_to_string("/proc/bus/input/devices") {
        for line in input_devices.lines() {
            if line.starts_with("N: Name=\"") {
                let name = line.trim_start_matches("N: Name=\"").trim_end_matches('"').to_string();
                let lower = name.to_lowercase();
                let is_mando = !(lower.contains("mouse") 
                    || lower.contains("keyboard") 
                    || lower.contains("video") 
                    || lower.contains("speaker") 
                    || lower.contains("touchpad") 
                    || lower.contains("button") 
                    || lower.contains("headphone")
                    || lower.contains("mic")
                    || lower.contains("hdmi")
                    || lower.contains("webcam")
                    || lower.contains("camera"));
                    
                if is_mando && !name.is_empty() {
                    names.insert(name.clone());
                    if let Some(idx) = name.rfind("Ltd. ") {
                        names.insert(name[idx + 5..].to_string());
                    } else if let Some(idx) = name.rfind("Inc. ") {
                        names.insert(name[idx + 5..].to_string());
                    }
                }
            }
        }
    }
    
    if !names.is_empty() {
        use std::io::Write;
        if let Ok(mut file) = std::fs::OpenOptions::new().append(true).open(&user_reg) {
            // Lutris python parser strictly expects a space and timestamp after the closing bracket.
            let _ = writeln!(file, "\n[Software\\\\Wine\\\\DirectInput\\\\Joysticks] 1721868356");
            for name in names {
                let _ = writeln!(file, "\"{}\"=\"override\"", name);
            }
            let _ = writeln!(file, "");
        }
    }
}

#[tauri::command]
async fn configure_lutris(
    install_dir: String,
    game_id: String,
    title: String,
    lutris_slug: String,
    runner: String,
    executable_path: String,
) -> Result<(), String> {
    let home_dir = std::env::var("HOME").unwrap_or_default();
    let prefix_dest = format!("{}/.local/share/ludus/prefixes/{}", home_dir, game_id);
    std::fs::create_dir_all(&prefix_dest).map_err(|e| e.to_string())?;

    // Desempaquetar prefix solo si NO existe drive_c (primera vez) y tampoco hay partidas guardadas
    // Esto evita sobreescribir partidas si el usuario ya jugó antes.
    let archive_path = format!("{}/archives/{}.tar.gz", install_dir, game_id);
    let drive_c = format!("{}/drive_c", prefix_dest);
    let users_dir = format!("{}/drive_c/users", prefix_dest);
    let has_saves = std::path::Path::new(&users_dir).exists();
    if Path::new(&archive_path).exists() && !Path::new(&drive_c).exists() && !has_saves {
        let tar_gz = File::open(archive_path).map_err(|e| e.to_string())?;
        let tar = GzDecoder::new(tar_gz);
        let mut archive = Archive::new(tar);
        // preserve_mtime = false evita problemas con archivos de solo lectura del squashfs
        archive.set_preserve_mtime(false);
        archive.unpack(&prefix_dest).map_err(|e| e.to_string())?;
    }

    let db_path = format!(
        "{}/.local/share/lutris/pga.db",
        std::env::var("HOME").unwrap_or_default()
    );

    if !Path::new(&db_path).exists() {
        // If Lutris has never been opened, pga.db won't exist.
        // We run `lutris -l` (list games) which initializes the database schema headlessly.
        let _ = std::process::Command::new("lutris").arg("-l").output();
        std::thread::sleep(std::time::Duration::from_secs(2));

        // Just in case it still didn't create the folder:
        let db_dir = format!(
            "{}/.local/share/lutris",
            std::env::var("HOME").unwrap_or_default()
        );
        let _ = std::fs::create_dir_all(&db_dir);
    }

    // Connect and create table if it doesn't exist (in case of empty DB), then insert
    let conn = Connection::open(&db_path).map_err(|e| e.to_string())?;

    // We don't try to create the schema if we are just inserting/updating,
    // because Lutris already manages the real schema.
    // We check if it exists first because slug is not UNIQUE in Lutris db.
    let existing_id: Result<i64, _> = conn.query_row(
        "SELECT id FROM games WHERE slug = ?1",
        params![lutris_slug],
        |row| row.get(0),
    );

    let mount_path = format!("{}/.local/share/ludus/mounts/{}_overlay", std::env::var("HOME").unwrap_or_default(), game_id);
    let full_exe_path = format!("{}/{}", mount_path, executable_path);

    if existing_id.is_ok() {
        // The game is already in Lutris. We MUST NOT overwrite its full YAML or DB entry to preserve custom configs!
        // But we DO update the `exe` field to reflect changes made in Atelier.
        let existing_configpath = get_lutris_configpath(&lutris_slug);
        if !existing_configpath.is_empty() {
            let lutris_games_dir = format!("{}/.config/lutris/games", std::env::var("HOME").unwrap_or_default());
            let yaml_path = format!("{}/{}.yml", lutris_games_dir, existing_configpath);
            if Path::new(&yaml_path).exists() {
                let raw = std::fs::read_to_string(&yaml_path).unwrap_or_default();
                if let Ok(mut yaml_val) = serde_yaml::from_str::<serde_yaml::Value>(&raw) {
                    if let Some(game) = yaml_val.get_mut("game").and_then(|g| g.as_mapping_mut()) {
                        game.insert(
                            serde_yaml::Value::String("exe".to_string()),
                            serde_yaml::Value::String(full_exe_path.clone()),
                        );
                    }
                    if let Ok(new_yaml) = serde_yaml::to_string(&yaml_val) {
                        let _ = std::fs::write(&yaml_path, new_yaml);
                    }
                }
            }
        }
        return Ok(());
    }

    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();
    let configpath = format!("{}-{}", lutris_slug, ts);

    let downloaded_yml = format!("{}/archives/{}.yml", install_dir, game_id);
    let yaml_content = if Path::new(&downloaded_yml).exists() {
        let raw = std::fs::read_to_string(&downloaded_yml).unwrap_or_default();
        if let Ok(mut yaml_val) = serde_yaml::from_str::<serde_yaml::Value>(&raw) {
            if let Some(game) = yaml_val.get_mut("game") {
                if let Some(game_map) = game.as_mapping_mut() {
                    game_map.insert(
                        serde_yaml::Value::String("exe".to_string()),
                        serde_yaml::Value::String(full_exe_path.clone()),
                    );
                    game_map.insert(
                        serde_yaml::Value::String("prefix".to_string()),
                        serde_yaml::Value::String(prefix_dest.clone()),
                    );
                }
            }
            
            // Override wine version if the runner is wine
            if runner == "wine" {
                let best_wine = get_best_wine_runner();
                if best_wine != "wine" {
                    let wine_node = yaml_val.as_mapping_mut().unwrap()
                        .entry(serde_yaml::Value::String("wine".to_string()))
                        .or_insert(serde_yaml::Value::Mapping(serde_yaml::Mapping::new()));
                        
                    if let Some(wine_map) = wine_node.as_mapping_mut() {
                        wine_map.insert(
                            serde_yaml::Value::String("version".to_string()),
                            serde_yaml::Value::String(best_wine),
                        );
                    }
                }
            }
            
            serde_yaml::to_string(&yaml_val).unwrap_or_else(|_| raw.clone())
        } else {
            let mut patched = String::new();
            for line in raw.lines() {
                let t = line.trim();
                if t.starts_with("exe:") && (t.len() == 4 || t.chars().nth(4) == Some(' ')) {
                    patched.push_str(&format!("  exe: {}\n", full_exe_path));
                } else if t.starts_with("prefix:") && (t.len() == 7 || t.chars().nth(7) == Some(' ')) {
                    patched.push_str(&format!("  prefix: {}\n", prefix_dest));
                } else {
                    patched.push_str(&format!("{}\n", line));
                }
            }
            patched
        }
    } else {
        let best_wine = get_best_wine_runner();
        let wine_section = if runner == "wine" && best_wine != "wine" {
            format!("\nwine:\n  version: {}", best_wine)
        } else {
            String::new()
        };

        format!(
            "game:
  arch: win64
  exe: {exe}
  prefix: {prefix}
runner: {runner}{wine_section}
",
            exe = full_exe_path,
            prefix = prefix_dest,
            runner = runner,
            wine_section = wine_section
        )
    };

    let lutris_games_dir = format!("{}/.config/lutris/games", std::env::var("HOME").unwrap_or_default());
    std::fs::create_dir_all(&lutris_games_dir).map_err(|e| e.to_string())?;

    // We must use configpath.yml for Lutris to find it
    let yaml_path = format!("{}/{}.yml", lutris_games_dir, configpath);
    std::fs::write(&yaml_path, yaml_content).map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT INTO games (name, slug, runner, platform, configpath, installed, directory) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![title, lutris_slug, runner, "Windows", configpath, 1, prefix_dest],
    ).map_err(|e| format!("DB Insert Error: {}", e))?;

    Ok(())
}

fn get_lutris_configpath(slug: &str) -> String {
    let db_path = format!(
        "{}/.local/share/lutris/pga.db",
        std::env::var("HOME").unwrap_or_default()
    );
    if let Ok(conn) = Connection::open(&db_path) {
        if let Ok(configpath) = conn.query_row(
            "SELECT configpath FROM games WHERE slug = ?1",
            params![slug],
            |row| row.get::<_, String>(0),
        ) {
            return configpath;
        }
    }
    slug.to_string()
}

#[tauri::command]
fn get_lutris_config(lutris_slug: String) -> Result<String, String> {
    let configpath = get_lutris_configpath(&lutris_slug);
    let lutris_conf_path = format!(
        "{}/.config/lutris/games/{}.yml",
        std::env::var("HOME").unwrap_or_default(),
        configpath
    );
    if !Path::new(&lutris_conf_path).exists() {
        return Ok("{}".to_string());
    }

    let yaml_str = std::fs::read_to_string(&lutris_conf_path).map_err(|e| e.to_string())?;
    let yaml_val: serde_yaml::Value = serde_yaml::from_str(&yaml_str).map_err(|e| e.to_string())?;

    serde_json::to_string(&yaml_val).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_lutris_config(
    install_dir: String,
    game_id: String,
    lutris_slug: String,
    config_json: String,
) -> Result<(), String> {
    let json_val: serde_json::Value =
        serde_json::from_str(&config_json).map_err(|e| e.to_string())?;
    let yaml_str = serde_yaml::to_string(&json_val).map_err(|e| e.to_string())?;

    let configpath = get_lutris_configpath(&lutris_slug);
    let lutris_conf_path = format!(
        "{}/.config/lutris/games/{}.yml",
        std::env::var("HOME").unwrap_or_default(),
        configpath
    );
    std::fs::write(&lutris_conf_path, &yaml_str).map_err(|e| e.to_string())?;

    let local_archive_path = format!("{}/archives/{}.yml", install_dir, game_id);
    std::fs::write(&local_archive_path, &yaml_str).map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
async fn sync_lutris_config(
    install_dir: String,
    game_id: String,
    lutris_slug: String,
) -> Result<(), String> {
    let configpath = get_lutris_configpath(&lutris_slug);
    let lutris_conf_path = format!(
        "{}/.config/lutris/games/{}.yml",
        std::env::var("HOME").unwrap_or_default(),
        configpath
    );
    
    if !std::path::Path::new(&lutris_conf_path).exists() {
        return Err("El archivo de configuración de Lutris no existe.".to_string());
    }

    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let rclone_path = crate::social::get_rclone_bin();
    let remote_path = format!("{}:Games/{}/lutris.yml", get_remote_name(), game_id);

    let output = Command::new(&rclone_path)
        .args(["copyto", &lutris_conf_path, &remote_path, "--drive-root-folder-id", &folder_id])
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        return Err(format!("Fallo al subir a G-Vault: {}", String::from_utf8_lossy(&output.stderr)));
    }
    
    // También guardar una copia local en archives/ por consistencia
    let local_archive_path = format!("{}/archives/{}.yml", install_dir, game_id);
    let _ = std::fs::copy(&lutris_conf_path, &local_archive_path);

    Ok(())
}

fn find_file_recursive(dir: &Path, filename: &str) -> Option<std::path::PathBuf> {
    if dir.is_dir() {
        if let Ok(entries) = std::fs::read_dir(dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.is_dir() {
                    if let Some(found) = find_file_recursive(&path, filename) {
                        return Some(found);
                    }
                } else if path.file_name().and_then(|n| n.to_str()) == Some(filename) {
                    return Some(path);
                }
            }
        }
    }
    None
}


#[derive(serde::Serialize, serde::Deserialize)]
pub struct EmulatorInfo {
    pub name: String,
    pub executable: String,
    pub download_url: String,
    pub github_repo: Option<String>,
}

fn get_emulator_info(platform: &str) -> Option<EmulatorInfo> {
    match platform {
        "Nintendo Switch" => Some(EmulatorInfo {
            github_repo: None,
            name: "Eden".to_string(),
            executable: "eden.AppImage".to_string(),
            download_url: "https://github.com/eden-emu/eden/releases/latest/download/eden.AppImage".to_string(), // Placeholder url
        }),
        "PS4" => Some(EmulatorInfo {
            github_repo: Some("shadps4-emu/shadPS4".to_string()),
            name: "shadPS4".to_string(),
            executable: "shadps4.AppImage".to_string(),
            download_url: "https://github.com/shadps4-emu/shadPS4/releases/latest/download/shadps4-linux.AppImage".to_string(),
        }),
        "PS3" => Some(EmulatorInfo {
            github_repo: None,
            name: "RPCS3".to_string(),
            executable: "rpcs3.AppImage".to_string(),
            download_url: "https://github.com/RPCS3/rpcs3-binaries-linux/releases/download/build-latest/rpcs3-v0.0.32-16614-27909a32_linux64.AppImage".to_string(),
        }),
        "PS2" => Some(EmulatorInfo {
            github_repo: Some("PCSX2/pcsx2".to_string()),
            name: "PCSX2".to_string(),
            executable: "pcsx2.AppImage".to_string(),
            download_url: "https://github.com/PCSX2/pcsx2/releases/latest/download/pcsx2.AppImage".to_string(),
        }),
        "PS1" => Some(EmulatorInfo {
            github_repo: Some("stenzek/duckstation".to_string()),
            name: "DuckStation".to_string(),
            executable: "duckstation.AppImage".to_string(),
            download_url: "https://github.com/stenzek/duckstation/releases/latest/download/DuckStation-x64.AppImage".to_string(),
        }),
        "GameCube" => Some(EmulatorInfo {
            github_repo: None,
            name: "Dolphin".to_string(),
            executable: "dolphin.AppImage".to_string(),
            download_url: "https://github.com/dolphin-emu/dolphin/releases/latest/download/dolphin.AppImage".to_string(),
        }),
        "N64" => Some(EmulatorInfo {
            github_repo: Some("Rosalie241/RMG".to_string()),
            name: "RMG".to_string(),
            executable: "rmg.AppImage".to_string(),
            download_url: "https://github.com/Rosalie241/RMG/releases/latest/download/RMG-Portable-Linux64.AppImage".to_string(),
        }),
        "PS Vita" => Some(EmulatorInfo {
            github_repo: Some("Vita3K/Vita3K".to_string()),
            name: "Vita3K".to_string(),
            executable: "vita3k.AppImage".to_string(),
            download_url: "https://github.com/Vita3K/Vita3K/releases/download/continuous/Vita3K-x86_64.AppImage".to_string(),
        }),
        "PSP" => Some(EmulatorInfo {
            github_repo: Some("hrydgard/ppsspp".to_string()),
            name: "PPSSPP".to_string(),
            executable: "ppsspp.AppImage".to_string(),
            download_url: "https://github.com/hrydgard/ppsspp/releases/latest/download/PPSSPP-x86_64.AppImage".to_string(),
        }),
        "Wii" => Some(EmulatorInfo {
            github_repo: None,
            name: "Dolphin".to_string(),
            executable: "dolphin.AppImage".to_string(),
            download_url: "https://github.com/dolphin-emu/dolphin/releases/latest/download/dolphin.AppImage".to_string(),
        }),
        "Wii U" => Some(EmulatorInfo {
            github_repo: Some("cemu-project/Cemu".to_string()),
            name: "Cemu".to_string(),
            executable: "cemu.AppImage".to_string(),
            download_url: "https://github.com/cemu-project/Cemu/releases/latest/download/Cemu.AppImage".to_string(),
        }),
        "3DS" => Some(EmulatorInfo {
            github_repo: None,
            name: "Citra".to_string(),
            executable: "citra.AppImage".to_string(),
            download_url: "https://github.com/citra-emu/citra/releases/latest/download/citra.AppImage".to_string(),
        }),
        "NDS" => Some(EmulatorInfo {
            github_repo: Some("melonDS-emu/melonDS".to_string()),
            name: "MelonDS".to_string(),
            executable: "melonds.AppImage".to_string(),
            download_url: "https://github.com/melonDS-emu/melonDS/releases/latest/download/melonDS.AppImage".to_string(),
        }),
        "GBA" => Some(EmulatorInfo {
            github_repo: Some("mgba-emu/mgba".to_string()),
            name: "mGBA".to_string(),
            executable: "mgba.AppImage".to_string(),
            download_url: "https://github.com/mgba-emu/mgba/releases/latest/download/mGBA.AppImage".to_string(),
        }),
        _ => None,
    }
}

fn get_system_emulator(platform: &str) -> Option<String> {
    let bins = match platform {
        "PS2" => vec!["pcsx2-qt", "pcsx2", "PCSX2"],
        "PS3" => vec!["rpcs3"],
        "PS1" => vec!["duckstation-qt", "duckstation", "duckstation-nogui"],
        "GameCube" => vec!["dolphin-emu"],
        "N64" => vec!["RMG", "rmg", "m64p"],
        "PS Vita" => vec!["vita3k", "Vita3K"],
        "PSP" => vec!["ppsspp-qt", "ppsspp", "PPSSPP"],
        "Wii" => vec!["dolphin-emu"],
        "Wii U" => vec!["cemu"],
        "3DS" => vec!["citra-qt", "citra"],
        "NDS" => vec!["melonds", "melonDS"],
        "GBA" => vec!["mgba-qt", "mgba"],
        "Nintendo Switch" => vec!["suyu", "ryujinx", "yuzu", "eden"],
        "PS4" => vec!["shadps4"],
        _ => vec![],
    };
    for bin in bins {
        if let Ok(output) = std::process::Command::new("which").arg(bin).output() {
            if output.status.success() {
                return Some(bin.to_string());
            }
        }
    }
    None
}

async fn ensure_emulator_installed(app: &tauri::AppHandle, platform: &str, sgdb_api_key: &str) -> Result<String, String> {
    if let Some(sys_bin) = get_system_emulator(platform) {
        return Ok(sys_bin);
    }

    let info = get_emulator_info(platform).ok_or(format!("Emulador para {} no encontrado en el sistema ni soportado para descarga automática", platform))?;
    
    let home = std::env::var("HOME").unwrap_or_default();
    let emu_dir = format!("{}/.config/ludus/emulators", home);
    std::fs::create_dir_all(&emu_dir).map_err(|e| e.to_string())?;
    
    let emu_path = format!("{}/{}", emu_dir, info.executable);
    
    let auto_id = info.name.to_lowercase().replace(" ", "-");
    let default_cli = match platform {
        "PS3" => "--no-gui \"%ROM%\"",
        "Nintendo Switch" => "-f -g \"%ROM%\"",
        "PS4" => "\"%ROM%\"",
        "PS2" => "-fullscreen -batch \"%ROM%\"",
        "PS1" => "-batch -fullscreen \"%ROM%\"",
        "PS Vita" | "PSP" | "GameCube" => "-f \"%ROM%\"",
        "N64" => "--play \"%ROM%\"",
        "Wii" | "Wii U" => "-e \"%ROM%\"",
        _ => "-fullscreen \"%ROM%\""
    };

    let sgdb_api_key_clone = sgdb_api_key.to_string();
    if std::path::Path::new(&emu_path).exists() {
        check_and_add_profile(&auto_id, &info.name, platform, emu_path.clone(), default_cli, &sgdb_api_key_clone).await;
        return Ok(emu_path);
    }
    
    let mut final_url = info.download_url.clone();
    if let Some(repo) = &info.github_repo {
        let api_url = format!("https://api.github.com/repos/{}/releases/latest", repo);
        let api_cmd = format!("curl -s '{}' | grep browser_download_url | grep -i appimage | grep -iv 'arm' | grep -iv 'aarch64' | grep -iv 'sse2' | head -n 1 | cut -d '\"' -f 4", api_url);
        if let Ok(output) = std::process::Command::new("bash").args(["-c", &api_cmd]).output() {
            let url = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if !url.is_empty() {
                final_url = url;
            }
        }
    } else if info.name == "Eden" {
        let api_cmd = "curl -s 'https://git.eden-emu.dev/api/v1/repos/eden-emu/eden/releases/latest' | python3 -c \"import sys, json; print(next(a['browser_download_url'] for a in json.load(sys.stdin)['assets'] if 'AppImage' in a['name'] and 'amd64-clang-pgo' in a['name'] and 'zsync' not in a['name']))\"";
        if let Ok(output) = std::process::Command::new("bash").args(["-c", api_cmd]).output() {
            let url = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if url.starts_with("http") {
                final_url = url;
            }
        }
    }
    
    let rclone_path = crate::social::get_rclone_bin();
    let mut child = std::process::Command::new(&rclone_path)
        .args(["copyurl", &final_url, &emu_path, "--use-json-log", "-v"])
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;
        
    let mut th_handle = None;
    if let Some(stderr) = child.stderr.take() {
        th_handle = Some(spawn_rclone_progress_thread(
            app.clone(),
            stderr,
            "emulator_download".to_string(),
            format!("Descargando {}...", info.name),
            false,
            0.0,
            100.0,
        ));
    }
    
    let status = child.wait().map_err(|e| e.to_string())?;
    if let Some(h) = th_handle { let _ = h.join(); }

    if !status.success() {
        let _ = std::fs::remove_file(&emu_path);
        return Err(format!("Error descargando {}: Falló rclone copyurl. Verifica tu conexión a internet o el enlace de descarga.", info.name));
    }
    
    // Make executable
    let _ = Command::new("chmod").args(["+x", &emu_path]).output();
    
    let _ = app.emit("transfer_progress", TransferStats {
        game_id: "emulator_download".to_string(),
        text: format!("{} listo.", info.name),
        progress: 100.0,
        speed_mbps: 0.0,
        eta_seconds: 0.0,
        transferred_bytes: 0.0,
        total_bytes: 0.0,
        is_upload: false,
    });
    
    check_and_add_profile(&auto_id, &info.name, platform, emu_path.clone(), default_cli, &sgdb_api_key_clone).await;
    Ok(emu_path)
}

async fn check_and_add_profile(auto_id: &str, info_name: &str, platform: &str, path_to_add: String, default_cli: &str, sgdb_api_key: &str) {
    let mut emulators: Vec<EmulatorProfile> = get_local_emulators().unwrap_or_default();
    if !emulators.iter().any(|e| e.id == auto_id) {
        let mut logo_url = None;
        if !sgdb_api_key.is_empty() {
            if let Ok(res) = search_steamgriddb(info_name.to_string(), sgdb_api_key.to_string()).await {
                if let Ok(json) = serde_json::from_str::<serde_json::Value>(&res) {
                    if let Some(logo) = json.get("logo").and_then(|l| l.as_str()) {
                        logo_url = Some(logo.to_string());
                    }
                }
            }
        }
        emulators.push(EmulatorProfile {
            id: auto_id.to_string(),
            name: info_name.to_string(),
            platform: platform.to_string(),
            executable_path: path_to_add,
            cli_arguments: default_cli.to_string(),
            requires_wine: false,
            logo_url,
            custom_bg: None,
        });
        let home = std::env::var("HOME").unwrap_or_default();
        let path = format!("{}/.config/ludus/emulators.json", home);
        if let Ok(data) = serde_json::to_string_pretty(&emulators) {
            let _ = std::fs::write(&path, data);
        }
    }
}

#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct EmulatorProfile {
    pub id: String,
    pub name: String,
    pub platform: String,
    pub executable_path: String,
    pub cli_arguments: String,
    pub requires_wine: bool,
    pub logo_url: Option<String>,
    pub custom_bg: Option<String>,
}

#[tauri::command]
fn get_local_emulators() -> Result<Vec<EmulatorProfile>, String> {
    let home = std::env::var("HOME").unwrap_or_default();
    let path = format!("{}/.config/ludus/emulators.json", home);
    if !std::path::Path::new(&path).exists() {
        return Ok(Vec::new());
    }
    let data = std::fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str(&data).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_emulator_profile(profile: EmulatorProfile) -> Result<(), String> {
    let home = std::env::var("HOME").unwrap_or_default();
    let path = format!("{}/.config/ludus/emulators.json", home);
    let mut emulators: Vec<EmulatorProfile> = get_local_emulators().unwrap_or_default();
    
    if let Some(existing) = emulators.iter_mut().find(|e| e.id == profile.id) {
        *existing = profile;
    } else {
        emulators.push(profile);
    }
    
    let data = serde_json::to_string_pretty(&emulators).map_err(|e| e.to_string())?;
    std::fs::write(&path, data).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_emulator_profile(id: String) -> Result<(), String> {
    let home = std::env::var("HOME").unwrap_or_default();
    let path = format!("{}/.config/ludus/emulators.json", home);
    let mut emulators: Vec<EmulatorProfile> = get_local_emulators().unwrap_or_default();
    
    emulators.retain(|e| e.id != id);
    
    let data = serde_json::to_string_pretty(&emulators).map_err(|e| e.to_string())?;
    std::fs::write(&path, data).map_err(|e| e.to_string())?;
    Ok(())
}

fn get_emulator_save_dirs(emu_name: &str) -> Vec<String> {
    let home = std::env::var("HOME").unwrap_or_default();
    match emu_name.to_lowercase().as_str() {
        name if name.contains("rpcs3") => vec![format!("{}/.config/rpcs3/dev_hdd0/home/00000001/savedata", home)],
        name if name.contains("duckstation") => vec![format!("{}/.local/share/duckstation/memcards", home)],
        name if name.contains("pcsx2") => vec![format!("{}/.config/PCSX2/memcards", home), format!("{}/.local/share/PCSX2/memcards", home)],
        name if name.contains("dolphin") => vec![format!("{}/.local/share/dolphin-emu/GC", home), format!("{}/.local/share/dolphin-emu/Wii/title", home)],
        name if name.contains("cemu") => vec![format!("{}/.local/share/Cemu/mlc01/usr/save", home)],
        name if name.contains("citra") => vec![format!("{}/.local/share/citra-emu/sdmc", home)],
        name if name.contains("rmg") => vec![format!("{}/.local/share/RMG/Save", home)],
        name if name.contains("vita3k") => vec![format!("{}/.local/share/Vita3K/Vita3K/ux0/user/00/savedata", home)],
        name if name.contains("ppsspp") => vec![format!("{}/.config/ppsspp/PSP/SAVEDATA", home)],
        name if name.contains("shadps4") => vec![format!("{}/.config/shadps4/user/savedata", home)],
        name if name.contains("eden") || name.contains("suyu") || name.contains("yuzu") || name.contains("ryujinx") => vec![
            format!("{}/.local/share/yuzu/nand/user/save", home),
            format!("{}/.local/share/suyu/nand/user/save", home),
            format!("{}/.config/Ryujinx/bis/user/save", home),
            format!("{}/.local/share/eden/nand/user/save", home)
        ],
        _ => vec![]
    }
}

fn sync_emu_saves(install_dir: &str, emu_path: &str, rom_path: &str, to_global: bool) {
    let emu_name = std::path::Path::new(emu_path).file_name().unwrap_or_default().to_string_lossy().to_string();
    let save_dirs = get_emulator_save_dirs(&emu_name);
    let emu_saves_dir = format!("{}/archives/emu_saves", install_dir);
    let _ = std::fs::create_dir_all(&emu_saves_dir);

    for dir in save_dirs {
        if !dir.is_empty() {
            let dir_name = std::path::Path::new(&dir).file_name().unwrap_or_default().to_string_lossy().to_string();
            let local_backup = format!("{}/{}", emu_saves_dir, dir_name);
            
            if to_global {
                if std::path::Path::new(&local_backup).exists() {
                    let _ = std::fs::create_dir_all(&dir);
                    let _ = std::process::Command::new("cp").args(["-r", &format!("{}/.", local_backup), &dir]).output();
                }
            } else {
                if std::path::Path::new(&dir).exists() {
                    let _ = std::fs::create_dir_all(&local_backup);
                    let _ = std::process::Command::new("cp").args(["-r", &format!("{}/.", dir), &local_backup]).output();
                }
            }
        }
    }

    let rom_dir = std::path::Path::new(rom_path).parent().unwrap_or_else(|| std::path::Path::new("")).to_string_lossy().to_string();
    if !rom_dir.is_empty() {
        let extensions = ["sav", "srm", "rtc", "mci"];
        if to_global {
            for ext in extensions.iter() {
                let _ = std::process::Command::new("sh").arg("-c").arg(format!("cp {}/*.{} {}/ 2>/dev/null", emu_saves_dir, ext, rom_dir)).output();
            }
        } else {
            for ext in extensions.iter() {
                let _ = std::process::Command::new("sh").arg("-c").arg(format!("cp {}/*.{} {}/ 2>/dev/null", rom_dir, ext, emu_saves_dir)).output();
            }
        }
    }
}

#[tauri::command]
async fn run_emulator_game(
    app: AppHandle,
    install_dir: String,
    game_id: String,
    platform: String,
    executable_path: String,
    sgdb_api_key: String,
) -> Result<(), String> {
    // 1. Determine if we have a custom emulator profile
    let mut custom_profile = None;
    if let Ok(profiles) = get_local_emulators() {
        if let Some(profile) = profiles.into_iter().find(|p| p.id == platform || p.platform == platform) {
            custom_profile = Some(profile);
        }
    }

    let emu_path = if let Some(ref profile) = custom_profile {
        let path = profile.executable_path.clone();
        if !std::path::Path::new(&path).exists() {
            return Err(format!("El ejecutable del emulador personalizado no existe: {}", path));
        }
        path
    } else {
        // Fallback to auto-download/system
        ensure_emulator_installed(&app, &platform, &sgdb_api_key).await?
    };

    // 2. Prepare Rom Path
    let mut rom_path = String::new();
    if !executable_path.is_empty() {
        let real_sqfs_path = format!("{}/sqfs/{}.sqfs", install_dir, game_id);
        rom_path = format!("{}/{}", install_dir, executable_path);

        if std::path::Path::new(&real_sqfs_path).exists() {
            let mut is_squashfs = false;
            if let Ok(mut file) = std::fs::File::open(&real_sqfs_path) {
                use std::io::Read;
                let mut magic = [0u8; 4];
                if file.read_exact(&mut magic).is_ok() {
                    if magic == [b'h', b's', b'q', b's'] || magic == [b's', b'q', b's', b'h'] {
                        is_squashfs = true;
                    }
                }
            }

            if is_squashfs {
                let mount_ro = format!("{}/.local/share/ludus/mounts/{}_ro", std::env::var("HOME").unwrap_or_default(), game_id);
                let _ = std::process::Command::new("fusermount").args(["-u", "-z", &mount_ro]).output();
                let _ = std::fs::create_dir_all(&mount_ro);

                let output1 = std::process::Command::new("squashfuse").args([&real_sqfs_path, &mount_ro]).output();
                if let Ok(out) = output1 {
                    if !out.status.success() {
                        return Err(format!("Error montando el juego: {}", String::from_utf8_lossy(&out.stderr)));
                    }
                } else {
                    return Err("No se pudo ejecutar squashfuse".to_string());
                }
                rom_path = format!("{}/{}", mount_ro, executable_path);
            } else {
                if std::path::Path::new(&rom_path).exists() {
                    let _ = std::fs::remove_file(&rom_path);
                }
                if let Err(_) = std::fs::hard_link(&real_sqfs_path, &rom_path) {
                    let _ = std::fs::copy(&real_sqfs_path, &rom_path);
                }
            }
        }
    }

    // 3. Launch Command
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if let Ok(mut perms) = std::fs::metadata(&emu_path).map(|m| m.permissions()) {
            perms.set_mode(0o755);
            let _ = std::fs::set_permissions(&emu_path, perms);
        }
    }
    let mut cmd;
    if let Some(profile) = custom_profile {
        if profile.requires_wine {
            cmd = std::process::Command::new("wine");
            cmd.arg(&emu_path);
        } else {
            cmd = std::process::Command::new(&emu_path);
        }
        
        if !executable_path.is_empty() {
            let mut parsed_args = Vec::new();
            let mut current_arg = String::new();
            let mut in_quotes = false;
            
            for c in profile.cli_arguments.chars() {
                match c {
                    '"' => in_quotes = !in_quotes,
                    ' ' if !in_quotes => {
                        if !current_arg.is_empty() {
                            parsed_args.push(current_arg.clone());
                            current_arg.clear();
                        }
                    }
                    _ => current_arg.push(c),
                }
            }
            if !current_arg.is_empty() {
                parsed_args.push(current_arg);
            }
            
            let final_args: Vec<String> = parsed_args.into_iter().map(|arg| arg.replace("%ROM%", &rom_path)).collect();
            cmd.args(final_args);
        }
    } else {
        cmd = std::process::Command::new(&emu_path);
        if !executable_path.is_empty() {
            // Memory Card isolation para PCSX2
            if emu_path.to_lowercase().contains("pcsx2") {
                let memcard_path = format!("{}/archives/emu_saves/memcard.ps2", install_dir);
                let _ = std::fs::create_dir_all(format!("{}/archives/emu_saves", install_dir));
                
                // Si la memcard no existe, podemos crear un archivo vacío o dejar que PCSX2 lo formatee
                if !std::path::Path::new(&memcard_path).exists() {
                    let _ = std::fs::File::create(&memcard_path);
                }
                
                cmd.args(["-fullscreen", "-slowboot", "-batch", &format!("--memcard1={}", memcard_path)]);
            } else if emu_path.to_lowercase().contains("yuzu") || emu_path.to_lowercase().contains("ryujinx") || emu_path.to_lowercase().contains("eden") {
                cmd.arg("-f");
            }
            cmd.arg(&rom_path);
        }
    }

    cmd.env_remove("LD_LIBRARY_PATH");

    // Download save before launch
    let _ = download_save(install_dir.clone(), game_id.clone()).await;
    sync_emu_saves(&install_dir, &emu_path, &rom_path, true);

    let mut child = cmd.spawn().map_err(|e| format!("Error iniciando emulador: {}", e))?;
    let child_pid = child.id();
    if let Ok(mut map) = get_pids().lock() {
        map.insert(game_id.clone(), child_pid);
    }

    use tauri::Emitter;
    let _ = app.emit("game-started", game_id.clone());

    let app_clone = app.clone();
    let install_dir_clone = install_dir.clone();
    let game_id_clone = game_id.clone();
    
    std::thread::spawn(move || {
        let _ = child.wait();
        let install_dir_sync = install_dir_clone.clone();
        let emu_path_sync = emu_path.clone();
        let rom_path_sync = rom_path.clone();
        sync_emu_saves(&install_dir_sync, &emu_path_sync, &rom_path_sync, false);

        if let Ok(mut map) = get_pids().lock() {
            map.remove(&game_id_clone);
        }
        
        // Upload save after emulator closes
        if let Ok(rt) = tokio::runtime::Runtime::new() {
            rt.block_on(async {
                let _ = upload_save(install_dir_clone, game_id_clone.clone()).await;
            });
        }
        
        let _ = app_clone.emit("game-stopped", game_id_clone);
    });

    Ok(())
}

fn get_wineserver_pids(prefix: &str) -> Vec<u32> {
    let mut pids = Vec::new();
    if let Ok(entries) = std::fs::read_dir("/proc") {
        for entry in entries.filter_map(Result::ok) {
            if let Ok(file_type) = entry.file_type() {
                if file_type.is_dir() {
                    let dir_name = entry.file_name().to_string_lossy().to_string();
                    if let Ok(pid) = dir_name.parse::<u32>() {
                        let comm_path = entry.path().join("comm");
                        if let Ok(comm) = std::fs::read_to_string(&comm_path) {
                            if comm.trim() == "wineserver" {
                                let env_path = entry.path().join("environ");
                                if let Ok(env) = std::fs::read(&env_path) {
                                    let env_str = String::from_utf8_lossy(&env);
                                    let prefix_env = format!("WINEPREFIX={}", prefix);
                                    if env_str.contains(&prefix_env) {
                                        pids.push(pid);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    pids
}

#[tauri::command]
fn is_game_mounted(game_id: String) -> bool {
    let game_id = match crate::sanitize_id(&game_id) { Ok(id) => id, Err(_) => return false };
    let home_dir = std::env::var("HOME").unwrap_or_default();
    let mount_ro = format!("{}/.local/share/ludus/mounts/{}_ro", home_dir, game_id);
    std::path::Path::new(&mount_ro).exists()
}

#[tauri::command]
async fn run_lutris_game(
    app_handle: tauri::AppHandle,
    lutris_slug: String,
    install_dir: Option<String>,
    game_id: Option<String>,
    use_goldberg: Option<bool>,
    steam_appid: Option<String>,
    player_name: Option<String>,
    enabled_mods: Option<Vec<String>>,
) -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    
    let mut root_path = PathBuf::new();

    let lutris_conf_path = format!(
        "{}/.config/lutris/games/{}.yml",
        _home, get_lutris_configpath(&lutris_slug)
    );
    if let Ok(yaml_str) = std::fs::read_to_string(&lutris_conf_path) {
        if let Ok(yaml_val) = serde_yaml::from_str::<serde_yaml::Value>(&yaml_str) {
            if let Some(exe) = yaml_val.get("game").and_then(|g| g.get("exe")).and_then(|e| e.as_str()) {
                if let Some(parent) = Path::new(exe).parent() {
                    root_path = parent.to_path_buf();
                }
            }
        }
    }

    if let (Some(dir), Some(id)) = (&install_dir, &game_id) {
        // --- 1. DOWNLOAD SAVE ---
        let _ = download_save(dir.clone(), id.clone()).await;

        // --- 2. MOUNT SQFS IF EXISTS ---
        let sqfs_path = format!("{}/sqfs/{}.sqfs", dir, id);
        if Path::new(&sqfs_path).exists() {
            let mods_to_mount = enabled_mods.unwrap_or_default();
            let _ = mount_game(dir.clone(), id.clone(), mods_to_mount).await;
        }

        if root_path.as_os_str().is_empty() {
            let game_mount = format!("{}/.local/share/ludus/mounts/{}_overlay", _home, id);
            root_path = PathBuf::from(game_mount);
        }

        if use_goldberg == Some(true) {
            // Modo INYECCIÓN Goldberg
            let appid = steam_appid.unwrap_or_else(|| "480".to_string());
            let p_name = player_name.unwrap_or_else(|| "LudusPlayer".to_string());
            let home_dir = std::env::var("HOME").unwrap_or_default();
            let gbe_dir = format!("{}/.local/share/ludus/goldberg", home_dir);

            for dll_name in &["steam_api64.dll", "steam_api.dll"] {
                if let Some(target) = find_file_recursive(&root_path, dll_name) {
                    let bak_path = target.with_file_name(format!("{}.bak", dll_name));
                    let gbe_dll = Path::new(&gbe_dir).join(dll_name);

                    if gbe_dll.exists() {
                        if !bak_path.exists() {
                            let _ = std::fs::copy(&target, &bak_path);
                        }
                        let _ = std::fs::copy(&gbe_dll, &target);
                        if let Some(parent) = target.parent() {
                            let _ = std::fs::write(parent.join("steam_appid.txt"), &appid);
                            let settings_dir = parent.join("steam_settings");
                            let _ = std::fs::create_dir_all(&settings_dir);
                            let _ = std::fs::write(settings_dir.join("force_account_name.txt"), &p_name);
                        }
                    }
                }
            }
        } else {
            // Modo RESTAURACIÓN
            for dll_name in &["steam_api64.dll", "steam_api.dll"] {
                let bak_name = format!("{}.bak", dll_name);
                if let Some(bak_target) = find_file_recursive(&root_path, &bak_name) {
                    let original_dll = bak_target.with_file_name(dll_name);
                    let _ = std::fs::rename(&bak_target, &original_dll);
                    if let Some(parent) = bak_target.parent() {
                        let _ = std::fs::remove_file(parent.join("steam_appid.txt"));
                        let _ = std::fs::remove_dir_all(parent.join("steam_settings"));
                    }
                }
            }
        }
    }

    // Gamepad Mod Detection
    let mut has_x360ce = false;
    let mut antimicrox_profile = None;
    
    if root_path.join("x360ce.ini").exists() {
        has_x360ce = true;
    }
    
    for entry in std::fs::read_dir(&root_path).into_iter().flatten().flatten() {
        if let Some(ext) = entry.path().extension() {
            if ext == "gamepad" {
                antimicrox_profile = Some(entry.path());
                break;
            }
        }
    }

    // Apply Lutris DLL Overrides
    if let Ok(yaml_str) = std::fs::read_to_string(&lutris_conf_path) {
        if let Ok(mut yaml_val) = serde_yaml::from_str::<serde_yaml::Value>(&yaml_str) {
            let mut modified = false;
            if let Some(wine) = yaml_val.get_mut("wine").and_then(|w| w.as_mapping_mut()) {
                let overrides_key = serde_yaml::Value::String("overrides".to_string());
                if has_x360ce {
                    if !wine.contains_key(&overrides_key) {
                        wine.insert(overrides_key.clone(), serde_yaml::Value::Mapping(serde_yaml::Mapping::new()));
                    }
                    if let Some(overrides) = wine.get_mut(&overrides_key).and_then(|o| o.as_mapping_mut()) {
                        for dll in &["xinput1_3", "xinput1_4", "xinput9_1_0", "xinput1_2", "xinput1_1"] {
                            overrides.insert(
                                serde_yaml::Value::String(dll.to_string()),
                                serde_yaml::Value::String("n,b".to_string())
                            );
                        }
                        modified = true;
                    }
                } else {
                    if let Some(overrides) = wine.get_mut(&overrides_key).and_then(|o| o.as_mapping_mut()) {
                        for dll in &["xinput1_3", "xinput1_4", "xinput9_1_0", "xinput1_2", "xinput1_1"] {
                            overrides.remove(&serde_yaml::Value::String(dll.to_string()));
                        }
                        modified = true;
                    }
                }
            }
            if modified {
                if let Ok(new_yaml) = serde_yaml::to_string(&yaml_val) {
                    let _ = std::fs::write(&lutris_conf_path, new_yaml);
                }
            }
        }
    }
    
    let mut antimicrox_child = None;
    if let Some(profile) = antimicrox_profile {
        if let Ok(child) = Command::new("flatpak")
            .args(["run", "io.github.antimicrox.antimicrox", "--hidden", "--profile", profile.to_str().unwrap()])
            .spawn() {
            antimicrox_child = Some(child);
        }
    }

    let mut lutris_child = Command::new("lutris")
        .arg(format!("lutris:rungame/{}", lutris_slug))
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|e| e.to_string())?;

    if let Some(ref id) = game_id {
        use tauri::Emitter;
        let _ = app_handle.emit("game-started", id.clone());
    }
    
    let gid = game_id.clone();
    let gid_clone = game_id.clone();
    let idir_clone = install_dir.clone();
    std::thread::spawn(move || {
        let _ = lutris_child.wait();

        let prefix_dest = format!(
            "{}/.local/share/ludus/prefixes/{}",
            std::env::var("HOME").unwrap_or_default(),
            gid_clone.as_deref().unwrap_or("")
        );

        let mut started = false;
        for _ in 0..15 {
            let pids = get_wineserver_pids(&prefix_dest);
            if !pids.is_empty() {
                started = true;
                break;
            }
            std::thread::sleep(std::time::Duration::from_secs(1));
        }

        if started {
            loop {
                let pids = get_wineserver_pids(&prefix_dest);
                if pids.is_empty() {
                    break;
                }
                std::thread::sleep(std::time::Duration::from_secs(2));
            }
        } else {
            std::thread::sleep(std::time::Duration::from_secs(3));
        }

        if let Some(mut amx) = antimicrox_child {
            let _ = amx.kill();
        }
        
        // --- 3. UPLOAD SAVE AFTER PLAYING ---
        if let (Some(dir), Some(id)) = (idir_clone, gid_clone) {
            if let Ok(rt) = tokio::runtime::Runtime::new() {
                rt.block_on(async {
                    let _ = upload_save(dir.clone(), id.clone()).await;
                    let _ = unmount_game(dir, id).await;
                });
            }
        }

        if let Some(id) = gid {
            use tauri::Emitter;
            let _ = app_handle.emit("game-stopped", id);
        }
    });

    Ok(())
}

#[tauri::command]
async fn authenticate_cloud() -> Result<(), String> {
    let provider = get_current_provider();
    let rclone_bin = crate::social::get_rclone_bin();
    let _ = Command::new(&rclone_bin)
        .args(["config", "delete", &get_remote_name()])
        .output();
        
    let mut child = if provider == "nextcloud" {
        let creds = load_nextcloud_credentials()?;
        // Al copiar/pegar suelen colarse espacios (sobre todo en contraseñas de aplicación).
        let raw_url = creds.url.trim();
        let user = creds.user.trim().to_string();
        let pass = creds.pass.trim().to_string();
        // Nextcloud redirige http->https y rclone descarta las credenciales en el redirect.
        let url = if raw_url.starts_with("http://") {
            raw_url.replacen("http://", "https://", 1)
        } else if !raw_url.starts_with("https://") {
            format!("https://{}", raw_url)
        } else {
            raw_url.to_string()
        };
        Command::new(&rclone_bin)
            .args([
                "config", "create", &get_remote_name(), "webdav",
                "url", &url,
                "vendor", "other",
                "user", &user,
                "pass", &pass
            ])
            .stdin(std::process::Stdio::piped())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::piped())
            .spawn()
            .map_err(|e| e.to_string())?
    } else {
        let creds = load_api_credentials()?;
        Command::new(&rclone_bin)
            .args([
                "config", "create", &get_remote_name(), "drive",
                "config_is_local", "true",
                "client_id", &creds.client_id,
                "client_secret", &creds.client_secret
            ])
            .stdin(std::process::Stdio::piped())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::piped())
            .spawn()
            .map_err(|e| {
                if e.kind() == std::io::ErrorKind::NotFound {
                    format!("Error crítico: La herramienta 'rclone' no está instalada.")
                } else {
                    e.to_string()
                }
            })?
    };

    if let Some(mut stdin) = child.stdin.take() {
        use std::io::Write;
        let _ = stdin.write_all(b"n\n");
    }
    
    let output = child.wait_with_output().map_err(|e| e.to_string())?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

async fn download_own_catalog() -> Result<serde_json::Value, String> {
    let config_dir = get_app_dir();
    let provider = crate::get_current_provider();
    let cache_path = format!("{}/catalog_cache_{}.json", config_dir, provider);
    
    // Prefer local cache to avoid Google Drive read-after-write stale cache issues
    if let Ok(content) = std::fs::read_to_string(&cache_path) {
        if let Ok(parsed) = serde_json::from_str(&content) {
            return Ok(parsed);
        }
    }

    let rclone_bin = crate::social::get_rclone_bin();
    let remote = crate::get_remote_name();
    let dest_path = format!("{}:G-Vault/catalogo.json", remote);

    if let Ok(output) = std::process::Command::new(&rclone_bin).args(["cat", &dest_path]).output() {
        if output.status.success() {
            if let Ok(content) = String::from_utf8(output.stdout) {
                if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&content) {
                    let _ = std::fs::write(&cache_path, &content);
                    return Ok(parsed);
                }
            }
        }
    }

    Ok(serde_json::json!({
        "version": "1.1",
        "games": []
    }))
}

async fn upload_own_catalog(catalog: &serde_json::Value) -> Result<(), String> {
    let config_dir = get_app_dir();
    let provider = crate::get_current_provider();
    let cache_path = format!("{}/catalog_cache_{}.json", config_dir, provider);
    let json_str = catalog.to_string();
    let _ = std::fs::write(&cache_path, &json_str);

    let rclone_bin = crate::social::get_rclone_bin();
    let remote = crate::get_remote_name();
    let dest_path = format!("{}:G-Vault/catalogo.json", remote);

    let mut child = std::process::Command::new(&rclone_bin)
        .args(["rcat", &dest_path])
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::null())
        .spawn()
        .map_err(|e| e.to_string())?;

    if let Some(mut stdin) = child.stdin.take() {
        use std::io::Write;
        let _ = stdin.write_all(json_str.as_bytes());
    }

    let status = child.wait().map_err(|e| e.to_string())?;
    if !status.success() {
        return Err("Error subiendo el catalogo con rclone".to_string());
    }

    Ok(())
}

#[tauri::command]
async fn fetch_catalog(friend_library_ids: Option<Vec<String>>) -> Result<String, String> {
    let friend_library_ids = friend_library_ids.map(|ids| {
        ids.into_iter()
            .filter_map(|id| sanitize_id(&id).ok())
            .collect::<Vec<_>>()
    });
    let config_dir = get_app_dir();
    let provider = crate::get_current_provider();
    let cache_path = format!("{}/catalog_cache_{}.json", config_dir, provider);
    
    let mut catalog = if let Ok(cached) = std::fs::read_to_string(&cache_path) {
        serde_json::from_str::<serde_json::Value>(&cached).unwrap_or_else(|_| serde_json::json!({
            "version": "1.1",
            "last_updated": "",
            "games": []
        }))
    } else {
        serde_json::json!({
            "version": "1.1",
            "last_updated": "",
            "games": []
        })
    };

    // 1. Fetch own catalog using rclone directly (Agnostic to cloud provider)
    let rclone_bin = crate::social::get_rclone_bin();
    let remote = crate::get_remote_name();
    let path = format!("{}:G-Vault/catalogo.json", remote);
    
    if let Ok(output) = std::process::Command::new(&rclone_bin).args(["cat", &path]).output() {
        if output.status.success() {
            if let Ok(text) = String::from_utf8(output.stdout) {
                if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(&text) {
                    catalog = parsed.clone();
                    let _ = std::fs::write(&cache_path, &text);
                }
            }
        }
    }

    if let Ok(token) = social::get_rclone_access_token().await {
        let client = reqwest::Client::new();
        
        // 2. Fetch friends' catalogs with concurrency limit (Rate-Limiting) and differential sync
        let semaphore = std::sync::Arc::new(tokio::sync::Semaphore::new(3));
        
        if let Some(ids) = friend_library_ids {
            let mut tasks = vec![];
            for friend_id in ids {
                let token_clone = token.clone();
                let client_clone = client.clone();
                let friend_id_clone = friend_id.clone();
                let permit = semaphore.clone().acquire_owned().await.unwrap();
                let f_cache_path = format!("{}/catalog_cache_{}.json", config_dir, friend_id);
                
                tasks.push(tokio::spawn(async move {
                    let _permit = permit; // Drop at the end of the async block
                    let q = format!("'{}' in parents and name = 'catalogo.json' and trashed = false", friend_id_clone);
                    let q_encoded = urlencoding::encode(&q);
                    let url = format!("https://www.googleapis.com/drive/v3/files?q={}&fields=files(id,modifiedTime)", q_encoded);
                    
                    if let Ok(res) = client_clone.get(&url).bearer_auth(&token_clone).send().await {
                        if let Ok(search_json) = res.json::<serde_json::Value>().await {
                            if let Some(files) = search_json.get("files").and_then(|f| f.as_array()) {
                                if let Some(file) = files.first() {
                                    if let (Some(file_id), Some(modified_time)) = (
                                        file.get("id").and_then(|v| v.as_str()),
                                        file.get("modifiedTime").and_then(|v| v.as_str()),
                                    ) {
                                        // Differential sync for friend
                                        let mut should_download = true;
                                        let mut cached_friend_cat: Option<serde_json::Value> = None;
                                        
                                        if let Ok(cache_content) = std::fs::read_to_string(&f_cache_path) {
                                            if let Ok(cached_json) = serde_json::from_str::<serde_json::Value>(&cache_content) {
                                                if let Some(cached_modified) = cached_json.get("_remote_modified_time").and_then(|v| v.as_str()) {
                                                    if cached_modified == modified_time {
                                                        should_download = false;
                                                        cached_friend_cat = Some(cached_json);
                                                    }
                                                }
                                            }
                                        }
                                        
                                        let mut friend_cat_to_process = cached_friend_cat;
                                        
                                        if should_download {
                                            let download_url = format!("https://www.googleapis.com/drive/v3/files/{}?alt=media", file_id);
                                            if let Ok(cat_res) = client_clone.get(&download_url).bearer_auth(&token_clone).send().await {
                                                if let Ok(text) = cat_res.text().await {
                                                    if let Ok(mut parsed) = serde_json::from_str::<serde_json::Value>(&text) {
                                                        if let Some(obj) = parsed.as_object_mut() {
                                                            obj.insert("_remote_modified_time".to_string(), serde_json::json!(modified_time));
                                                        }
                                                        let _ = std::fs::write(&f_cache_path, serde_json::to_string(&parsed).unwrap_or_default());
                                                        friend_cat_to_process = Some(parsed);
                                                    }
                                                }
                                            }
                                        }
                                        
                                        if let Some(friend_cat) = friend_cat_to_process {
                                            if let Some(friend_games) = friend_cat.get("games").and_then(|g| g.as_array()) {
                                                let mut cloned_games = vec![];
                                                for fg in friend_games {
                                                    let mut game_clone = fg.clone();
                                                    if let Some(obj) = game_clone.as_object_mut() {
                                                        obj.insert("friend_library_id".to_string(), serde_json::json!(friend_id_clone));
                                                    }
                                                    cloned_games.push(game_clone);
                                                }
                                                return Some(cloned_games);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    None
                }));
            }
            
            for task in tasks {
                if let Ok(Some(mut friend_games)) = task.await {
                    if let Some(games_array) = catalog.get_mut("games").and_then(|g| g.as_array_mut()) {
                        games_array.append(&mut friend_games);
                    }
                }
            }
        }
    } else {
        // Fallback to offline flag
        if let Some(obj) = catalog.as_object_mut() {
            obj.insert("is_offline".to_string(), serde_json::Value::Bool(true));
        }
    }

    serde_json::to_string(&catalog).map_err(|e| e.to_string())
}

async fn fetch_sgdb_img(client: &reqwest::Client, api_key: &str, endpoint: &str, game_id: i64) -> String {
    let url = format!("https://www.steamgriddb.com/api/v2/{}/game/{}", endpoint, game_id);
    if let Ok(res) = client.get(&url).header("Authorization", format!("Bearer {}", api_key)).send().await {
        if let Ok(json) = res.json::<serde_json::Value>().await {
            if let Some(data) = json["data"].as_array() {
                if let Some(first) = data.first() {
                    if let Some(img_url) = first["url"].as_str() {
                        return img_url.to_string();
                    }
                }
            }
        }
    }
    String::new()
}

#[tauri::command]
async fn search_steamgriddb(title: String, api_key: String) -> Result<String, String> {
    let client = reqwest::Client::new();
    
    let search_url = format!(
        "https://www.steamgriddb.com/api/v2/search/autocomplete/{}",
        urlencoding::encode(&title)
    );
    
    let search_res: serde_json::Value = client.get(&search_url)
        .header("Authorization", format!("Bearer {}", api_key))
        .send().await.map_err(|e| e.to_string())?
        .json().await.map_err(|e| e.to_string())?;

    if !search_res["success"].as_bool().unwrap_or(false) || search_res["data"].as_array().map(|a| a.is_empty()).unwrap_or(true) {
        return Ok(serde_json::json!({ "success": false }).to_string());
    }

    let game_id = search_res["data"][0]["id"].as_i64().unwrap_or(0);
    let game_name = search_res["data"][0]["name"].as_str().unwrap_or("").to_string();
    
    // Generar slug
    let mut slug = String::new();
    let mut last_was_dash = false;
    for c in game_name.to_lowercase().chars() {
        if c.is_ascii_alphanumeric() {
            slug.push(c);
            last_was_dash = false;
        } else if !last_was_dash {
            slug.push('-');
            last_was_dash = true;
        }
    }
    let slug = slug.trim_matches('-').to_string();

    let cover = fetch_sgdb_img(&client, &api_key, "grids", game_id).await;
    let banner = fetch_sgdb_img(&client, &api_key, "heroes", game_id).await;
    let logo = fetch_sgdb_img(&client, &api_key, "logos", game_id).await;

    Ok(serde_json::json!({
        "success": true,
        "slug": slug,
        "cover": cover,
        "banner": banner,
        "logo": logo
    }).to_string())
}

#[tauri::command]
async fn search_steam_game(title: String, lang: Option<String>) -> Result<String, String> {
    let client = reqwest::Client::new();
    let language = lang.unwrap_or_else(|| "english".to_string());
    let steam_lang = match language.as_str() {
        "es" => "spanish",
        "pt" => "brazilian",
        "fr" => "french",
        _ => "english",
    };
    let url = format!(
        "https://store.steampowered.com/api/storesearch/?term={}&l={}&cc=US",
        urlencoding::encode(&title), steam_lang
    );

    let res = client.get(&url).send().await.map_err(|e| e.to_string())?;
    let text = res.text().await.map_err(|e| e.to_string())?;

    Ok(text)
}

#[tauri::command]
async fn fetch_steam_app_details(appid: String, lang: Option<String>) -> Result<String, String> {
    let client = reqwest::Client::new();
    let language = lang.unwrap_or_else(|| "english".to_string());
    let steam_lang = match language.as_str() {
        "es" => "spanish",
        "pt" => "brazilian",
        "fr" => "french",
        _ => "english",
    };
    let url = format!("https://store.steampowered.com/api/appdetails?appids={}&l={}", appid, steam_lang);
    let res = client.get(&url).send().await.map_err(|e| e.to_string())?;
    let text = res.text().await.map_err(|e| e.to_string())?;
    Ok(text)
}

#[tauri::command]
async fn upload_new_game(
    app: AppHandle,
    title: String,
    developer: String,
    slug: String,
    runner: String,
    exe_path: String,
    game_folder: String,
    prefix_folder: String,
    banner: String,
    cover: String,
    logo: String,
    install_dir: String,
    pack_runner: bool,
    wine_bin_path: String,
    heroic_config: String,
    temp_dir: Option<String>,
    _cloud_runner: Option<String>,
    _cloud_config: Option<String>,
    bw_limit: Option<u32>,
    steam_appid: Option<String>,
    category: String,
    platform: Option<String>,
    is_file: Option<bool>,
) -> Result<(), String> {
    let _guard = TransferGuard::new(slug.clone())?;
    
    let base_tmp = temp_dir.unwrap_or(install_dir.clone());
    let tmp_dir = format!("{}/{}", get_tmp_dir(&base_tmp), slug);
    std::fs::create_dir_all(&tmp_dir).map_err(|e| e.to_string())?;

    let emit = |text: &str, p: f64| {
        let _ = app.emit(
            "transfer_progress",
            TransferStats {
                game_id: slug.clone(),
                text: text.to_string(),
                progress: p,
                                speed_mbps: 0.0,
                eta_seconds: 0.0,
                transferred_bytes: 0.0,
                total_bytes: 0.0,
                is_upload: true,
            },
        );
    };

    let tmp_dir = format!("{}/{}", get_tmp_dir(&base_tmp), slug);
    std::fs::create_dir_all(&tmp_dir).map_err(|e| e.to_string())?;

    let chunks_dir = format!("{}/chunks", tmp_dir);
    let chunks_tmp = format!("{}/chunks.tmp", tmp_dir);
    let prefix_path = format!("{}/prefix.tar.gz", tmp_dir);

    // Auto-fix para versiones anteriores donde se creaban chunks corruptos/vacíos (1KB)
    if std::path::Path::new(&chunks_dir).exists() {
        let size = get_dir_size(std::path::Path::new(&chunks_dir));
        if size < 4096 {
            let _ = std::fs::remove_dir_all(&chunks_dir);
        }
    }

    
    let is_single_file = is_file.unwrap_or(false);
    let is_emulator = category == "emulator";
    
    let mut final_game_file = format!("{}/game.sqfs", chunks_dir);
    let mut final_game_remote_name = "game.sqfs".to_string();
    let final_size_bytes: u64;

    if is_single_file {
        emit("Preparando subida directa de ROM...", 10.0);
        let path = std::path::Path::new(&game_folder);
        if !path.exists() || !path.is_file() {
            return Err("La ruta seleccionada no es un archivo válido.".to_string());
        }
        final_size_bytes = std::fs::metadata(path).map(|m| m.len()).unwrap_or(0);
        final_game_file = game_folder.clone();
        final_game_remote_name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
    } else {
        // 1. mksquashfs + split (en tiempo real por pipe para ahorrar doble de espacio y tiempo)
        if !std::path::Path::new(&chunks_dir).exists() {
            if std::path::Path::new(&chunks_tmp).exists() {
                let _ = std::fs::remove_dir_all(&chunks_tmp);
            }
            std::fs::create_dir_all(&chunks_tmp).map_err(|e| e.to_string())?;

            emit(
                "Empaquetando y fragmentando en tiempo real...",
                0.0,
            );
            use std::time::Instant;

            let total_uncompressed_bytes = get_dir_size(std::path::Path::new(&game_folder));
            if total_uncompressed_bytes < 1024 * 1024 { // Si pesa menos de 1 MB
                return Err(format!("La carpeta seleccionada para el juego ('{}') está vacía, no existe, o pesa menos de 1 MB. Por favor, selecciona la ruta correcta donde están los archivos del juego.", game_folder));
            }

            let estimated_total = total_uncompressed_bytes as u64;

            let safe_game_folder = game_folder.replace("'", "'\\''");
            let safe_chunks_tmp = chunks_tmp.replace("'", "'\\''");
            let safe_sqfs_dest = format!("{}/game.sqfs", safe_chunks_tmp);
            
            let cmd = format!(
                "mksquashfs '{}' '{}' -comp zstd -Xcompression-level 3 -b 1M -noappend",
                safe_game_folder, safe_sqfs_dest
            );
            let mut child = Command::new("bash")
                .args(["-c", &cmd])
                .spawn()
                .map_err(|e| format!("Fallo al iniciar compresión: {}", e))?;

            let child_pid = child.id();
            if let Ok(mut map) = get_pids().lock() {
                map.insert(slug.clone(), child_pid);
            }

            let start_time = Instant::now();
            let mut last_update = Instant::now();

            loop {
                if let Ok(Some(status)) = child.try_wait() {
                    if let Ok(mut map) = get_pids().lock() {
                        map.remove(&slug);
                    }
                    if !status.success() {
                        let _ = std::fs::remove_dir_all(&chunks_tmp);
                        return Err("Falló la compresión y fragmentación (pipeline).".to_string());
                    }
                    std::fs::rename(&chunks_tmp, &chunks_dir).map_err(|e| e.to_string())?;
                    break;
                }

                if last_update.elapsed().as_millis() > 1000 {
                    let current_bytes = get_dir_size(std::path::Path::new(&chunks_tmp));
                    let progress = if estimated_total > 0 {
                        (current_bytes as f64 / estimated_total as f64) * 100.0
                    } else {
                        0.0
                    };
                    let progress = progress.min(99.0);

                    let elapsed_secs = start_time.elapsed().as_secs_f64();
                    let speed_mbps = if elapsed_secs > 0.0 {
                        (current_bytes as f64 / elapsed_secs) / (1024.0 * 1024.0)
                    } else {
                        0.0
                    };

                    let _ = app.emit(
                        "transfer_progress",
                        TransferStats {
                            game_id: slug.clone(),
                            text: "Comprimiendo y fragmentando...".to_string(),
                            progress,
                            speed_mbps,
                            eta_seconds: 0.0,
                            transferred_bytes: current_bytes as f64,
                            total_bytes: estimated_total as f64,
                            is_upload: true,
                        },
                    );
                    last_update = Instant::now();
                }
                std::thread::sleep(std::time::Duration::from_millis(500));
            }
        } else {
            emit("Partes comprimidas encontradas, reanudando...", 10.0);
        }
        final_size_bytes = get_dir_size(std::path::Path::new(&chunks_dir));
    }

    // Calcular tamaño real final (sumando los chunks generados)
    let size_gb = (final_size_bytes as f64) / (1024.0 * 1024.0 * 1024.0);
    let rounded_size = (size_gb * 100.0).round() / 100.0;

    let runner_path = format!("{}/runner.tar.gz", tmp_dir);
    if !is_emulator {
// 2. tar prefix
        if !std::path::Path::new(&prefix_path).exists() {
            // Validation: Verify it is an actual wine prefix
            let drive_c_path = format!("{}/drive_c", prefix_folder);
            if !std::path::Path::new(&drive_c_path).exists() {
                return Err("La carpeta seleccionada como Prefix de Wine no es válida (no contiene 'drive_c'). Asegúrate de seleccionar el prefix correcto y no la carpeta del juego.".to_string());
            }
    
            emit("Comprimiendo carpeta del Prefix de Wine...", 40.0);
            let tar_output = Command::new("tar")
                .current_dir(&prefix_folder)
                .args(["-czf", &prefix_path, "--ignore-failed-read", "."])
                .output()
                .map_err(|e| e.to_string())?;
            if !tar_output.status.success() {
                return Err(format!(
                    "tar falló: {}",
                    String::from_utf8_lossy(&tar_output.stderr)
                ));
            }
        }
    
        let runner_path = format!("{}/runner.tar.gz", tmp_dir);
    // 2.5. tar runner (si corresponde)
        let mut resolved_wine_bin = wine_bin_path.clone();
        if pack_runner && resolved_wine_bin.is_empty() && !runner.is_empty() && runner != "wine" {
            let home = std::env::var("HOME").unwrap_or_default();
            let lutris_path = format!("{}/.local/share/lutris/runners/wine/{}", home, runner);
            let steam_path = format!("{}/.local/share/Steam/compatibilitytools.d/{}", home, runner);
            if std::path::Path::new(&lutris_path).exists() {
                resolved_wine_bin = lutris_path;
            } else if std::path::Path::new(&steam_path).exists() {
                resolved_wine_bin = steam_path;
            }
        }
    
        if pack_runner && !resolved_wine_bin.is_empty() && std::path::Path::new(&resolved_wine_bin).exists()
            && !std::path::Path::new(&runner_path).exists() {
                emit("Empaquetando Runner de Wine personalizado...", 45.0);
                let wine_bin = std::path::Path::new(&resolved_wine_bin);
                let parent = match wine_bin.parent() {
                    Some(p) => p,
                    None => return Err("Ruta de Wine inválida: no tiene directorio padre".to_string()),
                };
                let folder_name = match wine_bin.file_name() {
                    Some(n) => n,
                    None => return Err("Ruta de Wine inválida: no tiene nombre de carpeta".to_string()),
                };
    
                let tar_output = Command::new("tar")
                    .current_dir(parent)
                    .args(["-czf", &runner_path, &folder_name.to_string_lossy()])
                    .output()
                    .map_err(|e| e.to_string())?;
                if !tar_output.status.success() {
                    return Err(format!(
                        "tar runner falló: {}",
                        String::from_utf8_lossy(&tar_output.stderr)
                    ));
                }
            }
    
        // 2.8. Generar lutris.yml a partir de heroic_config (Traducción Heroic -> Lutris)
        let configpath = get_lutris_configpath(&slug);
        let lutris_yml = format!(
            "{}/.config/lutris/games/{}.yml",
            std::env::var("HOME").unwrap_or_default(),
            configpath
        );
        if !heroic_config.is_empty() && heroic_config != "{}" {
            if let Ok(h_json) = serde_json::from_str::<serde_json::Value>(&heroic_config) {
                let mut yaml = format!(
                    "game:\n  exe: {}/drive_c/game/{}\n  prefix: {}/prefixes/{}\n",
                    install_dir, exe_path, install_dir, slug
                );
    
                yaml.push_str(&format!(
                    "runner: {}\n",
                    runner.split('-').next().unwrap_or("wine")
                )); // default to wine or runner
                yaml.push_str("wine:\n");
    
                // Translate options
                if let Some(wv) = h_json.get("wineVersion") {
                    if let Some(name) = wv.get("name").and_then(|n| n.as_str()) {
                        yaml.push_str(&format!("  version: {}\n", name));
                    }
                }
                if h_json
                    .get("autoInstallDxvk")
                    .and_then(|b| b.as_bool())
                    .unwrap_or(false)
                {
                    yaml.push_str("  dxvk: true\n");
                }
                if h_json
                    .get("autoInstallVkd3d")
                    .and_then(|b| b.as_bool())
                    .unwrap_or(false)
                {
                    yaml.push_str("  vkd3d: true\n");
                }
                if h_json
                    .get("enableEsync")
                    .and_then(|b| b.as_bool())
                    .unwrap_or(false)
                {
                    yaml.push_str("  esync: true\n");
                }
                if h_json
                    .get("enableFsync")
                    .and_then(|b| b.as_bool())
                    .unwrap_or(false)
                {
                    yaml.push_str("  fsync: true\n");
                }
                if let Some(gs) = h_json.get("gamescope") {
                    if gs
                        .get("enableUpscaling")
                        .and_then(|b| b.as_bool())
                        .unwrap_or(false)
                    {
                        yaml.push_str("system:\n  gamescope: true\n");
                    }
                }
                // Env vars
                if let Some(envs) = h_json.get("enviromentOptions").and_then(|e| e.as_array()) {
                    if !envs.is_empty() {
                        if !yaml.contains("system:\n") {
                            yaml.push_str("system:\n");
                        }
                        yaml.push_str("  env:\n");
                        for env in envs {
                            if let Some(n) = env.get("name").and_then(|v| v.as_str()) {
                                if let Some(v) = env.get("value").and_then(|v| v.as_str()) {
                                    yaml.push_str(&format!("    {}: {}\n", n, v));
                                }
                            }
                        }
                    }
                }
    
                let _ = std::fs::create_dir_all(std::path::Path::new(&lutris_yml).parent().unwrap());
                let _ = std::fs::write(&lutris_yml, yaml);
            }
        }
    
        
    }
// 3. Subir archivos a Drive
    emit("Iniciando subida a Google Drive...", 50.0);
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let cloud_base = if crate::get_current_provider() == "Nextcloud" {
        format!("{}:G-Vault/Games/{}", get_remote_name(), slug)
    } else {
        format!("{}:Games/{}", get_remote_name(), slug)
    };
    let rclone_path = crate::social::get_rclone_bin();

    let run_rclone_upload = |local_file: &str,
                             remote_file: &str,
                             action: &str,
                             step_text: &str,
                             base_prog: f64,
                             max_prog: f64|
     -> Result<(), String> {
        let mut args = vec![
            action.to_string(),
            local_file.to_string(),
            remote_file.to_string(),
            "--drive-root-folder-id".to_string(),
            folder_id.clone(),
            "--drive-chunk-size".to_string(),
            "128M".to_string(),
            "--stats=1s".to_string(),
            "--contimeout=60s".to_string(),
            "--timeout=5m".to_string(),
            "--retries=100".to_string(),
            "--retries-sleep=15s".to_string(),
            "--low-level-retries=100".to_string(),
            "-v".to_string(),
        ];
        if rclone_supports_json_log() {
            args.push("--use-json-log".to_string());
        }

        if let Some(limit) = bw_limit {
            if limit > 0 {
                args.push("--bwlimit".to_string());
                args.push(format!("{}M", limit));
            }
        }

        let mut child = Command::new(&rclone_path)
            .args(&args)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| e.to_string())?;

        let child_pid = child.id();
        if let Ok(mut map) = get_pids().lock() {
            map.insert(slug.clone(), child_pid);
        }

        let mut th_handle = None;
        if let Some(stderr) = child.stderr.take() {
            th_handle = Some(spawn_rclone_progress_thread(
                app.clone(),
                stderr,
                slug.clone(),
                step_text.to_string(),
                true,
                base_prog,
                max_prog,
            ));
        }

        let status = child.wait().map_err(|e| e.to_string())?;
        if let Some(h) = th_handle { let _ = h.join(); }
        if let Ok(mut map) = get_pids().lock() {
            map.remove(&slug.clone());
        }

        if status.success() {
            Ok(())
        } else {
            Err(format!("rclone upload failed for {}", local_file))
        }
    };


    run_rclone_upload(
        &final_game_file,
        &format!("{}/{}", cloud_base, final_game_remote_name),
        "copyto",
        "Subiendo juego (Paso 1/3)...",
        50.0,
        85.0
    )?;
    
    if !is_emulator {
        run_rclone_upload(
            &prefix_path,
            &format!("{}/prefix.tar.gz", cloud_base),
            "copyto",
            "Subiendo Prefix (Paso 2/3)...",
            85.0,
            90.0
        )?;

        if std::path::Path::new(&runner_path).exists() {
            let _ = run_rclone_upload(
                &runner_path,
                &format!("{}/runner.tar.gz", cloud_base),
                "copyto",
                "Subiendo Runner de Wine (Paso 3/3)...",
                90.0,
                93.0
            );
        }

        let configpath = get_lutris_configpath(&slug);
        let lutris_yml = format!(
            "{}/.config/lutris/games/{}.yml",
            std::env::var("HOME").unwrap_or_default(),
            configpath
        );
        if std::path::Path::new(&lutris_yml).exists() {
            let _ = run_rclone_upload(
                &lutris_yml,
                &format!("{}/lutris.yml", cloud_base),
                "copyto",
                "Subiendo configuración...",
                93.0,
                95.0
            );
        }

        // Registrar juego en la base de datos de Lutris local para que se pueda iniciar al instante
        let db_path = format!("{}/.local/share/lutris/pga.db", std::env::var("HOME").unwrap_or_default());
        if let Ok(conn) = rusqlite::Connection::open(&db_path) {
            let existing_id: Result<i64, _> = conn.query_row("SELECT id FROM games WHERE slug = ?1", rusqlite::params![slug], |row| row.get(0));
            if existing_id.is_err() {
                let _ = conn.execute(
                    "INSERT INTO games (name, slug, runner, platform, configpath, installed, directory) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                    rusqlite::params![title, slug, "wine", "Windows", configpath, 1, prefix_path],
                );
            }
        }
    }

    // 4. Modificar catalogo.json
    emit("Actualizando catálogo en la nube...", 95.0);
    let mut catalog_json = download_own_catalog().await.unwrap_or_else(|_| {
        serde_json::json!({
            "last_updated": "2026-07-13",
            "version": "1.1",
            "games": []
        })
    });

    let new_game = serde_json::json!({
        "id": slug,
        "title": title,
        "developer": developer,
        "lutris_slug": slug,
        "assets": {
            "banner": banner,
            "cover": cover,
            "logo": logo
        },
        "cloud_paths": if is_emulator {
            serde_json::json!({
                "sqfs_file": format!("{}:G-Vault/Games/{}/{}", get_remote_name(), slug, final_game_remote_name)
            })
        } else {
            serde_json::json!({
                "sqfs_file": format!("{}:G-Vault/Games/{}/game.sqfs", get_remote_name(), slug),
                "prefix_file": format!("{}:G-Vault/Games/{}/prefix.tar.gz", get_remote_name(), slug),
                "lutris_config": format!("{}:G-Vault/Games/{}/lutris.yml", get_remote_name(), slug),
                "runner_file": if std::path::Path::new(&runner_path).exists() { format!("{}:G-Vault/Games/{}/runner.tar.gz", get_remote_name(), slug) } else { "".to_string() }
            })
        },
        "category": category,
        "platform": platform,
        "metadata": {
            "compressed_size_gb": rounded_size,
            "runner": runner,
            "executable_path": exe_path,
            "genres": [],
            "date_added": chrono::Utc::now().to_rfc3339(),
            "last_played": "",
            "playtime_seconds": 0,
            "steam_appid": steam_appid.unwrap_or_default(),
            "unlocked_achievements": []
        }
    });

    if let Some(games) = catalog_json.get_mut("games").and_then(|g| g.as_array_mut()) {
        games.retain(|g| g.get("id").and_then(|id| id.as_str()) != Some(&slug));
        games.push(new_game);
    }

    upload_own_catalog(&catalog_json).await?;

    let _ = std::fs::remove_dir_all(&tmp_dir);

    emit("¡Subida completada con éxito!", 100.0);
    Ok(())
}
#[tauri::command]
async fn edit_game_metadata(
    install_dir: String,
    game_id: String,
    title: String,
    developer: String,
    banner: String,
    cover: String,
    logo: String,
    genres: Vec<String>,
    steam_appid: String,
    unlocked_achievements: Vec<String>,
    use_goldberg: bool,
    executable_path: String,
) -> Result<String, String> {
    let tmp_dir = format!("{}/{}_edit", get_tmp_dir(&install_dir), game_id);
    std::fs::create_dir_all(&tmp_dir).map_err(|e| e.to_string())?;

    let mut catalog_json = download_own_catalog().await.unwrap_or_else(|_| {
        serde_json::json!({
            "last_updated": "2026-07-13",
            "version": "1.1",
            "games": []
        })
    });

    if let Some(games) = catalog_json.get_mut("games").and_then(|g| g.as_array_mut()) {
        if let Some(game) = games
            .iter_mut()
            .find(|g| g["id"].as_str() == Some(&game_id))
        {
            if let Some(obj) = game.as_object_mut() {
                obj.insert("title".to_string(), serde_json::json!(title));
                obj.insert("developer".to_string(), serde_json::json!(developer));
                obj.insert(
                    "assets".to_string(),
                    serde_json::json!({
                        "banner": banner,
                        "cover": cover,
                        "logo": logo
                    }),
                );

                // Add genres and appid to metadata
                if let Some(meta) = obj.get_mut("metadata").and_then(|m| m.as_object_mut()) {
                    meta.insert("genres".to_string(), serde_json::json!(genres));
                    meta.insert("steam_appid".to_string(), serde_json::json!(steam_appid));
                    meta.insert("use_goldberg".to_string(), serde_json::json!(use_goldberg));
                    meta.insert("executable_path".to_string(), serde_json::json!(executable_path));
                    meta.insert(
                        "unlocked_achievements".to_string(),
                        serde_json::json!(unlocked_achievements),
                    );
                }

                if use_goldberg {
                    // Inject into runner path
                    if let Some(cloud) = obj.get_mut("cloud_paths").and_then(|m| m.as_object_mut())
                    {
                        cloud.insert(
                            "goldberg_file".to_string(),
                            serde_json::json!(format!(
                                "{}:G-Vault/Games/{}/goldberg.tar.gz", get_remote_name(),
                                game_id
                            )),
                        );
                    }
                } else {
                    if let Some(cloud) = obj.get_mut("cloud_paths").and_then(|m| m.as_object_mut())
                    {
                        cloud.remove("goldberg_file");
                    }
                }
            }
        } else {
            return Err("Juego no encontrado en el catálogo.".to_string());
        }
    } else {
        return Err("Formato de catálogo inválido.".to_string());
    }

    let warning = match upload_own_catalog(&catalog_json).await {
        Ok(_) => String::new(),
        Err(e) => format!("Guardado local exitoso, pero falló la sincronización con la nube: {}", e),
    };

    let _ = std::fs::remove_dir_all(&tmp_dir);

    Ok(warning)
}

#[tauri::command]
async fn update_game_stats(
    install_dir: String,
    game_id: String,
    session_playtime_seconds: u64,
    unlocked_achievements: Vec<String>,
) -> Result<(), String> {
    let tmp_dir = format!("{}/{}_stats", get_tmp_dir(&install_dir), game_id);
    std::fs::create_dir_all(&tmp_dir).map_err(|e| e.to_string())?;

    let mut catalog_json = download_own_catalog().await.unwrap_or_else(|_| {
        serde_json::json!({
            "last_updated": "2026-07-13",
            "version": "1.1",
            "games": []
        })
    });

    if let Some(games) = catalog_json.get_mut("games").and_then(|g| g.as_array_mut()) {
        for game in games.iter_mut() {
            if game.get("id").and_then(|id| id.as_str()) == Some(&game_id) {
                if let Some(metadata) = game.get_mut("metadata").and_then(|m| m.as_object_mut())
                {
                    let current_playtime = metadata
                        .get("playtime_seconds")
                        .and_then(|p| p.as_u64())
                        .unwrap_or(0);
                    metadata.insert(
                        "playtime_seconds".to_string(),
                        serde_json::json!(current_playtime + session_playtime_seconds),
                    );
                    metadata.insert(
                        "last_played".to_string(),
                        serde_json::json!(chrono::Utc::now().to_rfc3339()),
                    );
                    metadata.insert(
                        "unlocked_achievements".to_string(),
                        serde_json::json!(unlocked_achievements),
                    );
                }
                break;
            }
        }
    }
    
    let _ = upload_own_catalog(&catalog_json).await;

    let _ = std::fs::remove_dir_all(&tmp_dir);
    Ok(())
}

#[tauri::command]
async fn fetch_steam_achievements(appid: String, lang: Option<String>) -> Result<String, String> {
    let language = lang.unwrap_or_else(|| "english".to_string());
    let steam_lang = match language.as_str() {
        "es" => "spanish",
        "pt" => "brazilian",
        "fr" => "french",
        _ => "english",
    };
    let url = format!("https://steamcommunity.com/stats/{}/achievements/?l={}", appid, steam_lang);
    let output = Command::new("curl")
        .args(["-s", "-A", "Mozilla/5.0", &url])
        .output()
        .map_err(|e| e.to_string())?;

    let html = String::from_utf8_lossy(&output.stdout).to_string();

    // Quick regex or string parsing to extract achievements
    // Steam HTML structure:
    // <div class="achieveRow">
    //   <img src="ICON_URL">
    //   <h3>ACHIEVEMENT_NAME</h3>
    //   <h5>DESCRIPTION</h5>
    let mut achievements = Vec::new();

    let document = scraper::Html::parse_document(&html);
    let row_selector = match scraper::Selector::parse(".achieveRow") {
        Ok(s) => s,
        Err(_) => return Ok("[]".to_string()),
    };
    let img_selector = scraper::Selector::parse(".achieveImgHolder img").unwrap_or_else(|_| scraper::Selector::parse("img").unwrap());
    let name_selector = scraper::Selector::parse(".achieveTxt h3").unwrap_or_else(|_| scraper::Selector::parse("h3").unwrap());
    let desc_selector = scraper::Selector::parse(".achieveTxt h5").unwrap_or_else(|_| scraper::Selector::parse("h5").unwrap());

    for row in document.select(&row_selector) {
        let icon_url = row
            .select(&img_selector)
            .next()
            .and_then(|img| img.value().attr("src"))
            .unwrap_or("")
            .to_string();
        let name = row
            .select(&name_selector)
            .next()
            .map(|h3| h3.text().collect::<String>())
            .unwrap_or_default()
            .trim()
            .to_string();
        let desc = row
            .select(&desc_selector)
            .next()
            .map(|h5| h5.text().collect::<String>())
            .unwrap_or_default()
            .trim()
            .to_string();

        if !name.is_empty() {
            achievements.push(serde_json::json!({
                "name": name,
                "description": desc,
                "icon": icon_url
            }));
        }
    }

    Ok(serde_json::to_string(&achievements).unwrap())
}

#[tauri::command]
async fn fetch_heroic_sideloaded_games() -> Result<String, String> {
    let home = std::env::var("HOME").unwrap_or_default();
    // La biblioteca de Heroic se encuentra en ~/.config/heroic, no en get_app_dir()
    let library_path = format!("{}/.config/heroic/sideload_apps/library.json", home);

    if !std::path::Path::new(&library_path).exists() {
        return Ok("[]".to_string());
    }

    let library_str = std::fs::read_to_string(&library_path).map_err(|e| e.to_string())?;
    let library_json: serde_json::Value =
        serde_json::from_str(&library_str).unwrap_or(serde_json::json!({}));

    let mut games = Vec::new();

    if let Some(games_array) = library_json.get("games").and_then(|g| g.as_array()) {
        for g in games_array {
            let app_name = g.get("app_name").and_then(|v| v.as_str()).unwrap_or("");
            let title = g.get("title").and_then(|v| v.as_str()).unwrap_or("");
            let folder_name = g.get("folder_name").and_then(|v| v.as_str()).unwrap_or("");
            let cover = g.get("art_cover").and_then(|v| v.as_str()).unwrap_or("");
            let mut exe_path = g
                .get("install")
                .and_then(|i| i.get("executable"))
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();

            if exe_path.starts_with(folder_name) {
                exe_path = exe_path
                    .replace(folder_name, "")
                    .trim_start_matches('/')
                    .to_string();
            }

            let config_path = format!("{}/.config/heroic/GamesConfig/{}.json", home, app_name);
            let mut prefix_folder = String::new();
            let mut wine_version = String::new();
            let mut wine_bin_path = String::new();
            let mut heroic_config = serde_json::json!({});

            if let Ok(config_str) = std::fs::read_to_string(&config_path) {
                if let Ok(config_json) = serde_json::from_str::<serde_json::Value>(&config_str) {
                    if let Some(app_config) = config_json.get(app_name) {
                        heroic_config = app_config.clone();
                        prefix_folder = app_config
                            .get("winePrefix")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string();
                        if let Some(wv) = app_config.get("wineVersion") {
                            wine_version = wv
                                .get("name")
                                .and_then(|v| v.as_str())
                                .unwrap_or("")
                                .to_string();
                            let bin = wv.get("bin").and_then(|v| v.as_str()).unwrap_or("");
                            // Usually bin is ~/.config/heroic/tools/wine/NAME/bin/wine, so we get the grandparent
                            if let Some(parent) =
                                std::path::Path::new(bin).parent().and_then(|p| p.parent())
                            {
                                wine_bin_path = parent.to_string_lossy().to_string();
                            }
                        }
                    }
                }
            }

            games.push(serde_json::json!({
                "title": title,
                "gameFolder": folder_name,
                "prefixFolder": prefix_folder,
                "exePath": exe_path,
                "cover": cover,
                "runner": "wine",
                "wineVersion": wine_version,
                "wineBinPath": wine_bin_path,
                "heroicConfig": heroic_config
            }));
        }
    }

    Ok(serde_json::to_string(&games).unwrap())
}

#[tauri::command]
async fn clear_catalog_cache() -> Result<(), String> {
    // El caché se guarda en get_app_dir(), no en HOME directamente
    let provider = crate::get_current_provider();
    let cache_path = format!("{}/catalog_cache_{}.json", get_app_dir(), provider);
    let _ = std::fs::remove_file(&cache_path);
    Ok(())
}

#[tauri::command]
async fn delete_google_credentials(library_dirs: Vec<String>) -> Result<(), String> {
    if let Ok(entry_id) = keyring::Entry::new("ludus", "client_id") {
        let _ = entry_id.delete_credential();
    }
    if let Ok(entry_secret) = keyring::Entry::new("ludus", "client_secret") {
        let _ = entry_secret.delete_credential();
    }

    // 2. Borrar la configuración de gvault en rclone (sin afectar otros remotos)
    let rclone_bin = crate::social::get_rclone_bin();
    let _output = Command::new(&rclone_bin)
        .args(["config", "delete", &get_remote_name()])
        .output();

    // 3. Borrar la caché local de catálogo para que no aparezcan juegos de la cuenta vieja
    let cache_path = format!("{}/catalog_cache.json", get_app_dir());
    let _ = std::fs::remove_file(&cache_path);

    // 4. Borrar partidas guardadas locales y metadatos extra
    for dir in library_dirs {
        let archives_dir = format!("{}/archives", dir);
        if let Ok(entries) = std::fs::read_dir(&archives_dir) {
            for entry in entries.flatten() {
                if entry.file_name().to_string_lossy().ends_with("_save.tar.gz") {
                    let _ = std::fs::remove_file(entry.path());
                }
            }
        }
    }

    Ok(())
}

#[tauri::command]
async fn download_easytier() -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let bin_dir = format!("{}/.local/bin", get_app_dir());
    let easytier_path = format!("{}/easytier-core", bin_dir);

    if Path::new(&easytier_path).exists() {
        let _ = Command::new("chmod").arg("+x").arg(&easytier_path).output();
        return Ok(());
    }

    let safe_bin_dir = bin_dir.replace("'", "'\\''");
    let cmd = format!(
        "mkdir -p '{bin}' && cd '{bin}' && wget -qO easytier.zip https://github.com/EasyTier/EasyTier/releases/download/v2.6.4/easytier-linux-x86_64-v2.6.4.zip && unzip -jo easytier.zip '*easytier-core' && rm easytier.zip && chmod +x easytier-core",
        bin = safe_bin_dir
    );

    let output = Command::new("sh")
        .args(["-c", &cmd])
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).to_string());
    }

    // Set capabilities and open firewall ports for seamless experience
    let setup_cmd = format!(
        "setcap 'cap_net_admin,cap_net_raw+ep' {}/easytier-core; \
         if command -v ufw >/dev/null 2>&1; then \
             ufw allow 47984,47989,47990,48010,48020/tcp; \
             ufw allow 47998,47999,48000,48002,48010,48020/udp; \
         fi; \
         if command -v firewall-cmd >/dev/null 2>&1; then \
             firewall-cmd --add-port=47984-48020,48020/tcp --permanent; \
             firewall-cmd --add-port=47998-48010,48020/udp --permanent; \
             firewall-cmd --reload; \
         fi",
        bin_dir
    );
    let _ = Command::new("pkexec")
        .args(["sh", "-c", &setup_cmd])
        .output();

    Ok(())
}

#[tauri::command]
fn start_easytier(network_name: String, network_secret: String, ip: String, custom_peer: Option<String>) -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let easytier_path = format!("{}/.local/bin/easytier-core", get_app_dir());

    let peer = custom_peer.unwrap_or_else(|| "tcp://us01.225284.xyz:11010".to_string());

    let mut child = Command::new(&easytier_path)
        .arg("--network-name")
        .arg(&network_name)
        .arg("--network-secret")
        .arg(&network_secret)
        .arg("--ipv4")
        .arg(&ip)
        .arg("--peers")
        .arg(&peer)
        .spawn()
        .map_err(|e| e.to_string())?;

    std::thread::spawn(move || {
        let _ = child.wait();
    });

    Ok(())
}

#[tauri::command]
fn stop_easytier(network_name: Option<String>) -> Result<(), String> {
    if let Some(name) = network_name {
        let pattern = format!("easytier-core.*{}", name);
        let _ = Command::new("pkill")
            .args(["-9", "-f", &pattern])
            .output()
            .map_err(|e| e.to_string())?;
    } else {
        let _ = Command::new("pkill")
            .args(["-9", "-f", "easytier-core"])
            .output()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn check_easytier_status() -> Result<bool, String> {
    let output = Command::new("sh")
        .args(["-c", "ps -eo args | grep easytier-core | grep 10.43.0. | grep -v grep"])
        .output()
        .map_err(|e| e.to_string())?;

    Ok(output.status.success())
}

fn restore_window(window: tauri::WebviewWindow) {
    let _ = window.set_skip_taskbar(false);
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}

#[derive(serde::Serialize)]
struct SaveStatus {
    local_time: Option<i64>,
    cloud_time: Option<i64>,
}

#[tauri::command]
async fn download_save(install_dir: String, game_id: String) -> Result<(), String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let rclone_path = crate::social::get_rclone_bin();
    let remote_save = format!("{}:Games/{}/save.tar.gz", get_remote_name(), game_id);
    let local_save = format!("{}/archives/{}_save.tar.gz", install_dir, game_id);

    // Descarga el save
    let output = Command::new(&rclone_path)
        .args(["copyto", &remote_save, &local_save, "--drive-root-folder-id", &folder_id, "--timeout=30s", "--contimeout=15s"])
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        return Err(format!("Fallo descargando guardado en la nube: {}", String::from_utf8_lossy(&output.stderr)));
    }

    if std::path::Path::new(&local_save).exists() {
        let users_dir = format!("{}/.local/share/ludus/prefixes/{}/drive_c/users", std::env::var("HOME").unwrap_or_default(), game_id);
        let emu_saves_dir = format!("{}/archives/emu_saves", install_dir);
        
        // 1. Determinar el destino correcto (Windows Prefix vs Emulador)
        let mut target_dir = users_dir.clone();
        
        let prefix_root = format!("{}/.local/share/ludus/prefixes/{}", std::env::var("HOME").unwrap_or_default(), game_id);
        if !std::path::Path::new(&prefix_root).exists() {
            // Si no hay prefix de Wine, asumimos que es emulador
            target_dir = emu_saves_dir.clone();
        }
        
        // 2. Crear backup del estado local actual antes de sobreescribir
        if std::path::Path::new(&target_dir).exists() {
            let bak1 = format!("{}/archives/{}_save.tar.gz.bak1", install_dir, game_id);
            let bak2 = format!("{}/archives/{}_save.tar.gz.bak2", install_dir, game_id);
            let bak3 = format!("{}/archives/{}_save.tar.gz.bak3", install_dir, game_id);
            
            let _ = std::fs::rename(&bak2, &bak3);
            let _ = std::fs::rename(&bak1, &bak2);
            
            let _ = Command::new("tar")
                .current_dir(&target_dir)
                .args(["-czf", &bak1, "--ignore-failed-read", "."])
                .output();
        }

        // 3. Extraer el guardado descargado
        let _ = std::fs::create_dir_all(&target_dir);
        let _ = Command::new("tar")
            .current_dir(&target_dir)
            .args(["-xzf", &local_save])
            .output();
        let _ = std::fs::remove_file(&local_save);

        // 3. Restaurar saves extra que se guardan en el directorio del juego (upper)
        let upper_dir = format!("{}/.local/share/ludus/upperdirs/{}_upper", std::env::var("HOME").unwrap_or_default(), game_id);
        let extra_saves_dir = format!("{}/gvault_extra_saves", users_dir);
        if std::path::Path::new(&extra_saves_dir).exists() {
            let _ = std::fs::create_dir_all(&upper_dir);
            // Copiar recursivamente el contenido de extra_saves hacia upper_dir
            let _ = Command::new("sh")
                .arg("-c")
                .arg(format!("cp -r {}/* {}/ 2>/dev/null", extra_saves_dir, upper_dir))
                .output();
            
            // Limpiar la carpeta extra para no dejar basura local
            let _ = std::fs::remove_dir_all(&extra_saves_dir);
        }
    }
    
    Ok(())
}

#[tauri::command]
async fn repack_and_upload_base_game(
    app: AppHandle,
    source_dir: String,
    game_id: String,
    install_dir: String,
) -> Result<(), String> {
    let _guard = TransferGuard::new(game_id.clone())?;
    let slug = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };

    let emit = |text: &str, p: f64| {
        let _ = app.emit(
            "transfer_progress",
            TransferStats {
                game_id: slug.clone(),
                text: text.to_string(),
                progress: p,
                speed_mbps: 0.0,
                eta_seconds: 0.0,
                transferred_bytes: 0.0,
                total_bytes: 0.0,
                is_upload: true,
            },
        );
    };

    let total_uncompressed_bytes = get_dir_size(std::path::Path::new(&source_dir));
    if total_uncompressed_bytes < 1024 * 1024 {
        return Err("La carpeta seleccionada está vacía o pesa menos de 1 MB.".to_string());
    }

    let estimated_total = total_uncompressed_bytes as u64;
    
    // USAR LA MISMA CARPETA QUE EL RESTO DE SUBIDAS NORMALES (.gvault_tmp en el disco del usuario)
    let tmp_dir = get_tmp_dir(&install_dir);
    let _ = std::fs::create_dir_all(&tmp_dir);
    let tmp_sqfs = format!("{}/gvault_repack_{}.sqfs", tmp_dir, slug);
    
    let safe_source_dir = source_dir.replace("'", "'\\''");
    let safe_tmp_sqfs = tmp_sqfs.replace("'", "'\\''");

    if std::path::Path::new(&tmp_sqfs).exists() {
        let _ = std::fs::remove_file(&tmp_sqfs);
    }

    emit("Empaquetando Juego Base...", 0.0);
    use std::time::Instant;

    let cmd = format!(
        "mksquashfs '{}' '{}' -comp zstd -Xcompression-level 3 -b 1M -noappend",
        safe_source_dir, safe_tmp_sqfs
    );
    let mut child = Command::new("bash")
        .args(["-c", &cmd])
        .spawn()
        .map_err(|e| format!("Fallo al iniciar compresión: {}", e))?;

    let child_pid = child.id();
    if let Ok(mut map) = get_pids().lock() {
        map.insert(slug.clone(), child_pid);
    }

    let start_time = Instant::now();
    let mut last_update = Instant::now();

    loop {
        if let Ok(Some(status)) = child.try_wait() {
            if let Ok(mut map) = get_pids().lock() {
                map.remove(&slug);
            }
            if !status.success() {
                let _ = std::fs::remove_file(&tmp_sqfs);
                return Err("Falló la compresión.".to_string());
            }
            break;
        }

        if last_update.elapsed().as_millis() > 1000 {
            let current_bytes = if std::path::Path::new(&tmp_sqfs).exists() {
                std::fs::metadata(&tmp_sqfs).map(|m| m.len()).unwrap_or(0)
            } else {
                0
            };
            
            let progress = if estimated_total > 0 {
                (current_bytes as f64 / estimated_total as f64) * 100.0
            } else {
                0.0
            };
            let progress = progress.min(99.0);

            let elapsed_secs = start_time.elapsed().as_secs_f64();
            let speed_mbps = if elapsed_secs > 0.0 {
                (current_bytes as f64 / elapsed_secs) / (1024.0 * 1024.0)
            } else {
                0.0
            };

            let _ = app.emit(
                "transfer_progress",
                TransferStats {
                    game_id: slug.clone(),
                    text: "Comprimiendo Juego Base...".to_string(),
                    progress,
                    speed_mbps,
                    eta_seconds: 0.0,
                    transferred_bytes: current_bytes as f64,
                    total_bytes: estimated_total as f64,
                    is_upload: true,
                },
            );
            last_update = Instant::now();
        }
        std::thread::sleep(std::time::Duration::from_millis(500));
    }

    emit("Subiendo a Google Drive...", 50.0);
    
    let folder_id = crate::social::ensure_folder("G-Vault").await?;
    let remote_path = format!("{}:Games/{}/game.sqfs", get_remote_name(), slug);
    let rclone_path = crate::social::get_rclone_bin();
    let mut args = vec![
        "copyto".to_string(),
        tmp_sqfs.clone(),
        remote_path.clone(),
        "--drive-root-folder-id".to_string(),
        folder_id.clone(),
        "--stats=1s".to_string(),
        "-v".to_string()
    ];
    if rclone_supports_json_log() {
        args.push("--use-json-log".to_string());
    }
    
    let mut upload_child = Command::new(&rclone_path)
        .args(&args)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Error iniciando subida: {}", e))?;

    let child_pid = upload_child.id();
    if let Ok(mut map) = get_pids().lock() {
        map.insert(slug.clone(), child_pid);
    }

    if let Some(stderr) = upload_child.stderr.take() {
        spawn_rclone_progress_thread(
            app.clone(),
            stderr,
            slug.clone(),
            "Subiendo Juego Base...".to_string(),
            true,
            50.0,
            100.0,
        );
    }

    let status = upload_child.wait().map_err(|e| e.to_string())?;
    if let Ok(mut map) = get_pids().lock() {
        map.remove(&slug);
    }

    if status.success() {
        if let Ok(metadata) = std::fs::metadata(&tmp_sqfs) {
            let size_bytes = metadata.len();
            let size_gb = (size_bytes as f64) / (1024.0 * 1024.0 * 1024.0);
            let rounded_size = (size_gb * 100.0).round() / 100.0;
            
            emit("Actualizando tamaño en el catálogo...", 98.0);
            if let Ok(mut catalog_json) = download_own_catalog().await {
                let mut updated = false;
                if let Some(games) = catalog_json.get_mut("games").and_then(|g| g.as_array_mut()) {
                    for game in games.iter_mut() {
                        if game.get("id").and_then(|id| id.as_str()) == Some(&slug) {
                            if let Some(meta) = game.get_mut("metadata").and_then(|m| m.as_object_mut()) {
                                meta.insert("compressed_size_gb".to_string(), serde_json::json!(rounded_size));
                                updated = true;
                            }
                        }
                    }
                }
                if updated {
                    let _ = upload_own_catalog(&catalog_json).await;
                }
            }
        }
    }

    let _ = std::fs::remove_file(&tmp_sqfs);

    if !status.success() {
        return Err("Falló la subida con rclone.".to_string());
    }

    Ok(())
}

#[tauri::command]
async fn upload_save(install_dir: String, game_id: String) -> Result<(), String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    let users_dir = format!("{}/.local/share/ludus/prefixes/{}/drive_c/users", std::env::var("HOME").unwrap_or_default(), game_id);
    let emu_saves_dir = format!("{}/archives/emu_saves", install_dir);
    let save_archive = format!("{}/archives/{}_save.tar.gz", install_dir, game_id);

    let prefix_root = format!("{}/.local/share/ludus/prefixes/{}", std::env::var("HOME").unwrap_or_default(), game_id);
    let is_emu = !std::path::Path::new(&prefix_root).exists();

    if is_emu {
        if std::path::Path::new(&emu_saves_dir).exists() {
            let tar_output = Command::new("tar")
                .current_dir(&emu_saves_dir)
                .args(["-czf", &save_archive, "--ignore-failed-read", "."])
                .output();
                
            if tar_output.is_ok() && std::path::Path::new(&save_archive).exists() {
                let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
                let remote_save = format!("{}:Games/{}/save.tar.gz", get_remote_name(), game_id);
                safe_rclone_upload(&save_archive, &remote_save, &folder_id)?;
                let _ = std::fs::remove_file(&save_archive);
            }
        }
    } else if std::path::Path::new(&users_dir).exists() {
        // 1. Preparar saves que están en la raíz del juego (upper_dir)
        let upper_dir = format!("{}/.local/share/ludus/upperdirs/{}_upper", std::env::var("HOME").unwrap_or_default(), game_id);
        let extra_saves_dir = format!("{}/gvault_extra_saves", users_dir);
        
        let _ = std::fs::remove_dir_all(&extra_saves_dir);
        let _ = std::fs::create_dir_all(&extra_saves_dir);
        
        let folders_to_backup = ["SaveGame", "Saved Games", "userdata", "Profile", "Profiles", "save", "saves"];
        for f in folders_to_backup {
            let src = format!("{}/{}", upper_dir, f);
            let dest = format!("{}/{}", extra_saves_dir, f);
            if std::path::Path::new(&src).exists() {
                let _ = Command::new("cp").args(["-r", &src, &dest]).output();
            }
        }

        // 2. Empaquetar
        let tar_output = Command::new("tar")
            .current_dir(&users_dir)
            .args(["-czf", &save_archive, "--ignore-failed-read", "."])
            .output();

        // 3. Limpiar la carpeta temporal extra
        let _ = std::fs::remove_dir_all(&extra_saves_dir);

        if tar_output.is_ok() && std::path::Path::new(&save_archive).exists() {
            let folder_id = crate::social::ensure_folder("G-Vault").await?;
            let remote_save = format!("{}:Games/{}/save.tar.gz", get_remote_name(), game_id);
            safe_rclone_upload(&save_archive, &remote_save, &folder_id)?;
            let _ = std::fs::remove_file(&save_archive);
        }
    }
    
    Ok(())
}

#[tauri::command]
async fn get_save_status(_install_dir: String, game_id: String) -> Result<SaveStatus, String> {
    let game_id = match sanitize_id(&game_id) { Ok(id) => id, Err(e) => return Err(e.into()) };
    let mut local_time = None;
    let mut cloud_time = None;

    // Get newest local modification time
    let users_dir = format!("{}/.local/share/ludus/prefixes/{}/drive_c/users", std::env::var("HOME").unwrap_or_default(), game_id);
    if std::path::Path::new(&users_dir).exists() {
        if let Ok(out) = Command::new("find")
            .args([&users_dir, "-type", "f", "-printf", "%T@\\n"])
            .output()
        {
            let s = String::from_utf8_lossy(&out.stdout);
            let max_sec = s
                .lines()
                .filter_map(|line| line.parse::<f64>().ok())
                .fold(0.0f64, |a, b| a.max(b));
            if max_sec > 0.0 {
                local_time = Some(max_sec as i64);
            }
        }
    }

    // Obtener tiempo de modificación de la partida en la nube usando rclone lsf JSON
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let rclone_path = crate::social::get_rclone_bin();
    let remote_save = format!("{}:Games/{}/save.tar.gz", get_remote_name(), game_id);
    
    if let Ok(out) = Command::new(&rclone_path)
        .args(["lsjson", &remote_save, "--drive-root-folder-id", &folder_id])
        .output()
    {
        if out.status.success() {
            let s = String::from_utf8_lossy(&out.stdout);
            // lsjson devuelve un array JSON con campo "ModTime" en formato RFC3339
            if let Ok(entries) = serde_json::from_str::<Vec<serde_json::Value>>(&s) {
                if let Some(entry) = entries.first() {
                    if let Some(mod_time_str) = entry.get("ModTime").and_then(|v| v.as_str()) {
                        if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(mod_time_str) {
                            cloud_time = Some(dt.timestamp());
                        }
                    }
                }
            }
        }
    }

    // Stop the achievement watcher if it's running
    if let Ok(map) = crate::watcher::WATCHER_SIGNALS.lock() {
        if let Some(signal) = map.get(&game_id) {
            signal.store(true, std::sync::atomic::Ordering::SeqCst);
        }
    }

    Ok(SaveStatus { local_time, cloud_time })
}

#[derive(serde::Serialize)]
struct ModInfo {
    name: String,
    is_local: bool,
}

#[tauri::command]
async fn fetch_cloud_mods(install_dir: String, game_id: String) -> Result<Vec<ModInfo>, String> {
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let rclone_path = crate::social::get_rclone_bin();
    let remote_path = format!("{}:Games/{}/mods", get_remote_name(), game_id);
    let output = Command::new(&rclone_path)
        .args(["lsf", &remote_path, "--drive-root-folder-id", &folder_id])
        .output();
        
    let mut mods = Vec::new();
    if let Ok(out) = output {
        if out.status.success() {
            let list = String::from_utf8_lossy(&out.stdout);
            for line in list.lines() {
                let trimmed = line.trim();
                if trimmed.ends_with(".sqfs") {
                    let mod_name = trimmed.replace(".sqfs", "");
                    let local_path = format!("{}/mods/{}/{}.sqfs", install_dir, game_id, mod_name);
                    let is_local = std::path::Path::new(&local_path).exists();
                    
                    mods.push(ModInfo {
                        name: mod_name,
                        is_local,
                    });
                }
            }
        }
    }
    Ok(mods)
}

#[tauri::command]
async fn download_mod(app: tauri::AppHandle, install_dir: String, game_id: String, mod_name: String) -> Result<(), String> {
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let rclone_path = crate::social::get_rclone_bin();
    let mod_sqfs = format!("{}/mods/{}/{}.sqfs", install_dir, game_id, mod_name);
    let remote_path = format!("{}:Games/{}/mods/{}.sqfs", get_remote_name(), game_id, mod_name);
    
    std::fs::create_dir_all(format!("{}/mods/{}", install_dir, game_id)).map_err(|e| e.to_string())?;

    let mut args = vec![
        "copyto".to_string(),
        remote_path.clone(),
        mod_sqfs.clone(),
        "--drive-root-folder-id".to_string(),
        folder_id.clone(),
        "--stats=1s".to_string(),
        "-v".to_string()
    ];
    if rclone_supports_json_log() {
        args.push("--use-json-log".to_string());
    }

    let mut child = Command::new(&rclone_path)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Fallo al iniciar rclone: {}", e))?;

    let child_pid = child.id();
    let event_id = format!("mod_dl_{}", mod_name);
    if let Ok(mut map) = get_pids().lock() {
        map.insert(event_id.clone(), child_pid);
    }

    if let Some(stderr) = child.stderr.take() {
        spawn_rclone_progress_thread(
            app.clone(),
            stderr,
            event_id.clone(),
            "Descargando Mod...".to_string(),
            false,
            0.0,
            100.0,
        );
    }

    let status = child.wait().map_err(|e| e.to_string())?;
    
    if let Ok(mut map) = get_pids().lock() {
        map.remove(&event_id);
    }

    if !status.success() {
        return Err("rclone copyto failed".to_string());
    }

    let _ = app.emit(
        "transfer_progress",
        crate::TransferStats {
            game_id: event_id,
            text: "¡Descarga completada!".to_string(),
            progress: 100.0,
            speed_mbps: 0.0,
            eta_seconds: 0.0,
            transferred_bytes: 0.0,
            total_bytes: 0.0,
            is_upload: false,
        },
    );

    Ok(())
}

#[tauri::command]
async fn pack_and_upload_mod(app: tauri::AppHandle, install_dir: String, game_id: String, mod_name: String) -> Result<(), String> {
    let upper_dir = format!("{}/.local/share/ludus/upperdirs/{}_upper", std::env::var("HOME").unwrap_or_default(), game_id);
    let mod_sqfs = format!("{}/mods/{}/{}.sqfs", install_dir, game_id, mod_name);
    
    std::fs::create_dir_all(format!("{}/mods/{}", install_dir, game_id)).map_err(|e| e.to_string())?;

    let emit = |text: &str, p: f64| {
        let _ = app.emit(
            "transfer_progress",
            crate::TransferStats {
                game_id: mod_name.clone(), // We use mod_name as game_id to filter in the frontend if needed
                text: text.to_string(),
                progress: p,
                speed_mbps: 0.0,
                eta_seconds: 0.0,
                transferred_bytes: 0.0,
                total_bytes: 0.0,
                is_upload: true,
            },
        );
    };

    emit("Empaquetando Mod localmente...", 0.0);

    let output = Command::new("mksquashfs")
        .args([
            &upper_dir, &mod_sqfs, 
            "-comp", "zstd", "-b", "1M",
            "-wildcards",
            "-e", "SaveGame", "drive_c", "logs", "userdata", "*.log", "steam_settings"
        ])
        .output();
        
    if let Ok(out) = output {
        if !out.status.success() {
            return Err(format!("mksquashfs failed: {}", String::from_utf8_lossy(&out.stderr)));
        }
    } else {
        return Err("Failed to execute mksquashfs".to_string());
    }

    emit("Subiendo Mod a G-Vault...", 50.0);

    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let rclone_path = crate::social::get_rclone_bin();
    let remote_path = format!("{}:Games/{}/mods/{}.sqfs", get_remote_name(), game_id, mod_name);
    
    let mut args = vec![
        "copyto".to_string(),
        mod_sqfs.clone(),
        remote_path.clone(),
        "--drive-root-folder-id".to_string(),
        folder_id.clone(),
        "--stats=1s".to_string(),
        "-v".to_string()
    ];
    if rclone_supports_json_log() {
        args.push("--use-json-log".to_string());
    }
    
    let mut child = Command::new(&rclone_path)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Fallo al iniciar rclone: {}", e))?;

    let child_pid = child.id();
    if let Ok(mut map) = get_pids().lock() {
        map.insert(mod_name.clone(), child_pid);
    }

    if let Some(stderr) = child.stderr.take() {
        spawn_rclone_progress_thread(
            app.clone(),
            stderr,
            mod_name.clone(),
            "Subiendo Mod...".to_string(),
            true,
            50.0,
            100.0,
        );
    }

    let status = child.wait().map_err(|e| e.to_string())?;
    
    if let Ok(mut map) = get_pids().lock() {
        map.remove(&mod_name);
    }

    if !status.success() {
        return Err("rclone copyto failed".to_string());
    }

    // Limpiar el directorio upper (Opción A: Borrar)
    let _ = std::fs::remove_dir_all(&upper_dir);
    let _ = std::fs::create_dir_all(&upper_dir); // Recrearlo vacío

    emit("¡Mod subido correctamente!", 100.0);

    Ok(())
}

#[tauri::command]
async fn delete_local_mod(install_dir: String, game_id: String, mod_name: String) -> Result<(), String> {
    let mod_sqfs = format!("{}/mods/{}/{}.sqfs", install_dir, game_id, mod_name);
    if std::path::Path::new(&mod_sqfs).exists() {
        std::fs::remove_file(&mod_sqfs).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
async fn delete_cloud_mod(game_id: String, mod_name: String) -> Result<(), String> {
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let rclone_path = crate::social::get_rclone_bin();
    let remote_path = format!("{}:Games/{}/mods/{}.sqfs", get_remote_name(), game_id, mod_name);
    
    let output = Command::new(&rclone_path)
        .args([
            "deletefile",
            &remote_path,
            "--drive-root-folder-id",
            &folder_id
        ])
        .output()
        .map_err(|e| format!("Failed to execute rclone: {}", e))?;
        
    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).into_owned());
    }
    Ok(())
}

#[tauri::command]
async fn update_enabled_mods(game_id: String, enabled_mods: Vec<String>) -> Result<(), String> {
    let mut catalog = download_own_catalog().await.unwrap_or_else(|_| serde_json::json!({"games": []}));
    if let Some(games) = catalog.get_mut("games").and_then(|g| g.as_array_mut()) {
        for game in games.iter_mut() {
            if game.get("id").and_then(|id| id.as_str()) == Some(&game_id) {
                if let Some(metadata) = game.get_mut("metadata").and_then(|m| m.as_object_mut()) {
                    metadata.insert("enabled_mods".to_string(), serde_json::json!(enabled_mods));
                }
            }
        }
    }
    upload_own_catalog(&catalog).await?;
    Ok(())
}



#[cfg_attr(mobile, tauri::mobile_entry_point)]
#[tauri::command]
fn download_goldberg() -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let bin_dir = format!("{}/.local/share/ludus/goldberg", get_app_dir());

    // Si ya existe la dll, no descargar nada
    if Path::new(&format!("{}/steam_api64.dll", bin_dir)).exists() {
        return Ok(());
    }

    let safe_bin_dir = bin_dir.replace("'", "'\\''");
    let cmd = format!(
        "mkdir -p '{bin}' && cd '{bin}' && wget -qO gbe.7z https://github.com/Detanup01/gbe_fork/releases/download/release-2026_05_30/emu-win-release.7z && 7z e gbe.7z steam_api64.dll steam_api.dll -r -y && rm gbe.7z",
        bin = safe_bin_dir
    );

    let output = Command::new("sh")
        .arg("-c")
        .arg(&cmd)
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).to_string());
    }

    Ok(())
}

// ---------------------------------------------
// REMOTE PLAY (SUNSHINE & MOONLIGHT)
// ---------------------------------------------

#[tauri::command]
async fn download_sunshine() -> Result<(), String> {
    let check_cmd = "flatpak list | grep dev.lizardbyte.app.Sunshine";
    let output = Command::new("sh")
        .args(["-c", check_cmd])
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        let install_cmd = "flatpak install --user -y flathub dev.lizardbyte.app.Sunshine || flatpak install --system -y flathub dev.lizardbyte.app.Sunshine";
        let install_output = Command::new("sh")
            .args(["-c", install_cmd])
            .output()
            .map_err(|e| e.to_string())?;
        if !install_output.status.success() {
            return Err(format!(
                "Error instalando Sunshine: {:?}",
                String::from_utf8_lossy(&install_output.stderr)
            ));
        }
    }

    // Set Wayland capture
    let _home = std::env::var("HOME").unwrap_or_default();
    let conf_dir = format!(
        "{}/.var/app/dev.lizardbyte.app.Sunshine/config/sunshine",
        get_app_dir()
    );
    let _ = std::fs::create_dir_all(&conf_dir);

    let conf_path = format!("{}/sunshine.conf", conf_dir);
    let mut config_lines = Vec::new();
    if let Ok(content) = std::fs::read_to_string(&conf_path) {
        config_lines = content
            .lines()
            .filter(|l| !l.starts_with("capture") && !l.starts_with("output_name"))
            .map(|l| l.to_string())
            .collect();
    }
    let _ = std::fs::write(&conf_path, config_lines.join("\n"));

    Ok(())
}

#[tauri::command]
fn toggle_audio_loopback(enable: bool) -> Result<(), String> {
    if enable {
        let _ = Command::new("pactl")
            .args(["unload-module", "module-loopback"])
            .output();
        let output = Command::new("pactl")
            .args([
                "load-module",
                "module-loopback",
                "source=sink-sunshine-stereo.monitor",
            ])
            .output()
            .map_err(|e| e.to_string())?;

        if !output.status.success() {
            return Err(String::from_utf8_lossy(&output.stderr).to_string());
        }
    } else {
        let _ = Command::new("pactl")
            .args(["unload-module", "module-loopback"])
            .output();
    }
    Ok(())
}

#[tauri::command]
fn set_sunshine_monitor(monitor_name: String) -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let conf_path = format!(
        "{}/.var/app/dev.lizardbyte.app.Sunshine/config/sunshine/sunshine.conf",
        get_app_dir()
    );

    let mut config_lines = Vec::new();
    if let Ok(content) = std::fs::read_to_string(&conf_path) {
        config_lines = content
            .lines()
            .filter(|l| !l.starts_with("output_name"))
            .map(|l| l.to_string())
            .collect();
    }
    if !monitor_name.is_empty() {
        config_lines.push(format!("output_name = {}", monitor_name));
    }
    let _ = std::fs::write(&conf_path, config_lines.join("\n"));
    Ok(())
}

#[tauri::command]
fn sync_sunshine_apps() -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let config_dir = format!(
        "{}/.var/app/dev.lizardbyte.app.Sunshine/config/sunshine",
        get_app_dir()
    );
    let apps_path = format!("{}/apps.json", config_dir);

    let _ = std::fs::create_dir_all(&config_dir);

    let apps = serde_json::json!([
        {
            "name": "Compartir Pantalla",
            "image-path": "desktop.png"
        }
    ]);

    let final_json = serde_json::json!({
        "env": {
            "PATH": "$(PATH):$(HOME)/.local/bin"
        },
        "apps": apps
    });

    let _ = std::fs::write(
        &apps_path,
        serde_json::to_string_pretty(&final_json).unwrap(),
    );
    Ok(())
}

fn get_sunshine_pass() -> String {
    let path = format!("{}/sunshine_pass.txt", get_app_dir());
    if let Ok(pass) = std::fs::read_to_string(&path) {
        pass
    } else {
        let pass = format!("ludus_{}_{}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs(), std::process::id());
        let _ = std::fs::write(&path, &pass);
        pass
    }
}



#[tauri::command]
fn disable_external_displays() -> Result<(), String> {
    let wayland = std::env::var("WAYLAND_DISPLAY").unwrap_or_else(|_| "wayland-0".to_string());
    let _ = std::process::Command::new("sh").env("WAYLAND_DISPLAY", wayland).args(["-c", "
        args=\"\"
        for out in $(kscreen-doctor -o | awk '/Output:/ {print $3}'); do
            if echo \"$out\" | grep -qiE \"edp|lvds|mipi\"; then
                args=\"$args output.$out.enable\"
            else
                args=\"$args output.$out.disable\"
            fi
        done
        kscreen-doctor $args
    "]).output();
    Ok(())
}

#[tauri::command]
fn restore_displays() -> Result<(), String> {
    let wayland = std::env::var("WAYLAND_DISPLAY").unwrap_or_else(|_| "wayland-0".to_string());
    let _ = std::process::Command::new("sh").env("WAYLAND_DISPLAY", wayland).args(["-c", "
        args=\"\"
        for out in $(kscreen-doctor -o | awk '/Output:/ {print $3}'); do
            args=\"$args output.$out.enable\"
        done
        kscreen-doctor $args
    "]).output();
    Ok(())
}

#[tauri::command]
fn get_displays() -> Result<Vec<String>, String> {
    let output = std::process::Command::new("sh")
        .args(["-c", "
            if command -v kscreen-doctor >/dev/null 2>&1; then
                kscreen-doctor -o | awk '/^Output:/ {print $3}'
            elif command -v xrandr >/dev/null 2>&1; then
                xrandr | grep ' connected' | awk '{print $1}'
            fi
        "])
        .output()
        .map_err(|e| e.to_string())?;

    let displays_str = String::from_utf8_lossy(&output.stdout);
    let mut displays = Vec::new();
    for line in displays_str.lines() {
        let name = line.trim();
        if !name.is_empty() {
            displays.push(name.to_string());
        }
    }

    if displays.is_empty() {
        displays.push("eDP-1".to_string());
    }

    Ok(displays)
}

#[derive(serde::Serialize)]
struct DiskUsage {
    total_bytes: u64,
    used_bytes: u64,
}

#[tauri::command]
fn get_disk_usage(dirs: Vec<String>) -> Result<DiskUsage, String> {
    let disks = Disks::new_with_refreshed_list();
    let mut total_bytes = 0;
    let mut used_bytes = 0;
    let mut processed_disks = std::collections::HashSet::new();

    for dir in dirs {
        let path = std::path::Path::new(&dir);
        let mut best_match: Option<&sysinfo::Disk> = None;
        let mut best_match_len = 0;

        for disk in disks.list() {
            let mount_point = disk.mount_point();
            if path.starts_with(mount_point) {
                let len = mount_point.as_os_str().len();
                if len > best_match_len {
                    best_match_len = len;
                    best_match = Some(disk);
                }
            }
        }

        if let Some(disk) = best_match {
            let mount_path = disk.mount_point().to_string_lossy().to_string();
            if !processed_disks.contains(&mount_path) {
                processed_disks.insert(mount_path);
                total_bytes += disk.total_space();
                used_bytes += disk.total_space() - disk.available_space();
            }
        }
    }

    Ok(DiskUsage {
        total_bytes,
        used_bytes,
    })
}

#[tauri::command]
fn get_local_ip() -> Result<String, String> {
    let output = std::process::Command::new("sh")
        .args(["-c", "ip route get 1.1.1.1 | grep -Po '(?<=src )(\\d+\\.\\d+\\.\\d+\\.\\d+)'"])
        .output()
        .map_err(|e| e.to_string())?;
    
    let ip = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if ip.is_empty() {
        return Err("No se pudo obtener la IP local".to_string());
    }
    Ok(ip)
}

/// Copia la salida de un proceso a un archivo de log con tamaño acotado.
/// Al superar `max_bytes` el log actual pasa a `<path>.old` y se empieza uno nuevo,
/// así el total nunca supera ~2 × `max_bytes` (Sunshine puede repetir el mismo
/// aviso miles de veces por segundo y llenar /tmp, que vive en RAM).
/// Se lee por bytes y no por líneas UTF-8: si el hilo dejara de leer, el pipe
/// se llenaría y el proceso hijo quedaría bloqueado al escribir.
fn pipe_to_capped_log<R: std::io::Read + Send + 'static>(source: R, path: &'static str, max_bytes: u64) {
    thread::spawn(move || {
        use std::io::Write;
        let old_path = format!("{}.old", path);
        let mut reader = BufReader::new(source);
        let mut out = File::create(path).ok();
        let mut written: u64 = 0;
        let mut line = Vec::new();
        loop {
            line.clear();
            match reader.read_until(b'\n', &mut line) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    if written >= max_bytes {
                        let _ = std::fs::rename(path, &old_path);
                        out = File::create(path).ok();
                        written = 0;
                    }
                    if let Some(file) = out.as_mut() {
                        if file.write_all(&line).is_ok() {
                            written += n as u64;
                        }
                    }
                }
            }
        }
    });
}

#[tauri::command]
fn start_sunshine(app: tauri::AppHandle, display: Option<String>) -> Result<(), String> {
    // Guardar el sink de audio actual
    let default_sink = Command::new("pactl")
        .arg("get-default-sink")
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_default();

    // Kill any existing instances
    let _ = Command::new("pkill")
        .arg("-9")
        .arg("-f")
        .arg("sunshine")
        .output();
    let _ = Command::new("flatpak")
        .arg("kill")
        .arg("dev.lizardbyte.app.Sunshine")
        .output();
    std::thread::sleep(std::time::Duration::from_secs(1));

    // Force create credentials so Ludus can pair
    let sunshine_pass = get_sunshine_pass();
    let _ = Command::new("flatpak")
        .args([
            "run",
            "dev.lizardbyte.app.Sunshine",
            "--creds",
            "ludus",
            &sunshine_pass,
        ])
        .output();


    // Configurar el monitor en sunshine.conf si se proporcionó
    if let Some(d) = &display {
        let home = std::env::var("HOME").unwrap_or_default();
        let conf_dir = format!("{}/.var/app/dev.lizardbyte.app.Sunshine/config/sunshine", home);
        let _ = std::fs::create_dir_all(&conf_dir);
        let conf_path = format!("{}/sunshine.conf", conf_dir);
        let _ = std::fs::write(&conf_path, format!("output_name = {}", d));
    }
    
    let stdout_log = File::create("/tmp/sunshine_out.log")
        .map_err(|e| format!("No se pudo crear el log de Sunshine: {}", e))?;

    let mut child = Command::new("flatpak")
        .env("WAYLAND_DISPLAY", "wayland-0")
        .args(["run", "dev.lizardbyte.app.Sunshine"])
        .stdout(stdout_log)
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start Sunshine Flatpak: {}", e))?;

    // stderr acotado a 5 MB (+5 MB en .old): antes crecía sin límite y llegó a ocupar varios GB.
    if let Some(stderr) = child.stderr.take() {
        pipe_to_capped_log(stderr, "/tmp/sunshine_err.log", 5 * 1024 * 1024);
    }

    use tauri::Emitter; // Necesario para emit_all


    if !default_sink.is_empty() && !default_sink.contains("sunshine") {
        std::thread::spawn(move || {
            use std::io::{BufRead, BufReader};
            let log_path = "/tmp/sunshine_out.log";
            
            // Wait for file to exist
            for _ in 0..10 {
                if std::path::Path::new(log_path).exists() {
                    break;
                }
                std::thread::sleep(std::time::Duration::from_millis(200));
            }
            
            if let Ok(file) = std::fs::File::open(log_path) {
                let mut reader = BufReader::new(file);
                let mut line = String::new();
                let mut connected = false;
                
                // Infinite tail loop until sunshine is killed or we exit
                loop {
                    line.clear();
                    match reader.read_line(&mut line) {
                        Ok(0) => {
                            std::thread::sleep(std::time::Duration::from_millis(500));
                        }
                        Ok(_) => {
                            if line.contains("CLIENT CONNECTED") {
                                if !connected {
                                    connected = true;
                                    let _ = app.emit("sunshine-client-connected", ());
                                    
                                    // Fix audio sink
                                    std::thread::sleep(std::time::Duration::from_millis(500));
                                    let _ = Command::new("pactl").args(["set-default-sink", &default_sink]).output();
                                    
                                    // Removed display switch logic based on user request
                                }
                            } else if line.contains("CLIENT DISCONNECTED") {
                                   app.emit("sunshine-client-disconnected", ()).unwrap();
                                if connected {
                                    connected = false;
                                    
                                    // Removed display restore logic based on user request
                                }
                            }
                        }
                        Err(_) => break,
                    }
                }
            }
        });
    }


    std::thread::spawn(move || {
        let _ = child.wait();
    });

    Ok(())
}

#[tauri::command]
fn power_off_pc() -> Result<(), String> {
    std::process::Command::new("systemctl")
        .arg("poweroff")
        .spawn()
        .map_err(|e| format!("Failed to power off: {}", e))?;
    Ok(())
}

#[tauri::command]
fn stop_sunshine() -> Result<(), String> {
    let _ = Command::new("pkill")
        .arg("-9")
        .arg("-f")
        .arg("sunshine")
        .output();
    let _ = Command::new("flatpak")
        .arg("kill")
        .arg("dev.lizardbyte.app.Sunshine")
        .output();
    Ok(())
}

#[tauri::command]
fn pair_sunshine(pin: String) -> Result<(), String> {
    // Usamos el API de Sunshine localmente (ignorar certificado porque es local)
    // Se necesita Content-Type: application/json y -f para que devuelva error si falla el HTTP
    let sunshine_pass = get_sunshine_pass();
    let cmd = format!(
        "curl -k -s -f -X POST https://localhost:47990/api/pin -H 'Content-Type: application/json' -d '{{\"pin\":\"{}\"}}' -u ludus:{}",
        pin, sunshine_pass
    );
    let output = Command::new("sh")
        .args(["-c", &cmd])
        .output()
        .map_err(|e| e.to_string())?;
    if !output.status.success() {
        let err_msg = String::from_utf8_lossy(&output.stderr);
        return Err(format!(
            "Fallo al autorizar el PIN en Sunshine: {}",
            err_msg
        ));
    }
    Ok(())
}

#[tauri::command]
async fn download_moonlight() -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let bin_dir = format!("{}/.local/bin", get_app_dir());
    let app_path = format!("{}/moonlight.AppImage", bin_dir);

    if Path::new(&app_path).exists() {
        let _ = Command::new("chmod").arg("+x").arg(&app_path).output();
        return Ok(());
    }

    let safe_bin_dir = bin_dir.replace("'", "'\\''");
    let safe_app_path = app_path.replace("'", "'\\''");
    let cmd = format!(
        "mkdir -p '{bin}' && wget -qO '{app}' https://github.com/moonlight-stream/moonlight-qt/releases/download/v6.1.0/Moonlight-6.1.0-x86_64.AppImage && chmod +x '{app}'",
        bin = safe_bin_dir, app = safe_app_path
    );
    let output = Command::new("sh")
        .args(["-c", &cmd])
        .output()
        .map_err(|e| e.to_string())?;
    if !output.status.success() {
        return Err("Error downloading Moonlight".into());
    }
    Ok(())
}

#[tauri::command]
async fn start_moonlight_pair(ip: String, pin: String) -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let app_path = format!("{}/.local/bin/moonlight.AppImage", get_app_dir());

    // Borrar la configuración previa de Moonlight para forzar el emparejamiento 
    // y evitar que el comando CLI retorne éxito instantáneo por caché.
    let ml_config = format!("{}/.config/Moonlight Game Streaming Project", _home);
    let ml_cache = format!("{}/.cache/Moonlight Game Streaming Project", _home);
    let ml_share = format!("{}/.local/share/Moonlight Game Streaming Project", _home);
    let _ = std::fs::remove_dir_all(&ml_config);
    let _ = std::fs::remove_dir_all(&ml_cache);
    let _ = std::fs::remove_dir_all(&ml_share);

    let status = Command::new(&app_path)
        .arg("pair")
        .arg("--pin")
        .arg(&pin)
        .arg(&ip)
        .status()
        .map_err(|e| e.to_string())?;

    if !status.success() {
        return Err("Emparejamiento rechazado o fallido".into());
    }

    Ok(())
}

#[tauri::command]
fn start_moonlight_stream(ip: String) -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let app_path = format!("{}/.local/bin/moonlight.AppImage", get_app_dir());
    let mut child = Command::new(&app_path)
        .arg("stream")
        .arg(&ip)
        .arg("Desktop")
        .spawn()
        .map_err(|e| e.to_string())?;

    std::thread::spawn(move || {
        let _ = child.wait();
    });

    Ok(())
}

#[tauri::command]
fn stop_moonlight() -> Result<(), String> {
    let _ = Command::new("pkill")
        .arg("-9")
        .arg("-f")
        .arg("moonlight.AppImage")
        .output();
    Ok(())
}

#[tauri::command]
async fn delete_cloud_game(game_id: String) -> Result<(), String> {
    let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
    let cloud_base = if crate::get_current_provider() == "Nextcloud" {
        format!("{}:G-Vault/Games/{}", get_remote_name(), game_id)
    } else {
        format!("{}:Games/{}", get_remote_name(), game_id)
    };
    let rclone_path = crate::social::get_rclone_bin();
    
    // Purge the remote folder (ignoring errors in case it doesn't exist completely)
    let _ = Command::new(&rclone_path)
        .args(["purge", &cloud_base, "--drive-root-folder-id", &folder_id])
        .output();
        
    // Update catalog
    if let Ok(mut catalog_json) = download_own_catalog().await {
        if let Some(games) = catalog_json.get_mut("games").and_then(|g| g.as_array_mut()) {
            games.retain(|g| g.get("id").and_then(|id| id.as_str()) != Some(&game_id));
        }
        let _ = upload_own_catalog(&catalog_json).await;
    }
    
    Ok(())
}

#[tauri::command]
async fn create_gamepad_config(
    app: tauri::AppHandle,
    install_dir: String,
    game_id: String,
    mode: String,
    config_name: String,
) -> Result<(), String> {
    let _home = std::env::var("HOME").unwrap_or_default();
    let game_id = sanitize_id(&game_id)?;
    let app_dir = get_app_dir();
    let prefix_folder = format!("{}/.local/share/ludus/prefixes/{}", std::env::var("HOME").unwrap_or_default(), game_id);

    // Necesitamos la versión de Wine del juego
    let lutris_slug = game_id.clone();
    let lutris_conf_path = format!(
        "{}/.config/lutris/games/{}.yml",
        _home, get_lutris_configpath(&lutris_slug)
    );

    let mut wine_runner = String::from("wine");
    if let Ok(yaml_str) = std::fs::read_to_string(&lutris_conf_path) {
        if let Ok(yaml_val) = serde_yaml::from_str::<serde_yaml::Value>(&yaml_str) {
            if let Some(wine_ver) = yaml_val.get("wine").and_then(|w| w.get("version")).and_then(|v| v.as_str()) {
                if let Some(resolved) = resolve_wine_binary(wine_ver) {
                    wine_runner = resolved;
                } else {
                    wine_runner = format!("{}/.local/share/lutris/runners/wine/{}/bin/wine", _home, wine_ver);
                }
            }
        }
    }

    if wine_runner == "wine" || !std::path::Path::new(&wine_runner).exists() {
        if let Some(resolved) = resolve_wine_binary(&get_best_wine_runner()) {
            wine_runner = resolved;
        }
    }

    let emit = |text: &str, p: f64| {
        let _ = app.emit(
            "transfer_progress",
            crate::TransferStats {
                game_id: game_id.clone(),
                text: text.to_string(),
                progress: p,
                speed_mbps: 0.0,
                eta_seconds: 0.0,
                transferred_bytes: 0.0,
                total_bytes: 1.0,
                is_upload: true,
            },
        );
    };

    // Enforce XInput automatically for connected controllers
    apply_xinput_overrides(&prefix_folder);

    match mode.as_str() {
        "wine" => {
            // Nativo de Wine: solo abre joy.cpl, no requiere empaquetar en mod
            let _ = std::process::Command::new(&wine_runner)
                .env("WINEPREFIX", &prefix_folder)
                .arg("control")
                .arg("joy.cpl")
                .status()
                .map_err(|e| format!("Fallo al ejecutar wine control: {}", e))?;
            return Ok(());
        }
        "x360ce" => {
            // Emulador x360ce
            let tools_dir = format!("{}/tools/x360ce", app_dir);
            std::fs::create_dir_all(&tools_dir).unwrap_or_default();
            let x360ce_zip = format!("{}/x360ce.zip", tools_dir);
            let x360ce_exe = format!("{}/x360ce_x64.exe", tools_dir);
            
            if !std::path::Path::new(&x360ce_exe).exists() {
                emit("Descargando x360ce...", 50.0);
                
                let _ = std::process::Command::new("wget")
                    .args(["-qO", &x360ce_zip, "https://github.com/x360ce/x360ce/releases/download/3.2.10.82/x360ce_x64.zip"])
                    .status();
                let _ = std::process::Command::new("unzip")
                    .args(["-jo", &x360ce_zip, "-d", &tools_dir])
                    .status();
                let _ = std::fs::remove_file(&x360ce_zip);
            }

            let temp_config_dir = format!("{}/.gvault_temp_gamepad", _home);
            std::fs::remove_dir_all(&temp_config_dir).unwrap_or_default();
            std::fs::create_dir_all(&temp_config_dir).unwrap_or_default();
            
            let _ = std::fs::copy(&x360ce_exe, format!("{}/x360ce_x64.exe", temp_config_dir));
            
            emit("Abre la ventana de x360ce y guarda la configuración", 80.0);

            let _ = std::process::Command::new(&wine_runner)
                .env("WINEPREFIX", &prefix_folder)
                .current_dir(&temp_config_dir)
                .arg("x360ce_x64.exe")
                .status()
                .map_err(|e| format!("Fallo al ejecutar x360ce: {}", e))?;

            let mod_sqfs = format!("{}/mods/{}/Gamepad_{}.sqfs", install_dir, game_id, config_name);
            std::fs::create_dir_all(std::path::Path::new(&mod_sqfs).parent().unwrap()).unwrap_or_default();
            
            let _ = std::process::Command::new("mksquashfs")
                .args([&temp_config_dir, &mod_sqfs, "-comp", "zstd", "-noappend"])
                .output()
                .map_err(|e| format!("Error empaquetando x360ce mod: {}", e))?;
                
            std::fs::remove_dir_all(&temp_config_dir).unwrap_or_default();

            emit("Subiendo configuración a la nube...", 95.0);
            
            let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
            let rclone_bin = crate::social::get_rclone_bin();
            let remote_path = format!("{}:Games/{}/mods/Gamepad_{}.sqfs", get_remote_name(), game_id, config_name);
            let _ = std::process::Command::new(&rclone_bin)
                .args(["copyto", &mod_sqfs, &remote_path, "--drive-root-folder-id", &folder_id])
                .output();
        }
        "antimicrox" => {
            // AntiMicroX
            let check_flatpak = std::process::Command::new("flatpak")
                .args(["info", "io.github.antimicrox.antimicrox"])
                .output();
                
            if check_flatpak.is_err() || !check_flatpak.unwrap().status.success() {
                emit("Instalando AntiMicroX...", 40.0);
                let _ = std::process::Command::new("flatpak")
                    .args(["install", "-y", "flathub", "io.github.antimicrox.antimicrox"])
                    .status();
            }

            let temp_config_dir = format!("{}/.gvault_temp_gamepad", _home);
            std::fs::remove_dir_all(&temp_config_dir).unwrap_or_default();
            std::fs::create_dir_all(&temp_config_dir).unwrap_or_default();
            
            let profile_path = format!("{}/antimicrox.gamepad", temp_config_dir);
            let _ = std::fs::write(&profile_path, "");

            emit("Configura tu mando y guárdalo sobre el perfil cargado", 80.0);

            let _ = std::process::Command::new("flatpak")
                .args(["run", "io.github.antimicrox.antimicrox", "--profile", &profile_path])
                .status()
                .map_err(|e| format!("Fallo al ejecutar antimicrox: {}", e))?;

            let mod_sqfs = format!("{}/mods/{}/Gamepad_{}.sqfs", install_dir, game_id, config_name);
            std::fs::create_dir_all(std::path::Path::new(&mod_sqfs).parent().unwrap()).unwrap_or_default();
            
            let _ = std::process::Command::new("mksquashfs")
                .args([&temp_config_dir, &mod_sqfs, "-comp", "zstd", "-noappend"])
                .output()
                .map_err(|e| format!("Error empaquetando antimicrox mod: {}", e))?;
                
            std::fs::remove_dir_all(&temp_config_dir).unwrap_or_default();

            emit("Subiendo configuración a la nube...", 95.0);
            
            let folder_id = crate::social::ensure_folder("G-Vault").await.unwrap_or_default();
            let rclone_bin = crate::social::get_rclone_bin();
            let remote_path = format!("{}:Games/{}/mods/Gamepad_{}.sqfs", get_remote_name(), game_id, config_name);
            let _ = std::process::Command::new(&rclone_bin)
                .args(["copyto", &mod_sqfs, &remote_path, "--drive-root-folder-id", &folder_id])
                .output();
        }
        _ => return Err("Modo no soportado".to_string()),
    }
    
    emit("Configuración guardada", 100.0);

    Ok(())
}


#[tauri::command]
async fn launch_emulator_config(emulator_name: String) -> Result<(), String> {
    let home = std::env::var("HOME").unwrap_or_default();
    if home.is_empty() { return Err("HOME not found".into()); }
    
    let base_path = PathBuf::from(home).join(".config/ludus/emulators");
    
    // We expect an AppImage
    let emu_path = base_path.join(format!("{}.AppImage", emulator_name));
    
    if !emu_path.exists() {
        return Err(format!("Emulator not found at {:?}", emu_path));
    }
    
    let mut cmd = Command::new(emu_path);
    cmd.stdout(Stdio::null()).stderr(Stdio::null());
    cmd.env_remove("LD_LIBRARY_PATH");
    
    match cmd.spawn() {
        Ok(_) => Ok(()),
        Err(e) => Err(format!("Failed to launch emulator config: {}", e)),
    }
}

#[tauri::command]
fn open_url(url: String) {
    let _ = std::process::Command::new("xdg-open").arg(url).spawn();
}

#[tauri::command]
fn toggle_autostart(enable: bool) -> Result<(), String> {
    let home = std::env::var("HOME").unwrap_or_default();
    let autostart_dir = format!("{}/.config/autostart", home);
    let desktop_file = format!("{}/atelier.desktop", autostart_dir);

    if enable {
        let exe_path = std::env::current_exe()
            .map(|p| p.to_string_lossy().to_string())
            .unwrap_or_else(|_| "atelier".to_string());
            
        std::fs::create_dir_all(&autostart_dir).unwrap_or_default();
        let content = format!("[Desktop Entry]\n\
Type=Application\n\
Exec={}\n\
Hidden=false\n\
NoDisplay=false\n\
X-GNOME-Autostart-enabled=true\n\
Name=Atelier\n\
Comment=Curating Art, Narratives, Visions, And Stories.\n\
Icon=atelier", exe_path);
        std::fs::write(&desktop_file, content).map_err(|e| e.to_string())?;
    } else {
        if std::path::Path::new(&desktop_file).exists() {
            std::fs::remove_file(&desktop_file).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[tauri::command]
fn is_autostart_enabled() -> bool {
    let home = std::env::var("HOME").unwrap_or_default();
    let desktop_file = format!("{}/.config/autostart/atelier.desktop", home);
    std::path::Path::new(&desktop_file).exists()
}

#[tauri::command]
fn turn_off_hdmi() -> Result<(), String> {
    let wayland = std::env::var("WAYLAND_DISPLAY").unwrap_or_else(|_| "wayland-0".to_string());
    let _ = std::process::Command::new("sh")
        .env("WAYLAND_DISPLAY", wayland)
        .args(["-c", "
            if command -v kscreen-doctor >/dev/null 2>&1; then
                args=\"\"
                for out in $(kscreen-doctor -o | awk '/Output:/ {print $3}'); do
                    if echo \"$out\" | grep -qi \"hdmi\"; then
                        args=\"$args output.$out.disable\"
                    fi
                done
                if [ -n \"$args\" ]; then
                    kscreen-doctor $args
                fi
            elif command -v xrandr >/dev/null 2>&1; then
                xrandr | grep ' connected' | grep -i 'hdmi' | awk '{print $1}' | xargs -I {} xrandr --output {} --off
            fi
        "])
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn turn_on_hdmi() -> Result<(), String> {
    let wayland = std::env::var("WAYLAND_DISPLAY").unwrap_or_else(|_| "wayland-0".to_string());
    let _ = std::process::Command::new("sh")
        .env("WAYLAND_DISPLAY", wayland)
        .args(["-c", "
            if command -v kscreen-doctor >/dev/null 2>&1; then
                args=\"\"
                for out in $(kscreen-doctor -o | awk '/Output:/ {print $3}'); do
                    if echo \"$out\" | grep -qi \"hdmi\"; then
                        args=\"$args output.$out.enable\"
                    fi
                done
                if [ -n \"$args\" ]; then
                    kscreen-doctor $args
                fi
            elif command -v xrandr >/dev/null 2>&1; then
                xrandr | grep ' connected' | grep -i 'hdmi' | awk '{print $1}' | xargs -I {} xrandr --output {} --auto
            fi
        "])
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn check_path_exists(path: String) -> bool {
    std::path::Path::new(&path).exists()
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                restore_window(window);
            }
        }))
        .setup(|app| {
            let app_handle_for_sunshine = app.handle().clone();
            let _ = start_sunshine(app_handle_for_sunshine, None);

            let master_key = get_master_key();
            std::thread::spawn(move || {
                let _ = std::process::Command::new("pkill").arg("-9").arg("-f").arg("easytier-core").output();
                let easytier_path = format!("{}/.local/bin/easytier-core", get_app_dir());
                let log_file = std::fs::File::create(format!("{}/easytier_debug.log", get_app_dir())).unwrap();
                let _ = std::process::Command::new(&easytier_path)
                    .arg("--network-name").arg(&master_key)
                    .arg("--network-secret").arg(&master_key)
                    .arg("--ipv4").arg("10.42.0.1")
                    .arg("--peers").arg("tcp://us01.225284.xyz:11010")
                    .arg("--listeners").arg("udp://0.0.0.0:11080")
                    .stdout(std::process::Stdio::from(log_file.try_clone().unwrap()))
                    .stderr(std::process::Stdio::from(log_file))
                    .spawn();
            });

            std::thread::spawn(|| {
                if let Ok(server) = tiny_http::Server::http("0.0.0.0:48020") {
                    for mut request in server.incoming_requests() {
                        if request.url() == "/autopair" && request.method().as_str() == "POST" {
                            let mut content = String::new();
                            if request.as_reader().read_to_string(&mut content).is_ok() {
                                if let Ok(json) = serde_json::from_str::<serde_json::Value>(&content) {
                                    if let Some(pin) = json.get("pin").and_then(|v| v.as_str()) {
                                        let _ = pair_sunshine(pin.to_string());
                                        let response = tiny_http::Response::from_string("{\"status\":\"ok\"}")
                                            .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                                        let _ = request.respond(response);
                                        continue;
                                    }
                                }
                            }
                        }
                        let response = tiny_http::Response::from_string("Not Found").with_status_code(404);
                        let _ = request.respond(response);
                    }
                }
            });
            let biblioteca_i = MenuItemBuilder::with_id("biblioteca", "Library").build(app)?;
            let config_i = MenuItemBuilder::with_id("config", "Settings").build(app)?;
            let quit_i = MenuItemBuilder::with_id("quit", "Quit Atelier").build(app)?;
            let separator1 = PredefinedMenuItem::separator(app)?;

            let menu = MenuBuilder::new(app)
                .items(&[
                    &biblioteca_i,
                    &config_i,
                    &separator1,
                    &quit_i,
                ])
                .build()?;

            let _tray = TrayIconBuilder::new()
                .menu(&menu)
                .show_menu_on_left_click(false)
                .icon(app.default_window_icon().unwrap().clone())
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "quit" => {
                        // Matar rclone antes de salir por si acaso
                        let _ = Command::new("pkill")
                            .args(["-f", "rclone.*gvault"])
                            .output();
                        // Detener EasyTier si estaba corriendo
                        let check = Command::new("pgrep")
                            .arg("-x")
                            .arg("easytier-core")
                            .output();
                        if let Ok(output) = check {
                            if output.status.success() {
                                let _ = Command::new("pkill")
                                    .args(["-9", "-f", "easytier-core"])
                                    .output();
                            }
                        }
                        let _ = Command::new("pkill").args(["-f", "sunshine"]).output();
                        let _ = Command::new("pkill").args(["-f", "moonlight"]).output();
                        app.exit(0);
                    }
                    "biblioteca" => {
                        let _ = app.emit("tray_action", "biblioteca");
                        if let Some(window) = app.get_webview_window("main") {
                            restore_window(window);
                        }
                    }
                    "config" => {
                        let _ = app.emit("tray_action", "config");
                        if let Some(window) = app.get_webview_window("main") {
                            restore_window(window);
                        }
                    }
                    _ => {
                        if let Some(window) = app.get_webview_window("main") {
                            restore_window(window);
                        }
                    }
                })
                .on_tray_icon_event(|tray, event| if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event {
                    let app = tray.app_handle();
                    if let Some(window) = app.get_webview_window("main") {
                        let is_minimized = window.is_minimized().unwrap_or(false);
                        // También revisamos si está visible, por si en el primer arranque no estaba
                        let is_visible = window.is_visible().unwrap_or(false);

                        if is_visible && !is_minimized {
                            let _ = window.set_skip_taskbar(true);
                            let _ = window.minimize();
                        } else {
                            restore_window(window);
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                // Clean up long-running processes before minimizing to tray
                api.prevent_close();
                let _ = window.set_skip_taskbar(true);
                let _ = window.minimize();
            }
        })
        .invoke_handler(tauri::generate_handler![
            check_local_file,
            check_path_exists,
            download_game,
            mount_game,
            is_game_mounted,
            unmount_game,
            stop_lutris_game,
            delete_local_game,
            sync_cloud_prefix,
            configure_lutris,
            update_game_stats,
            get_lutris_config,
            save_lutris_config,
            sync_lutris_config,
            run_lutris_game,
            run_emulator_game,
            get_local_emulators,
            save_emulator_profile,
            open_url,
            delete_emulator_profile,
            authenticate_cloud,
            fetch_catalog,
            search_steam_game,
            search_steamgriddb,
            fetch_steam_app_details,
            upload_new_game,
            repack_and_upload_base_game,
            delete_cloud_game,
            cancel_transfer,
            pause_download,
            resume_download,
            start_google_login,
            edit_game_metadata,
            hash_password,
            fetch_cloud_mods,
            pack_and_upload_mod,
            delete_local_mod,
            delete_cloud_mod,
            download_mod,
            update_enabled_mods,
            verify_password,
            fetch_user_profile,
            save_user_profile,
            fetch_steam_achievements,
            watch_achievements,
            fetch_heroic_sideloaded_games,
            check_api_credentials,
            save_api_credentials,
            save_nextcloud_credentials,
            get_current_provider,
            clear_catalog_cache,
            delete_google_credentials,
            download_easytier,
            start_easytier,
            stop_easytier,
            check_easytier_status,
            download_goldberg,
            download_sunshine,
            start_sunshine,
            stop_sunshine,
            pair_sunshine,
            download_moonlight,
            start_moonlight_pair,
            start_moonlight_stream,
            stop_moonlight,
            sync_sunshine_apps,
            set_sunshine_monitor,
            toggle_audio_loopback,
            get_master_key,
            social::get_social_profile,
            social::send_friend_request,
            social::generate_friend_code,
            social::get_pending_requests,
            social::get_accepted_friends,
            social::accept_friend,
            social::reject_friend,
            social::fetch_friends,
            social::sync_friends,
            social::remove_friend_access,
            social::fetch_blocked_users,
            social::sync_blocked_users,
            download_save,
            upload_save,
            get_save_status,
            create_gamepad_config,
            launch_emulator_config,
            power_off_pc,
            toggle_autostart,
            is_autostart_enabled,
            get_local_ip, get_displays, disable_external_displays, restore_displays, turn_off_hdmi, turn_on_hdmi,
            force_reinstall_network, start_background_easytier, check_path_exists, get_disk_usage])

        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[tauri::command]
fn force_reinstall_network() -> Result<(), String> {
    let bin_dir = format!("{}/.local/bin", get_app_dir());
    let easytier = format!("{}/easytier-core", bin_dir);
    let moonlight = format!("{}/moonlight.AppImage", bin_dir);
    
    let _ = std::fs::remove_file(easytier);
    let _ = std::fs::remove_file(moonlight);
    
    // Sunshine se maneja vía flatpak, así que forzamos un update/repair
    let _ = Command::new("sh").args(["-c", "flatpak repair --user || flatpak repair --system"]).output();
    let _ = Command::new("sh").args(["-c", "flatpak update --user -y dev.lizardbyte.app.Sunshine || flatpak update --system -y dev.lizardbyte.app.Sunshine"]).output();
    
    Ok(())
}

#[tauri::command]
fn start_background_easytier() {
    let master_key = get_master_key();
    std::thread::spawn(move || {
        let easytier_path = format!("{}/.local/bin/easytier-core", get_app_dir());
        let log_file = std::fs::File::create(format!("{}/easytier_debug.log", get_app_dir())).unwrap();
        let _ = std::process::Command::new(&easytier_path)
            .arg("--network-name").arg(&master_key)
            .arg("--network-secret").arg(&master_key)
            .arg("--ipv4").arg("10.42.0.1")
            .arg("--peers").arg("tcp://us01.225284.xyz:11010")
            .arg("--listeners").arg("udp://0.0.0.0:11080")
            .stdout(std::process::Stdio::from(log_file.try_clone().unwrap()))
            .stderr(std::process::Stdio::from(log_file))
            .spawn();
    });
}
