import initSqlJs, { type Database } from 'sql.js';

let db: Database | null = null;

export async function initDB(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs({
    locateFile: () => '/sql-wasm.wasm'
  });

  // Try to load from localStorage
  const saved = localStorage.getItem('lo-os-db');
  if (saved) {
    const buf = Uint8Array.from(atob(saved), c => c.charCodeAt(0));
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
    createTables(db);
  }

  return db;
}

export function getDB(): Database {
  if (!db) throw new Error('DB not initialized');
  return db;
}

export function saveDB() {
  if (!db) return;
  const data = db.export();
  const base64 = btoa(String.fromCharCode(...data));
  localStorage.setItem('lo-os-db', base64);
}

function createTables(db: Database) {
  db.run(`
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

    CREATE TABLE IF NOT EXISTS timeline (
      id TEXT PRIMARY KEY,
      start_time INTEGER NOT NULL,
      end_time INTEGER,
      state_space TEXT,
      state_action TEXT,
      state_plan TEXT,
      state_energy TEXT,
      confidence REAL DEFAULT 0,
      source TEXT DEFAULT 'sensor',
      location_id TEXT,
      title TEXT,
      subtitle TEXT,
      dot_color TEXT DEFAULT '#7a9e7e',
      tag TEXT DEFAULT 'sensor',
      tag_text TEXT DEFAULT '传感器',
      FOREIGN KEY (location_id) REFERENCES locations(id)
    );

    CREATE TABLE IF NOT EXISTS memories (
      id TEXT PRIMARY KEY,
      location_id TEXT,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      icon TEXT DEFAULT '📝',
      scene_object TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (location_id) REFERENCES locations(id)
    );

    CREATE TABLE IF NOT EXISTS intents (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      decay_type TEXT DEFAULT 'permanent',
      weight REAL DEFAULT 1.0,
      expires_at INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS relationships (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      avatar TEXT DEFAULT '👤',
      relationship_type TEXT,
      intimacy_level REAL DEFAULT 0.5,
      birthday TEXT,
      notes TEXT DEFAULT '{}',
      last_interaction INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      detail TEXT,
      progress REAL DEFAULT 0,
      color TEXT DEFAULT '#c49a3c',
      source TEXT DEFAULT 'user_set',
      expires_at INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      source TEXT,
      decay_type TEXT DEFAULT 'permanent',
      weight REAL DEFAULT 1.0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      interaction_level TEXT DEFAULT 'L4',
      user_response TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emotion_anchors (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      location TEXT,
      weather TEXT,
      activity TEXT,
      duration INTEGER DEFAULT 0,
      physiological TEXT DEFAULT '{}'
    );
  `);
}

// ---- Helpers ----
function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function now(): number {
  return Date.now();
}

// ---- Location Repo ----
export const locationRepo = {
  getAll() {
    const rows = getDB().exec('SELECT * FROM locations ORDER BY created_at DESC');
    if (!rows.length) return [];
    return rows[0].values.map(r => rowToLocation(rows[0].columns, r));
  },

  getById(id: string) {
    const rows = getDB().exec('SELECT * FROM locations WHERE id = ?', [id]);
    if (!rows.length || !rows[0].values.length) return null;
    return rowToLocation(rows[0].columns, rows[0].values[0]);
  },

  create(data: { name: string; icon?: string; x: number; y: number; markerType?: string }) {
    const id = uid();
    getDB().run(
      'INSERT INTO locations (id, name, icon, x, y, marker_type, created_at) VALUES (?,?,?,?,?,?,?)',
      [id, data.name, data.icon || '📍', data.x, data.y, data.markerType || 'poi', now()]
    );
    saveDB();
    return id;
  },

  update(id: string, data: Partial<{ name: string; icon: string; x: number; y: number; userSentiment: string }>) {
    const sets: string[] = [];
    const vals: any[] = [];
    if (data.name !== undefined) { sets.push('name=?'); vals.push(data.name); }
    if (data.icon !== undefined) { sets.push('icon=?'); vals.push(data.icon); }
    if (data.x !== undefined) { sets.push('x=?'); vals.push(data.x); }
    if (data.y !== undefined) { sets.push('y=?'); vals.push(data.y); }
    if (data.userSentiment !== undefined) { sets.push('user_sentiment=?'); vals.push(data.userSentiment); }
    if (sets.length === 0) return;
    vals.push(id);
    getDB().run(`UPDATE locations SET ${sets.join(',')} WHERE id=?`, vals);
    saveDB();
  },

  delete(id: string) {
    getDB().run('DELETE FROM locations WHERE id=?', [id]);
    saveDB();
  }
};

function rowToLocation(cols: string[], vals: any[]) {
  const o: any = {};
  cols.forEach((c, i) => o[c] = vals[i]);
  return {
    id: o.id as string,
    name: o.name as string,
    icon: o.icon as string,
    x: o.x as number,
    y: o.y as number,
    lat: o.lat as number | null,
    lng: o.lng as number | null,
    geofenceRadius: o.geofence_radius as number,
    wifiFingerprints: JSON.parse(o.wifi_fingerprints || '[]'),
    userSentiment: JSON.parse(o.user_sentiment || '{}'),
    stats: JSON.parse(o.stats || '{}'),
    markerType: o.marker_type as string,
    createdAt: o.created_at as number,
  };
}

// ---- Timeline Repo ----
export const timelineRepo = {
  getByDate(date: Date) {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setHours(23, 59, 59, 999);
    const rows = getDB().exec(
      'SELECT * FROM timeline WHERE start_time >= ? AND start_time <= ? ORDER BY start_time ASC',
      [start.getTime(), end.getTime()]
    );
    if (!rows.length) return [];
    return rows[0].values.map(r => rowToObj(rows[0].columns, r));
  },

  getToday() {
    return this.getByDate(new Date());
  },

  getByLocation(locationId: string) {
    const rows = getDB().exec(
      'SELECT * FROM timeline WHERE location_id = ? ORDER BY start_time DESC LIMIT 30',
      [locationId]
    );
    if (!rows.length) return [];
    return rows[0].values.map(r => rowToObj(rows[0].columns, r));
  },

  add(data: { title: string; subtitle?: string; confidence: number; source: string; dotColor?: string; tag?: string; tagText?: string; locationId?: string; startTime?: number }) {
    const id = uid();
    getDB().run(
      `INSERT INTO timeline (id, start_time, title, subtitle, confidence, source, dot_color, tag, tag_text, location_id)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, data.startTime || now(), data.title, data.subtitle || '', data.confidence, data.source,
       data.dotColor || '#7a9e7e', data.tag || 'sensor', data.tagText || '传感器', data.locationId || null]
    );
    saveDB();
    return id;
  },

  count() {
    const r = getDB().exec('SELECT COUNT(*) FROM timeline');
    return (r[0]?.values[0]?.[0] as number) || 0;
  }
};

function rowToObj(cols: string[], vals: any[]) {
  const o: any = {};
  cols.forEach((c, i) => o[c] = vals[i]);
  return o;
}

// ---- Seed Mock Data ----
export function seedMockData() {
  const db = getDB();
  const count = db.exec('SELECT COUNT(*) FROM locations');
  if (count[0]?.values[0]?.[0] as number > 0) return; // already seeded

  // Locations
  const locs = [
    { name: '宿舍 5 栋', icon: '🏠', x: 0.15, y: 0.62, type: 'home' },
    { name: '教学楼 B · 203', icon: '🏫', x: 0.6, y: 0.15, type: 'school' },
    { name: '教学楼 A · 101', icon: '🏫', x: 0.46, y: 0.12, type: 'school' },
    { name: '食堂', icon: '🍜', x: 0.48, y: 0.4, type: 'food' },
    { name: '图书馆 2F', icon: '📚', x: 0.8, y: 0.39, type: 'poi' },
    { name: '北门', icon: '🚪', x: 0.75, y: 0.71, type: 'poi' },
  ];

  locs.forEach(l => {
    db.run(
      'INSERT INTO locations (id, name, icon, x, y, marker_type, created_at) VALUES (?,?,?,?,?,?,?)',
      [uid(), l.name, l.icon, l.x, l.y, l.type, now() - Math.random() * 86400000 * 30]
    );
  });

  // Goals
  const goals = [
    { title: '高数不能挂', detail: '自己说的 · 期末 6/20', progress: 0.4, color: '#c4735b' },
    { title: '算法作业', detail: '4/16 截止 · 已完成约 60%', progress: 0.6, color: '#c49a3c' },
    { title: '给小李买生日礼物', detail: '4/16 前 · 还没买', progress: 0, color: '#8b6e8a' },
  ];
  goals.forEach(g => {
    db.run(
      'INSERT INTO goals (id, title, detail, progress, color, created_at) VALUES (?,?,?,?,?,?)',
      [uid(), g.title, g.detail, g.progress, g.color, now()]
    );
  });

  // Relationships
  const rels = [
    { name: '小李', avatar: '🧑', type: '好友 · 室友', intimacy: 0.9, birthday: '04-16' },
    { name: '张老师', avatar: '👨‍🏫', type: '数据结构课', intimacy: 0.4 },
    { name: '王同学', avatar: '👩', type: '同班', intimacy: 0.5 },
  ];
  rels.forEach(r => {
    db.run(
      'INSERT INTO relationships (id, name, avatar, relationship_type, intimacy_level, birthday, created_at) VALUES (?,?,?,?,?,?,?)',
      [uid(), r.name, r.avatar, r.type, r.intimacy, r.birthday || null, now()]
    );
  });

  // Habits
  const habits = [
    { text: '数据结构课有时不想去', src: '对话沉淀 · 4/11' },
    { text: '午饭经常点外卖', src: '行为统计' },
    { text: '晚上 11 点后还在用手机', src: '屏幕记录' },
    { text: '周三晚想吃烧烤', src: '对话 · 4/12' },
    { text: '周末喜欢睡懒觉', src: '行为统计' },
  ];
  habits.forEach(h => {
    db.run(
      'INSERT INTO habits (id, text, source, created_at) VALUES (?,?,?,?)',
      [uid(), h.text, h.src, now()]
    );
  });

  // 获取地点 IDs
  const locRows = db.exec('SELECT id, name FROM locations');
  const locMap: Record<string, string> = {};
  if (locRows.length) {
    locRows[0].values.forEach((r: any) => { locMap[r[1]] = r[0]; });
  }

  // 今日事件 mock
  const today = new Date();
  function t(h: number, m: number) { const d = new Date(today); d.setHours(h, m, 0, 0); return d.getTime(); }

  const events = [
    { time: t(7, 20), title: '起床', sub: '手机闹钟关闭 → 屏幕亮起', conf: 92, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '宿舍 5 栋' },
    { time: t(7, 25), title: '洗漱（推测）', sub: '手机放置不动 15min · 历史模式匹配', conf: 55, src: 'template', dot: '#c49a3c', tag: 'inferred', tagT: '推断', loc: '宿舍 5 栋' },
    { time: t(7, 50), title: '出门', sub: 'WiFi "宿舍5楼" 断开 · GPS 开始移动', conf: 88, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '宿舍 5 栋' },
    { time: t(7, 58), title: '步行前往教学楼', sub: 'GPS 路径匹配校园道路 · 步频 110/min', conf: 78, src: 'sensor', dot: '#6b8db5', tag: 'inferred', tagT: '推断', loc: '' },
    { time: t(8, 10), title: '到达教室 B203', sub: 'WiFi "教学楼3F" 连接 · 日历匹配', conf: 95, src: 'sensor', dot: '#6b8db5', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(8, 30), title: '上课 · 数据结构', sub: '日历确认 · 手机静音', conf: 90, src: 'sensor', dot: '#6b8db5', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(9, 15), title: '开始刷微博', sub: '微博 App 前台 · 持续 18min', conf: 98, src: 'sensor', dot: '#8b6e8a', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(9, 33), title: '切回笔记 App', sub: '可能在记笔记 · 前台 5min', conf: 70, src: 'sensor', dot: '#8b6e8a', tag: 'inferred', tagT: '推断', loc: '教学楼 B · 203' },
    { time: t(10, 0), title: '下课 · 课间', sub: 'GPS 微位移 · 屏幕活跃', conf: 85, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(10, 20), title: '第二节课开始', sub: '日历 · 手机锁屏', conf: 88, src: 'sensor', dot: '#6b8db5', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(12, 5), title: '午饭 · 食堂', sub: 'GPS 匹配食堂区域', conf: 80, src: 'sensor', dot: '#c4735b', tag: 'sensor', tagT: '传感器', loc: '食堂' },
    { time: t(12, 40), title: '回到宿舍', sub: 'WiFi "宿舍5楼" 重新连接', conf: 92, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '宿舍 5 栋' },
    { time: t(12, 45), title: '午休（推测）', sub: '手机锁屏 · 无操作 45min · 历史午休时段', conf: 58, src: 'template', dot: '#c49a3c', tag: 'inferred', tagT: '推断', loc: '宿舍 5 栋' },
    { time: t(13, 30), title: '醒来 · 刷手机', sub: '屏幕亮起 · 微信 + 微博', conf: 85, src: 'sensor', dot: '#8b6e8a', tag: 'sensor', tagT: '传感器', loc: '宿舍 5 栋' },
    { time: t(13, 50), title: '出门前往教学楼', sub: 'WiFi 断开 · GPS 移动', conf: 86, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '' },
    { time: t(14, 0), title: '到达 B203 · 下午课', sub: 'WiFi + 日历匹配 · 数据结构 14:00-15:30', conf: 95, src: 'sensor', dot: '#6b8db5', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(14, 8), title: '又在刷微博', sub: '微博 App 前台活跃', conf: 98, src: 'sensor', dot: '#8b6e8a', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(15, 30), title: '下课', sub: 'GPS 开始移动 · 日历课程结束', conf: 90, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '教学楼 B · 203' },
    { time: t(15, 45), title: '图书馆', sub: 'WiFi "图书馆2F" · 手机静音', conf: 82, src: 'sensor', dot: '#8b6e8a', tag: 'sensor', tagT: '传感器', loc: '图书馆 2F' },
    { time: t(15, 50), title: '开始自习 · 专注模式', sub: '无 App 切换 · 键鼠活跃(PC远程)', conf: 75, src: 'sensor', dot: '#8b6e8a', tag: 'inferred', tagT: '推断', loc: '图书馆 2F' },
    { time: t(17, 30), title: '离开图书馆', sub: 'WiFi 断开', conf: 88, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '图书馆 2F' },
    { time: t(17, 45), title: '晚饭 · 食堂', sub: 'GPS 食堂 · 停留 25min', conf: 78, src: 'sensor', dot: '#c4735b', tag: 'sensor', tagT: '传感器', loc: '食堂' },
    { time: t(18, 15), title: '回宿舍', sub: 'WiFi "宿舍5楼"', conf: 92, src: 'sensor', dot: '#7a9e7e', tag: 'sensor', tagT: '传感器', loc: '宿舍 5 栋' },
    { time: t(18, 30), title: '打开 VS Code · 写作业', sub: 'PC 端窗口检测 · hw3.cpp', conf: 95, src: 'sensor', dot: '#8b6e8a', tag: 'sensor', tagT: '传感器', loc: '宿舍 5 栋' },
    { time: t(20, 0), title: '搭档提醒：小李生日', sub: '后天 4/16 · 你说过要买礼物 · 至今无购物行为', conf: 100, src: 'llm', dot: '#6b8db5', tag: 'companion', tagT: '搭档', loc: '宿舍 5 栋' },
    { time: t(21, 0), title: '切到王者荣耀', sub: 'App 前台 · 游戏模式', conf: 98, src: 'sensor', dot: '#c4735b', tag: 'sensor', tagT: '传感器', loc: '宿舍 5 栋' },
    { time: t(22, 15), title: '用户说"打两局就睡"', sub: '', conf: 100, src: 'user_confirmed', dot: '#6b8db5', tag: 'user', tagT: '用户说的', loc: '宿舍 5 栋' },
    { time: t(23, 30), title: '搭档提醒：该睡了', sub: '已超用户承诺时间 · 明天有课', conf: 100, src: 'llm', dot: '#c49a3c', tag: 'companion', tagT: '搭档', loc: '宿舍 5 栋' },
  ];

  events.forEach(e => {
    db.run(
      `INSERT INTO timeline (id, start_time, title, subtitle, confidence, source, dot_color, tag, tag_text, location_id) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [uid(), e.time, e.title, e.sub, e.conf, e.src, e.dot, e.tag, e.tagT, locMap[e.loc] || null]
    );
  });

  saveDB();
}
