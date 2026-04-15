import { createSignal, onMount, For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { getDB, saveDB } from '../services/db';
import { store } from '../services/store';
import './EmotionPage.css';

interface Anchor { id: string; type: string; timestamp: number; location: string; weather: string; activity: string; duration: number; }

const TYPE_META: Record<string, { label: string; icon: string; color: string }> = {
  flow: { label: '心流', icon: '🌊', color: 'var(--sage)' },
  anxious: { label: '焦虑', icon: '😰', color: 'var(--amber)' },
  low: { label: '低落', icon: '🌧', color: 'var(--sky)' },
  excited: { label: '兴奋', icon: '✨', color: 'var(--amber)' },
  relaxed: { label: '放松', icon: '☕', color: 'var(--sage)' },
  focused: { label: '专注', icon: '🎯', color: 'var(--plum)' },
};

export default function EmotionPage() {
  const nav = useNavigate();
  const [anchors, setAnchors] = createSignal<Anchor[]>([]);
  const [filter, setFilter] = createSignal('all');
  const [adding, setAdding] = createSignal(false);
  const [newType, setNewType] = createSignal('flow');
  const [newActivity, setNewActivity] = createSignal('');
  const [newLocation, setNewLocation] = createSignal('');

  onMount(() => {
    const wait = () => { if (store.dbReady()) { load(); seedIfEmpty(); } else setTimeout(wait, 100); };
    wait();
  });

  function load() {
    try {
      const rows = getDB().exec('SELECT * FROM emotion_anchors ORDER BY timestamp DESC');
      if (rows.length) setAnchors(rows[0].values.map(r => {
        const o: any = {}; rows[0].columns.forEach((c, i) => o[c] = r[i]); return o as Anchor;
      }));
    } catch {}
  }

  function seedIfEmpty() {
    try {
      const c = getDB().exec('SELECT COUNT(*) FROM emotion_anchors');
      if ((c[0]?.values[0]?.[0] as number) > 0) return;

      const now = Date.now();
      const seeds = [
        { type: 'flow', ts: now - 86400000 * 2, loc: '图书馆 2F', weather: '阴天 · 下雨', act: '连续写代码 3 小时', dur: 180 },
        { type: 'relaxed', ts: now - 86400000 * 3, loc: '宿舍', weather: '晴', act: '听音乐 + 看书', dur: 90 },
        { type: 'anxious', ts: now - 86400000 * 5, loc: '教室 B203', weather: '多云', act: '考前复习 · 频繁切换 App', dur: 45 },
        { type: 'focused', ts: now - 86400000 * 1, loc: '宿舍', weather: '晴', act: 'VS Code · 算法作业', dur: 120 },
        { type: 'excited', ts: now - 86400000 * 4, loc: '北门 · 烤肉店', weather: '晴', act: '跟小李吃烤肉', dur: 60 },
      ];

      seeds.forEach(s => {
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        getDB().run(
          'INSERT INTO emotion_anchors (id, type, timestamp, location, weather, activity, duration) VALUES (?,?,?,?,?,?,?)',
          [id, s.type, s.ts, s.loc, s.weather, s.act, s.dur]
        );
      });
      saveDB();
      load();
    } catch {}
  }

  function addAnchor() {
    const act = newActivity().trim();
    if (!act) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    getDB().run(
      'INSERT INTO emotion_anchors (id, type, timestamp, location, weather, activity, duration) VALUES (?,?,?,?,?,?,?)',
      [id, newType(), Date.now(), newLocation() || '当前位置', '', act, 0]
    );
    saveDB();
    setAdding(false); setNewActivity(''); setNewLocation('');
    load();
  }

  function filtered() {
    const f = filter();
    if (f === 'all') return anchors();
    return anchors().filter(a => a.type === f);
  }

  function formatDate(ts: number) {
    const d = new Date(ts);
    const now = new Date();
    const diff = Math.floor((now.setHours(0,0,0,0) - new Date(d).setHours(0,0,0,0)) / 86400000);
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (diff === 0) return `今天 ${time}`;
    if (diff === 1) return `昨天 ${time}`;
    return `${d.getMonth()+1}/${d.getDate()} ${time}`;
  }

  function meta(type: string) { return TYPE_META[type] || { label: type, icon: '❓', color: 'var(--ink3)' }; }

  return (
    <div class="emo-page">
      <div class="emo-header">
        <button class="emo-back" onClick={() => nav('/memory')}>← 记忆</button>
        <span class="emo-title">心流 & 情绪</span>
        <button class="emo-add-btn" onClick={() => setAdding(true)}>+</button>
      </div>

      <div class="emo-desc">搭档检测到的情绪片段。这些帮助搭档理解什么环境让你状态最好。</div>

      {/* 筛选 */}
      <div class="emo-filters">
        <button class="emo-filter" classList={{ active: filter() === 'all' }} onClick={() => setFilter('all')}>全部</button>
        <For each={Object.entries(TYPE_META)}>
          {([key, m]) => (
            <button class="emo-filter" classList={{ active: filter() === key }} onClick={() => setFilter(key)}>
              {m.icon} {m.label}
            </button>
          )}
        </For>
      </div>

      <div class="emo-scroll">
        <Show when={adding()}>
          <div class="emo-add-form">
            <div class="emo-add-types">
              <For each={Object.entries(TYPE_META)}>
                {([key, m]) => (
                  <button class="emo-type-btn" classList={{ selected: newType() === key }} onClick={() => setNewType(key)}>
                    {m.icon} {m.label}
                  </button>
                )}
              </For>
            </div>
            <input class="emo-input" placeholder="在做什么？" value={newActivity()} onInput={e => setNewActivity(e.currentTarget.value)} />
            <input class="emo-input" placeholder="在哪里？（可选）" value={newLocation()} onInput={e => setNewLocation(e.currentTarget.value)} />
            <div class="emo-add-btns">
              <button class="e-btn cancel" onClick={() => setAdding(false)}>取消</button>
              <button class="e-btn confirm" onClick={addAnchor}>记录</button>
            </div>
          </div>
        </Show>

        <Show when={filtered().length > 0} fallback={
          <div class="emo-empty">还没有情绪记录～<br/>搭档会从你的行为中自动识别</div>
        }>
          <For each={filtered()}>
            {(a) => {
              const m = meta(a.type);
              return (
                <div class="emo-card">
                  <div class="emo-card-head">
                    <span class="emo-card-icon">{m.icon}</span>
                    <span class="emo-card-type" style={{ color: m.color }}>{m.label}</span>
                    <span class="emo-card-time">{formatDate(a.timestamp)}</span>
                  </div>
                  <div class="emo-card-activity">{a.activity}</div>
                  <div class="emo-card-meta">
                    <Show when={a.location}><span>📍 {a.location}</span></Show>
                    <Show when={a.weather}><span>🌤 {a.weather}</span></Show>
                    <Show when={a.duration > 0}><span>⏱ {a.duration}min</span></Show>
                  </div>
                </div>
              );
            }}
          </For>
        </Show>
      </div>
    </div>
  );
}
