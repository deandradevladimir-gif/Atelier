use std::process::Command;

fn main() {
    let home = std::env::var("HOME").unwrap_or_default();
    let dir = format!("{}/.config/ludus", home);
    let path = format!("{}/master_key.txt", dir);
    let key = std::fs::read_to_string(&path).unwrap().trim().to_string();
    
    let easytier_path = format!("{}/.local/bin/easytier-core", dir);
    
    let mut child = Command::new(&easytier_path)
        .arg("--network-name").arg(&key)
        .arg("--network-secret").arg(&key)
        .arg("--ipv4").arg("10.42.0.1")
        .arg("--listeners").arg("udp://0.0.0.0:11080")
        .spawn()
        .unwrap();
        
    let status = child.wait().unwrap();
    println!("Exit status: {}", status);
}
