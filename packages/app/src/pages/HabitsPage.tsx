import { createSignal, onMount, For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { getDB, saveDB } from '../services/db';
import { store } from '../services/store';
import './HabitsPage.css';

interface Habit { id: string; text: string; source: string; decay_type: string; weight: number; }

export default function HabitsPage() {
  const nav = useNavigate();
  const [habits, setHabits] = createSignal<Habit[]>([]);
  const [adding, setAdding] = createSignal(false);
  const [newText, setNewText] = createSignal('');

  onMount(() => {
    const wait = () => { if (store.dbReady()) load(); else setTimeout(wait, 100); };
    wait();
  });

  function load() {
    try {
      const rows = getDB().exec('SELECT * FROM habits ORDER BY created_at DESC');
      if (rows.length) setHabits(rows[0].values.map(r => {
        const o: any = {}; rows[0].columns.forEach((c, i) => o[c] = r[i]); return o as Habit;
      }));
    } catch {}
  }

  function addHabit() {
    const t = newText().trim();
    if (!t) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    getDB().run('INSERT INTO habits (id,text,source,decay_type,weight,created_at) VALUES (?,?,?,?,?,?)',
      [id, t, '手动添加', 'permanent', 1.0, Date.now()]);
    saveDB(); setAdding(false); setNewText(''); load();
  }

  function deleteHabit(id: string) {
    getDB().run('DELETE FROM habits WHERE id=?', [id]);
    saveDB(); load();
  }

  function decayLabel(d: string) {
    return { permanent: '永久', daily: '当天', gradual: '渐进衰减' }[d] || d;
  }

  function decayColor(d: string) {
    return { permanent: 'var(--sage)', daily: 'var(--amber)', gradual: 'var(--sky)' }[d] || 'var(--ink3)';
  }

  return (
    <div class="hab-page">
      <div class="hab-header">
        <button class="hab-back" onClick={() => nav('/memory')}>← 记忆</button>
        <span class="hab-title">偏好 & 习惯</span>
        <button class="hab-add-btn" onClick={() => setAdding(true)}>+</button>
      </div>

      <div class="hab-desc">搭档从你的对话和行为中学习到的偏好。这些影响搭档给你建议的方式。</div>

      <div class="hab-scroll">
        <Show when={adding()}>
          <div class="hab-add-form">
            <input class="hab-input" placeholder="描述一个偏好或习惯..." value={newText()} onInput={e => setNewText(e.currentTarget.value)}
              onKeyDown={e => { if (e.key === 'Enter') addHabit(); }} />
            <div class="hab-add-actions">
              <button class="h-btn cancel" onClick={() => setAdding(false)}>取消</button>
              <button class="h-btn confirm" onClick={addHabit}>添加</button>
            </div>
          </div>
        </Show>

        <Show when={habits().length > 0} fallback={
          <div class="hab-empty">搭档还在学习你的习惯~<br/>你也可以手动添加</div>
        }>
          <For each={habits()}>
            {(h) => (
              <div class="hab-card">
                <div class="hab-main">
                  <div class="hab-text">{h.text}</div>
                  <button class="hab-del" onClick={() => deleteHabit(h.id)}>✕</button>
                </div>
                <div class="hab-meta">
                  <span class="hab-src">{h.source}</span>
                  <span class="hab-decay" style={{ color: decayColor(h.decay_type) }}>{decayLabel(h.decay_type)}</span>
                </div>
              </div>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
}
