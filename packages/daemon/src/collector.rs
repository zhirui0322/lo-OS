use std::process::Command;
use chrono::Local;
use serde_json::json;

/// macOS 数据采集器
pub struct Collector {
    device_id: String,
}

impl Collector {
    pub fn new() -> Self {
        let hostname = hostname::get()
            .map(|h| h.to_string_lossy().to_string())
            .unwrap_or_else(|_| "unknown".to_string());
        Collector { device_id: hostname }
    }

    pub fn device_id(&self) -> &str {
        &self.device_id
    }

    /// 获取当前活跃窗口标题 + 应用名 (macOS)
    pub fn get_active_window(&self) -> Option<(String, String)> {
        let script = r#"
            tell application "System Events"
                set frontApp to name of first application process whose frontmost is true
                set frontAppName to frontApp
            end tell
            tell application frontAppName
                try
                    set windowTitle to name of front window
                on error
                    set windowTitle to ""
                end try
            end tell
            return frontAppName & "|" & windowTitle
        "#;

        let output = Command::new("osascript")
            .arg("-e")
            .arg(script)
            .output()
            .ok()?;

        let result = String::from_utf8_lossy(&output.stdout).trim().to_string();
        let parts: Vec<&str> = result.splitn(2, '|').collect();
        if parts.len() == 2 {
            Some((parts[0].to_string(), parts[1].to_string()))
        } else {
            Some((result, String::new()))
        }
    }

    /// 获取屏幕亮灭状态 (macOS)
    pub fn is_screen_on(&self) -> bool {
        let output = Command::new("ioreg")
            .args(["-r", "-c", "AppleBacklightDisplay"])
            .output()
            .ok();

        match output {
            Some(o) => {
                let s = String::from_utf8_lossy(&o.stdout);
                // 如果有显示器信息，屏幕亮着
                s.contains("AppleBacklightDisplay")
            }
            None => true,
        }
    }

    /// 采集一次完整快照
    pub fn snapshot(&self) -> serde_json::Value {
        let now = Local::now();
        let window = self.get_active_window();
        let screen_on = self.is_screen_on();

        json!({
            "timestamp": now.timestamp_millis(),
            "device_id": self.device_id,
            "screen_on": screen_on,
            "active_window": window.as_ref().map(|(app, title)| json!({
                "app": app,
                "title": title,
            })),
        })
    }
}

// hostname crate inline (avoid extra dependency)
mod hostname {
    use std::ffi::OsString;
    use std::io;

    pub fn get() -> io::Result<OsString> {
        #[cfg(unix)]
        {
            let mut buf = vec![0u8; 256];
            let ret = unsafe { libc::gethostname(buf.as_mut_ptr() as *mut libc::c_char, buf.len()) };
            if ret != 0 {
                return Err(io::Error::last_os_error());
            }
            let len = buf.iter().position(|&b| b == 0).unwrap_or(buf.len());
            Ok(OsString::from(String::from_utf8_lossy(&buf[..len]).to_string()))
        }
        #[cfg(not(unix))]
        {
            Ok(OsString::from("unknown"))
        }
    }
}
