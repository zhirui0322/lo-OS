use std::sync::Arc;
use tokio::sync::Mutex;
use tokio::net::TcpListener;
use tokio_tungstenite::accept_async;
use futures_util::{StreamExt, SinkExt};
use serde_json::{json, Value};
use crate::db::Database;

/// WebSocket + JSON-RPC 服务器
/// PWA 通过 localhost:9210 连接
pub async fn start_ws_server(db: Arc<Mutex<Database>>) {
    let listener = TcpListener::bind("127.0.0.1:9210").await.expect("Failed to bind port 9210");
    println!("[ws] 监听 ws://127.0.0.1:9210");

    while let Ok((stream, addr)) = listener.accept().await {
        let db = db.clone();
        tokio::spawn(async move {
            println!("[ws] 连接: {}", addr);
            let ws_stream = match accept_async(stream).await {
                Ok(ws) => ws,
                Err(e) => { eprintln!("[ws] 握手失败: {}", e); return; }
            };

            let (mut sink, mut source) = ws_stream.split();

            // 发送欢迎消息
            let welcome = json!({
                "type": "connected",
                "daemon_version": env!("CARGO_PKG_VERSION"),
            });
            let _ = sink.send(tokio_tungstenite::tungstenite::Message::Text(welcome.to_string())).await;

            while let Some(msg) = source.next().await {
                match msg {
                    Ok(tokio_tungstenite::tungstenite::Message::Text(text)) => {
                        let response = handle_rpc(&db, &text).await;
                        let _ = sink.send(tokio_tungstenite::tungstenite::Message::Text(response.to_string())).await;
                    }
                    Ok(tokio_tungstenite::tungstenite::Message::Close(_)) => break,
                    Err(e) => { eprintln!("[ws] 错误: {}", e); break; }
                    _ => {}
                }
            }

            println!("[ws] 断开: {}", addr);
        });
    }
}

async fn handle_rpc(db: &Arc<Mutex<Database>>, text: &str) -> Value {
    let req: Value = match serde_json::from_str(text) {
        Ok(v) => v,
        Err(_) => return json!({ "error": "invalid json" }),
    };

    let method = req["method"].as_str().unwrap_or("");
    let id = req.get("id").cloned().unwrap_or(Value::Null);

    let result = match method {
        "ping" => json!({ "pong": true }),

        "get_today_events" => {
            let db = db.lock().await;
            match db.get_today_events() {
                Ok(events) => json!({ "events": events }),
                Err(e) => json!({ "error": e.to_string() }),
            }
        }

        "get_snapshot" => {
            let collector = crate::collector::Collector::new();
            collector.snapshot()
        }

        "insert_event" => {
            let params = &req["params"];
            let db = db.lock().await;
            let id_str = uuid::Uuid::new_v4().to_string();
            let ts = chrono::Local::now().timestamp_millis();
            match db.insert_timeline_event(
                &id_str, ts,
                params["title"].as_str().unwrap_or(""),
                params["subtitle"].as_str().unwrap_or(""),
                params["confidence"].as_f64().unwrap_or(0.0),
                params["source"].as_str().unwrap_or("sensor"),
                params["tag"].as_str().unwrap_or("sensor"),
                params["tag_text"].as_str().unwrap_or("传感器"),
            ) {
                Ok(_) => json!({ "ok": true, "id": id_str }),
                Err(e) => json!({ "error": e.to_string() }),
            }
        }

        _ => json!({ "error": format!("unknown method: {}", method) }),
    };

    json!({
        "jsonrpc": "2.0",
        "id": id,
        "result": result,
    })
}
