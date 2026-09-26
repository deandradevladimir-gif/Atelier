import sys

with open("src-tauri/src/lib.rs", "r") as f:
    content = f.read()

start_sig = "async fn run_emulator_game("
end_sig = "fn get_wineserver_pids("

start_idx = content.find(start_sig)
end_idx = content.find(end_sig)

if start_idx == -1 or end_idx == -1:
    print("Signatures not found!")
    sys.exit(1)

# Find the #[tauri::command] before start_idx
cmd_idx = content.rfind("#[tauri::command]", 0, start_idx)

new_func = """#[tauri::command]
async fn run_emulator_game(
    app: AppHandle,
    install_dir: String,
    game_id: String,
    platform: String,
    executable_path: String,
) -> Result<(), String> {
    // 1. Determine if we have a custom emulator profile
    let mut custom_profile = None;
    if let Ok(profiles) = get_local_emulators() {
        if let Some(profile) = profiles.into_iter().find(|p| p.id == platform || p.platform == platform) {
            custom_profile = Some(profile);
        }
    }

    let mut emu_path = String::new();
    
    if let Some(ref profile) = custom_profile {
        emu_path = profile.executable_path.clone();
        if !std::path::Path::new(&emu_path).exists() {
            return Err(format!("El ejecutable del emulador personalizado no existe: {}", emu_path));
        }
    } else {
        // Fallback to auto-download/system
        emu_path = ensure_emulator_installed(&app, &platform).await?;
    }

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
    let mut cmd;
    if let Some(profile) = custom_profile {
        if profile.requires_wine {
            cmd = std::process::Command::new("wine");
            cmd.arg(&emu_path);
        } else {
            cmd = std::process::Command::new(&emu_path);
        }
        
        if !executable_path.is_empty() {
            let cli_args = profile.cli_arguments.replace("%ROM%", &rom_path);
            let args: Vec<&str> = cli_args.split_whitespace().collect();
            cmd.args(args);
        }
    } else {
        cmd = std::process::Command::new(&emu_path);
        if !executable_path.is_empty() {
            if emu_path.to_lowercase().contains("pcsx2") {
                cmd.args(["-fullscreen", "-slowboot", "-batch"]);
            } else if emu_path.to_lowercase().contains("yuzu") || emu_path.to_lowercase().contains("ryujinx") || emu_path.to_lowercase().contains("eden") {
                cmd.arg("-f");
            }
            cmd.arg(&rom_path);
        }
    }

    let child = cmd.spawn().map_err(|e| format!("Error iniciando emulador: {}", e))?;
    let child_pid = child.id();
    if let Ok(mut map) = get_pids().lock() {
        map.insert(game_id.clone(), child_pid);
    }

    Ok(())
}

"""

new_content = content[:cmd_idx] + new_func + content[end_idx:]

with open("src-tauri/src/lib.rs", "w") as f:
    f.write(new_content)

print("Patched!")
