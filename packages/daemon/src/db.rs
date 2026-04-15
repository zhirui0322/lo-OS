use rusqlite::{Connection, params, Result};
use std::path::Path;

pub struct Database {
    conn: Connection,
}

impl Database {
    pub fn open(path: &Path) -> Result<Self> {
        let conn = Connection::open(path)?;
        let db = Database { conn };
        db.create_tables()?;
        Ok(db)
    }

    fn create_tables(&self) -> Result<()> {
        self.conn.execute_batch("
            CREATE TABLE IF NOT EXISTS raw_events (
                id TEXT PRIMARY KEY,
                device_id TEXT NOT NULL,
                event_type TEXT NOT NULL,
                timestamp INTEGER NOT NULL,
                data TEXT NOT NULL,
                synced INTEGER DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS timeline (
                id TEXT PRIMARY KEY,
                start_time INTEGER NOT NULL,
                end_time INTEGER,
                title TEXT,
                subtitle TEXT,
                confidence REAL DEFAULT 0,
                source TEXT DEFAULT 'sensor',
                dot_color TEXT DEFAULT '#7a9e7e',
                tag TEXT DEFAULT 'sensor',
                tag_text TEXT DEFAULT '传感器',
                location_id TEXT
            );

            CREATE TABLE IF NOT EXISTS locations (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                icon TEXT DEFAULT '📍',
                x REAL DEFAULT 0.5,
                y REAL DEFAULT 0.5,
                lat REAL,
                lng REAL,
                geofence_radius INTEGER DEFAULT 50,
                wifi_fingerprints TEXT DEFAULT '[]',
                user_sentiment TEXT DEFAULT '{}',
                stats TEXT DEFAULT '{}',
                marker_type TEXT DEFAULT 'poi',
                created_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_timeline_time ON timeline(start_time);
            CREATE INDEX IF NOT EXISTS idx_raw_events_time ON raw_events(timestamp);
        ")?;
        Ok(())
    }

    pub fn insert_raw_event(&self, id: &str, device_id: &str, event_type: &str, timestamp: i64, data: &str) -> Result<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO raw_events (id, device_id, event_type, timestamp, data) VALUES (?1, ?2, ?3, ?4, ?5)",
            params![id, device_id, event_type, timestamp, data],
        )?;
        Ok(())
    }

    pub fn insert_timeline_event(&self, id: &str, start_time: i64, title: &str, subtitle: &str, confidence: f64, source: &str, tag: &str, tag_text: &str) -> Result<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO timeline (id, start_time, title, subtitle, confidence, source, tag, tag_text) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![id, start_time, title, subtitle, confidence, source, tag, tag_text],
        )?;
        Ok(())
    }

    pub fn get_today_events(&self) -> Result<Vec<serde_json::Value>> {
        let today_start = chrono::Local::now().date_naive().and_hms_opt(0, 0, 0).unwrap();
        let ts = today_start.and_utc().timestamp_millis();

        let mut stmt = self.conn.prepare(
            "SELECT id, start_time, title, subtitle, confidence, source, tag, tag_text, location_id FROM timeline WHERE start_time >= ?1 ORDER BY start_time ASC"
        )?;

        let rows = stmt.query_map(params![ts], |row| {
            Ok(serde_json::json!({
                "id": row.get::<_, String>(0)?,
                "start_time": row.get::<_, i64>(1)?,
                "title": row.get::<_, String>(2).unwrap_or_default(),
                "subtitle": row.get::<_, String>(3).unwrap_or_default(),
                "confidence": row.get::<_, f64>(4).unwrap_or(0.0),
                "source": row.get::<_, String>(5).unwrap_or_default(),
                "tag": row.get::<_, String>(6).unwrap_or_default(),
                "tag_text": row.get::<_, String>(7).unwrap_or_default(),
                "location_id": row.get::<_, Option<String>>(8).unwrap_or(None),
            }))
        })?;

        let mut events = Vec::new();
        for row in rows {
            events.push(row?);
        }
        Ok(events)
    }
}
