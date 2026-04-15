mod db;
mod collector;
mod ws_server;

use std::sync::Arc;
use std::path::PathBuf;
use tokio::sync::Mutex;
use chrono::Local;

#[tokio::main]
async fn main() {
    println!("╔══════════════════════════════╗");
    println!("║      lo-OS Daemon v{}      ║", env!("CARGO_PKG_VERSION"));
    println!("╚══════════════════════════════╝");

    // 数据库路径
    let data_dir = dirs_data_dir().join("lo-os");
    std::fs::create_dir_all(&data_dir).expect("无法创建数据目录");
    let db_path = data_dir.join("lo-os.db");
    println!("[db] 路径: {}", db_path.display());

    let database = db::Database::open(&db_path).expect("无法打开数据库");
    let db = Arc::new(Mutex::new(database));

    // 启动数据采集循环
    let db_collect = db.clone();
    tokio::spawn(async move {
        collection_loop(db_collect).await;
    });

    // 启动 WebSocket 服务
    ws_server::start_ws_server(db).await;
}

/// 数据采集循环 — 每 30 秒采集一次
async fn collection_loop(db: Arc<Mutex<db::Database>>) {
    let collector = collector::Collector::new();
    println!("[collector] 启动 · 设备: {} · 间隔: 30s", collector.device_id());

    loop {
        let snapshot = collector.snapshot();
        let now = Local::now();
        let id = uuid::Uuid::new_v4().to_string();

        // 存入原始事件
        {
            let db = db.lock().await;
            if let Err(e) = db.insert_raw_event(
                &id,
                collector.device_id(),
                "snapshot",
                now.timestamp_millis(),
                &snapshot.to_string(),
            ) {
                eprintln!("[collector] 写入失败: {}", e);
            }
        }

        // 判断是否需要生成时间线事件
        if let Some(window) = snapshot["active_window"].as_object() {
            let app = window.get("app").and_then(|v| v.as_str()).unwrap_or("");
            let title = window.get("title").and_then(|v| v.as_str()).unwrap_or("");
            if !app.is_empty() {
                let display = if title.is_empty() {
                    format!("{} 活跃", app)
                } else {
                    format!("{} · {}", app, truncate(title, 30))
                };
                println!("[collector] {} | {}", now.format("%H:%M:%S"), display);
            }
        }

        tokio::time::sleep(tokio::time::Duration::from_secs(30)).await;
    }
}

fn truncate(s: &str, max: usize) -> String {
    if s.chars().count() <= max { s.to_string() }
    else { s.chars().take(max).collect::<String>() + "..." }
}

fn dirs_data_dir() -> PathBuf {
    #[cfg(target_os = "macos")]
    {
        let home = std::env::var("HOME").unwrap_or_else(|_| "/tmp".to_string());
        PathBuf::from(home).join("Library").join("Application Support")
    }
    #[cfg(target_os = "linux")]
    {
        let home = std::env::var("HOME").unwrap_or_else(|_| "/tmp".to_string());
        PathBuf::from(home).join(".local").join("share")
    }
    #[cfg(target_os = "windows")]
    {
        let appdata = std::env::var("APPDATA").unwrap_or_else(|_| "C:\\".to_string());
        PathBuf::from(appdata)
    }
    #[cfg(not(any(target_os = "macos", target_os = "linux", target_os = "windows")))]
    {
        PathBuf::from("/tmp")
    }
}
