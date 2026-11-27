use serde::{Deserialize, Serialize};
use std::process::Command;

#[derive(Serialize, Deserialize, Debug)]
pub struct UserProfile {
    #[serde(rename = "displayName")]
    pub display_name: Option<String>,
    #[serde(rename = "emailAddress")]
    pub email_address: Option<String>,
    #[serde(rename = "photoLink")]
    pub photo_link: Option<String>,
    pub gvault_folder_id: Option<String>,
}

pub fn get_rclone_bin() -> String {
    let home = std::env::var("HOME").unwrap_or_default();
    let local_path = format!("{}/.local/bin/rclone", home);
    if std::path::Path::new(&local_path).exists() {
        return local_path;
    }
    // Fallback a rclone del sistema (Arch, Ubuntu, etc.)
    "/usr/bin/rclone".to_string()
}

pub async fn get_rclone_access_token() -> Result<String, String> {
    let remote_name = crate::get_remote_name();
    let rclone_bin = get_rclone_bin();

    for _ in 0..2 {
        let output = Command::new(&rclone_bin)
            .args(["config", "dump"])
            .output()
            .map_err(|e| e.to_string())?;

        let json_str = String::from_utf8_lossy(&output.stdout);
        let parsed: serde_json::Value = serde_json::from_str(&json_str).map_err(|e| e.to_string())?;

        let token_str = parsed
            .get(&remote_name)
            .and_then(|g| g.get("token"))
            .and_then(|t| t.as_str())
            .ok_or("No token found")?;

        let token_json: serde_json::Value =
            serde_json::from_str(token_str).map_err(|e| e.to_string())?;
            
        let access_token = token_json
            .get("access_token")
            .and_then(|a| a.as_str())
            .ok_or("No access_token found")?;

        let is_expired = if let Some(expiry_str) = token_json.get("expiry").and_then(|e| e.as_str()) {
            if let Ok(expiry) = chrono::DateTime::parse_from_rfc3339(expiry_str) {
                chrono::Utc::now() > expiry.with_timezone(&chrono::Utc) - chrono::Duration::minutes(5)
            } else {
                false
            }
        } else {
            false
        };

        if !is_expired {
            return Ok(access_token.to_string());
        }

        // Token is expired (or close to it), trigger a refresh
        let _ = Command::new(&rclone_bin)
            .args(["about", &format!("{}:", remote_name)])
            .output();
        
        // Wait a bit to ensure the config file is written
        tokio::time::sleep(tokio::time::Duration::from_millis(1500)).await;

        // Read the new token after refresh (we return it even if our strict 5-min check would fail, 
        // because rclone might know better or clock skew)
        if let Ok(new_output) = Command::new(&rclone_bin)
            .args(["config", "dump"])
            .output() {
            if let Ok(new_config_str) = String::from_utf8(new_output.stdout) {
                if let Ok(new_config) = serde_json::from_str::<serde_json::Value>(&new_config_str) {
                    if let Some(new_token_str) = new_config.get(&remote_name).and_then(|r| r.get("token")).and_then(|t| t.as_str()) {
                        if let Ok(new_token_json) = serde_json::from_str::<serde_json::Value>(new_token_str) {
                            if let Some(new_access_token) = new_token_json.get("access_token").and_then(|t| t.as_str()) {
                                return Ok(new_access_token.to_string());
                            }
                        }
                    }
                }
            }
        }
        
        return Err("Failed to get a valid token after refresh".to_string());
    }

    Err("Failed to get a valid token".to_string())
}

pub async fn get_folder_id(folder_name: &str) -> Result<Option<String>, String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();
    let query = format!(
        "'me' in owners and name = '{}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
        folder_name
    );
    let q_encoded = urlencoding::encode(&query);
    let url = format!(
        "https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)",
        q_encoded
    );

    let res = client
        .get(&url)
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let search_json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;
    if let Some(files) = search_json.get("files").and_then(|f| f.as_array()) {
        if let Some(first) = files.first() {
            if let Some(id) = first.get("id").and_then(|id| id.as_str()) {
                return Ok(Some(id.to_string()));
            }
        }
    }
    Ok(None)
}

pub async fn ensure_folder(folder_name: &str) -> Result<String, String> {
    if let Ok(Some(id)) = get_folder_id(folder_name).await {
        return Ok(id);
    }

    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();
    let body = serde_json::json!({
        "name": folder_name,
        "mimeType": "application/vnd.google-apps.folder"
    });
    let res = client
        .post("https://www.googleapis.com/drive/v3/files")
        .bearer_auth(&token)
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;
    if let Some(id) = json.get("id").and_then(|id| id.as_str()) {
        Ok(id.to_string())
    } else {
        Err(format!("Failed to create folder {}", folder_name))
    }
}

pub async fn get_my_profile() -> Result<UserProfile, String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();
    let res = client
        .get("https://www.googleapis.com/drive/v3/about?fields=user")
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    let json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;
    let user = json.get("user").ok_or("No user info")?;

    let gvault_id = get_folder_id("G-Vault").await?.unwrap_or_default();

    Ok(UserProfile {
        display_name: user
            .get("displayName")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string()),
        email_address: user
            .get("emailAddress")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string()),
        photo_link: user
            .get("photoLink")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string()),
        gvault_folder_id: Some(gvault_id),
    })
}

pub async fn share_folder(folder_id: &str, email: &str, role: &str) -> Result<(), String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();
    let url = format!(
        "https://www.googleapis.com/drive/v3/files/{}/permissions",
        folder_id
    );

    let body = serde_json::json!({
        "role": role,
        "type": "user",
        "emailAddress": email
    });

    let res = client
        .post(&url)
        .bearer_auth(&token)
        .json(&body)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if res.status().is_success() {
        Ok(())
    } else {
        let text = res.text().await.unwrap_or_default();
        Err(format!("Share error: {}", text))
    }
}

#[tauri::command]
pub async fn get_social_profile() -> Result<UserProfile, String> {
    get_my_profile().await
}

pub async fn upload_json_to_folder(folder_id: &str, filename: &str, json_content: &str) -> Result<(), String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();
    
    // 1. Check if file exists
    let query = format!("'{}' in parents and name = '{}' and trashed = false", folder_id, filename);
    let q_encoded = urlencoding::encode(&query);
    let url = format!("https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)", q_encoded);
    
    let res = client.get(&url).bearer_auth(&token).send().await.map_err(|e| e.to_string())?;
    let search_json: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;
    
    let existing_id = search_json.get("files")
        .and_then(|f| f.as_array())
        .and_then(|arr| arr.first())
        .and_then(|f| f.get("id"))
        .and_then(|id| id.as_str())
        .map(|s| s.to_string());
        
    if let Some(file_id) = existing_id {
        // PATCH existing file
        let patch_url = format!("https://www.googleapis.com/upload/drive/v3/files/{}?uploadType=media", file_id);
        let res = client.patch(&patch_url)
            .bearer_auth(&token)
            .header("Content-Type", "application/json")
            .body(json_content.to_string())
            .send()
            .await
            .map_err(|e| e.to_string())?;
            
        if !res.status().is_success() {
            return Err(format!("Failed to update {}: {}", filename, res.text().await.unwrap_or_default()));
        }
    } else {
        // POST new file
        let post_url = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
        let metadata = serde_json::json!({
            "name": filename,
            "parents": [folder_id]
        });
        let form = reqwest::multipart::Form::new()
            .part("metadata", reqwest::multipart::Part::text(serde_json::to_string(&metadata).unwrap())
                .mime_str("application/json").unwrap())
            .part("file", reqwest::multipart::Part::text(json_content.to_string())
                .mime_str("application/json").unwrap());
                
        let res = client.post(post_url)
            .bearer_auth(&token)
            .multipart(form)
            .send()
            .await
            .map_err(|e| e.to_string())?;
            
        if !res.status().is_success() {
            return Err(format!("Failed to create {}: {}", filename, res.text().await.unwrap_or_default()));
        }
    }
    
    Ok(())
}

#[tauri::command]
pub async fn send_friend_request(email: String) -> Result<(), String> {
    if crate::get_current_provider() != "google" {
        return Err("El envío automático por correo solo está disponible para Google Drive. En el futuro, usa la opción 'Añadir por Friend Code'.".to_string());
    }

    // 1. Ensure G-Vault-Social exists
    let social_id = ensure_folder("G-Vault-Social").await?;

    // 2. Get my profile and write it to G-Vault-Social/profile.json
    let profile = get_my_profile().await?;
    let profile_json = serde_json::to_string_pretty(&profile).map_err(|e| e.to_string())?;

    upload_json_to_folder(&social_id, "profile.json", &profile_json).await?;

    // 3. Share G-Vault-Social with the target email as a reader
    share_folder(&social_id, &email, "reader").await?;

    Ok(())
}

#[tauri::command]
pub async fn generate_friend_code() -> Result<String, String> {
    let rclone_bin = get_rclone_bin();
    let remote_name = crate::get_remote_name();
    let path = format!("{}:G-Vault", remote_name);
    
    let output = Command::new(&rclone_bin)
        .args(["link", &path])
        .output()
        .map_err(|e| e.to_string())?;
        
    if output.status.success() {
        let url = String::from_utf8_lossy(&output.stdout).trim().to_string();
        Ok(format!("LUDUS-CODE::{}", url))
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PendingRequest {
    pub email: String,
    pub name: String,
    pub picture: String,
    pub remote_social_id: String,
    pub library_id: String,
}

#[tauri::command]
pub async fn get_pending_requests() -> Result<Vec<PendingRequest>, String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();

    // Buscar todas las carpetas G-Vault-Social compartidas con nosotros
    let query = "sharedWithMe=true and name = 'G-Vault-Social' and mimeType = 'application/vnd.google-apps.folder' and trashed = false".to_string();
    let q_encoded = urlencoding::encode(&query);
    let url = format!(
        "https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)",
        q_encoded
    );

    let res = client
        .get(&url)
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !res.status().is_success() {
        return Ok(vec![]);
    }

    let search_json: serde_json::Value = res.json().await.unwrap_or_default();
    let mut tasks = vec![];

    if let Some(files) = search_json.get("files").and_then(|f| f.as_array()) {
        for file in files {
            if let Some(id) = file.get("id").and_then(|v| v.as_str()) {
                let id_str = id.to_string();
                let token_clone = token.clone();
                let client_clone = client.clone();
                
                tasks.push(tokio::spawn(async move {
                    let q2 = format!("'{}' in parents and name = 'profile.json' and trashed = false", id_str);
                    let q2_encoded = urlencoding::encode(&q2);
                    let url2 = format!("https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)", q2_encoded);
                    
                    if let Ok(res2) = client_clone.get(&url2).bearer_auth(&token_clone).send().await {
                        if let Ok(search_json2) = res2.json::<serde_json::Value>().await {
                            if let Some(files2) = search_json2.get("files").and_then(|f| f.as_array()) {
                                if let Some(profile_file) = files2.first() {
                                    if let Some(file_id) = profile_file.get("id").and_then(|v| v.as_str()) {
                                        let file_url = format!("https://www.googleapis.com/drive/v3/files/{}?alt=media", file_id);
                                        if let Ok(content_res) = client_clone.get(&file_url).bearer_auth(&token_clone).send().await {
                                            if let Ok(profile_data) = content_res.json::<UserProfile>().await {
                                                return Some(PendingRequest {
                                                    email: profile_data.email_address.unwrap_or_default(),
                                                    name: profile_data.display_name.unwrap_or_default(),
                                                    picture: profile_data.photo_link.unwrap_or_default(),
                                                    remote_social_id: id_str,
                                                    library_id: profile_data.gvault_folder_id.unwrap_or_default(),
                                                });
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
        }
    }

    let mut requests = vec![];
    for task in tasks {
        if let Ok(Some(req)) = task.await {
            requests.push(req);
        }
    }

    Ok(requests)
}

#[tauri::command]
pub async fn accept_friend(friend_email: String, _friend_library_id: String, remote_social_id: String) -> Result<(), String> {
    // 1. Compartir nuestra biblioteca principal con ellos
    let my_library_id = ensure_folder("G-Vault").await?;
    share_folder(&my_library_id, &friend_email, "reader").await?;

    // 2. Subir nuestro perfil a nuestra librería G-Vault para que el remitente
    //    pueda leer nuestro nombre/foto cuando detecte automáticamente la aceptación.
    let profile = get_my_profile().await?;
    let profile_json = serde_json::to_string_pretty(&profile).map_err(|e| e.to_string())?;
    upload_json_to_folder(&my_library_id, "profile.json", &profile_json).await?;

    // 3. Eliminar la solicitud pendiente (G-Vault-Social) de nuestro 'Shared with me'
    if !remote_social_id.is_empty() {
        if let Ok(token) = get_rclone_access_token().await {
            let client = reqwest::Client::new();
            let url = format!("https://www.googleapis.com/drive/v3/files/{}", remote_social_id);
            let _ = client.delete(&url).bearer_auth(&token).send().await;
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn reject_friend(email: String, remote_social_id: String) -> Result<(), String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();

    // Eliminar nuestro acceso a la carpeta compartida por la otra persona (lo quita de Shared with me)
    if !remote_social_id.is_empty() {
        let url = format!("https://www.googleapis.com/drive/v3/files/{}", remote_social_id);
        let _ = client.delete(&url).bearer_auth(&token).send().await;
    }
    
    // Y opcionalmente podemos añadir su email a bloqueados para que no vuelva a aparecer pronto
    if let Ok(mut blocked) = fetch_blocked_users().await.and_then(|s| serde_json::from_str::<Vec<serde_json::Value>>(&s).map_err(|e| e.to_string())) {
        let exists = blocked.iter().any(|v| v.get("email").and_then(|e| e.as_str()) == Some(&email));
        if !exists {
            blocked.push(serde_json::json!({"email": email, "name": "Rechazado"}));
            let _ = sync_blocked_users(serde_json::to_string(&blocked).unwrap_or_default()).await;
        }
    }
    
    Ok(())
}

/// Escanea carpetas "G-Vault" compartidas con nosotros (no propias) que contengan
/// un profile.json — esas son personas que aceptaron nuestra solicitud de amistad.
#[tauri::command]
pub async fn get_accepted_friends() -> Result<Vec<PendingRequest>, String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();

    let query = "sharedWithMe=true and name = 'G-Vault' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
    let q_encoded = urlencoding::encode(query);
    let url = format!(
        "https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)",
        q_encoded
    );

    let res = client.get(&url).bearer_auth(&token).send().await.map_err(|e| e.to_string())?;
    if !res.status().is_success() { return Ok(vec![]); }

    let search_json: serde_json::Value = res.json().await.unwrap_or_default();
    let mut tasks = vec![];

    if let Some(files) = search_json.get("files").and_then(|f| f.as_array()) {
        for file in files {
            if let Some(id) = file.get("id").and_then(|v| v.as_str()) {
                let folder_id = id.to_string();
                let token_clone = token.clone();
                let client_clone = client.clone();

                tasks.push(tokio::spawn(async move {
                    let q2 = format!("'{}' in parents and name = 'profile.json' and trashed = false", folder_id);
                    let q2_encoded = urlencoding::encode(&q2);
                    let url2 = format!("https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)", q2_encoded);

                    if let Ok(res2) = client_clone.get(&url2).bearer_auth(&token_clone).send().await {
                        if let Ok(json2) = res2.json::<serde_json::Value>().await {
                            if let Some(pf) = json2.get("files").and_then(|f| f.as_array()).and_then(|a| a.first()) {
                                if let Some(file_id) = pf.get("id").and_then(|v| v.as_str()) {
                                    let dl_url = format!("https://www.googleapis.com/drive/v3/files/{}?alt=media", file_id);
                                    if let Ok(cr) = client_clone.get(&dl_url).bearer_auth(&token_clone).send().await {
                                        if let Ok(profile_data) = cr.json::<UserProfile>().await {
                                            return Some(PendingRequest {
                                                email: profile_data.email_address.unwrap_or_default(),
                                                name: profile_data.display_name.unwrap_or_default(),
                                                picture: profile_data.photo_link.unwrap_or_default(),
                                                remote_social_id: folder_id,
                                                library_id: profile_data.gvault_folder_id.unwrap_or_default(),
                                            });
                                        }
                                    }
                                }
                            }
                        }
                    }
                    None
                }));
            }
        }
    }

    let mut result = vec![];
    for task in tasks {
        if let Ok(Some(r)) = task.await { result.push(r); }
    }
    Ok(result)
}

#[tauri::command]
pub async fn fetch_friends() -> Result<String, String> {
    if let Ok(Some(gvault_id)) = get_folder_id("G-Vault").await {
        if let Ok(token) = get_rclone_access_token().await {
            let client = reqwest::Client::new();
            
            let query = format!("'{}' in parents and name = 'friends.json' and trashed = false", gvault_id);
            let q_encoded = urlencoding::encode(&query);
            let url = format!("https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)", q_encoded);
            
            if let Ok(res) = client.get(&url).bearer_auth(&token).send().await {
                if let Ok(search_json) = res.json::<serde_json::Value>().await {
                    if let Some(files) = search_json.get("files").and_then(|f| f.as_array()) {
                        if let Some(first) = files.first() {
                            if let Some(file_id) = first.get("id").and_then(|v| v.as_str()) {
                                let file_url = format!("https://www.googleapis.com/drive/v3/files/{}?alt=media", file_id);
                                if let Ok(content_res) = client.get(&file_url).bearer_auth(&token).send().await {
                                    if content_res.status().is_success() {
                                        if let Ok(text) = content_res.text().await {
                                            return Ok(text);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    Ok("[]".to_string())
}

#[tauri::command]
pub async fn sync_friends(friends_json: String) -> Result<(), String> {
    // Deduplicar por email antes de subir a la nube
    let mut friends: Vec<serde_json::Value> = serde_json::from_str(&friends_json)
        .map_err(|e| e.to_string())?;
    let mut seen = std::collections::HashSet::new();
    friends.retain(|f| {
        if let Some(email) = f.get("email").and_then(|e| e.as_str()) {
            seen.insert(email.to_string())
        } else {
            true
        }
    });
    let deduped_json = serde_json::to_string(&friends).map_err(|e| e.to_string())?;
    let gvault_id = ensure_folder("G-Vault").await?;
    upload_json_to_folder(&gvault_id, "friends.json", &deduped_json).await?;
    Ok(())
}
pub async fn unshare_folder(folder_id: &str, email: &str) -> Result<(), String> {
    let token = get_rclone_access_token().await?;
    let client = reqwest::Client::new();
    
    // 1. Get permissions
    let get_url = format!(
        "https://www.googleapis.com/drive/v3/files/{}/permissions?fields=permissions(id,emailAddress)",
        folder_id
    );

    let get_res = client
        .get(&get_url)
        .bearer_auth(&token)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !get_res.status().is_success() {
        return Err(format!("Failed to get permissions: {}", get_res.text().await.unwrap_or_default()));
    }

    let permissions_json: serde_json::Value = get_res.json().await.map_err(|e| e.to_string())?;
    
    let mut permission_id_to_delete = None;
    if let Some(permissions) = permissions_json.get("permissions").and_then(|p| p.as_array()) {
        for p in permissions {
            if let Some(p_email) = p.get("emailAddress").and_then(|e| e.as_str()) {
                if p_email.eq_ignore_ascii_case(email) {
                    permission_id_to_delete = p.get("id").and_then(|id| id.as_str()).map(|s| s.to_string());
                    break;
                }
            }
        }
    }

    // 2. Delete permission if found
    if let Some(perm_id) = permission_id_to_delete {
        let delete_url = format!(
            "https://www.googleapis.com/drive/v3/files/{}/permissions/{}",
            folder_id, perm_id
        );
        let del_res = client
            .delete(&delete_url)
            .bearer_auth(&token)
            .send()
            .await
            .map_err(|e| e.to_string())?;
        
        if !del_res.status().is_success() {
            return Err(format!("Failed to delete permission: {}", del_res.text().await.unwrap_or_default()));
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn remove_friend_access(friend_email: String) -> Result<(), String> {
    // Revoke access to our main library
    if let Ok(my_library_id) = ensure_folder("G-Vault").await {
        let _ = unshare_folder(&my_library_id, &friend_email).await;
    }
    
    // Revoke access to our social folder
    if let Ok(social_id) = ensure_folder("G-Vault-Social").await {
        let _ = unshare_folder(&social_id, &friend_email).await;
    }

    Ok(())
}

#[tauri::command]
pub async fn fetch_blocked_users() -> Result<String, String> {
    if let Ok(Some(gvault_id)) = get_folder_id("G-Vault").await {
        if let Ok(token) = get_rclone_access_token().await {
            let client = reqwest::Client::new();
            
            let query = format!("'{}' in parents and name = 'blocked_users.json' and trashed = false", gvault_id);
            let q_encoded = urlencoding::encode(&query);
            let url = format!("https://www.googleapis.com/drive/v3/files?q={}&fields=files(id)", q_encoded);
            
            if let Ok(res) = client.get(&url).bearer_auth(&token).send().await {
                if let Ok(search_json) = res.json::<serde_json::Value>().await {
                    if let Some(files) = search_json.get("files").and_then(|f| f.as_array()) {
                        if let Some(first) = files.first() {
                            if let Some(file_id) = first.get("id").and_then(|v| v.as_str()) {
                                let file_url = format!("https://www.googleapis.com/drive/v3/files/{}?alt=media", file_id);
                                if let Ok(content_res) = client.get(&file_url).bearer_auth(&token).send().await {
                                    if content_res.status().is_success() {
                                        if let Ok(text) = content_res.text().await {
                                            return Ok(text);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    Ok("[]".to_string())
}

#[tauri::command]
pub async fn sync_blocked_users(blocked_json: String) -> Result<(), String> {
    let blocked: Vec<serde_json::Value> = serde_json::from_str(&blocked_json)
        .map_err(|e| e.to_string())?;

    let valid_json = serde_json::to_string(&blocked).map_err(|e| e.to_string())?;
    let gvault_id = ensure_folder("G-Vault").await?;
    upload_json_to_folder(&gvault_id, "blocked_users.json", &valid_json).await?;

    Ok(())
}

