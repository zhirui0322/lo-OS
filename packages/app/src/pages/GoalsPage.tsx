import { createSignal, onMount, For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { getDB, saveDB } from '../services/db';
import { store } from '../services/store';
import './GoalsPage.css';

interface Goal {
  id: string; title: string; detail: string;
  progress: number; color: string; source: string;
}

export default function GoalsPage() {
  const nav = useNavigate();
  const [goals, setGoals] = createSignal<Goal[]>([]);
  const [adding, setAdding] = createSignal(false);
  const [newTitle, setNewTitle] = createSignal('');
  const [newDetail, setNewDetail] = createSignal('');

  onMount(() => {
    const wait = () => { if (store.dbReady()) load(); else setTimeout(wait, 100); };
    wait();
  });

  function load() {
    try {
      const rows = getDB().exec('SELECT * FROM goals ORDER BY progress ASC, created_at DESC');
      if (rows.length) setGoals(rows[0].values.map(r => {
        const o: any = {}; rows[0].columns.forEach((c, i) => o[c] = r[i]); return o as Goal;
      }));
    } catch {}
  }

  function addGoal() {
    const t = newTitle().trim();
    if (!t) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const colors = ['#c4735b', '#c49a3c', '#6b8db5', '#8b6e8a', '#7a9e7e'];
    getDB().run(
      'INSERT INTO goals (id,title,detail,progress,color,source,created_at) VALUES (?,?,?,?,?,?,?)',
      [id, t, newDetail(), 0, colors[Math.floor(Math.random() * colors.length)], 'user_set', Date.now()]
    );
    saveDB();
    setAdding(false); setNewTitle(''); setNewDetail('');
    load();
  }

  function updateProgress(id: string, delta: number) {
    const g = goals().find(x => x.id === id);
    if (!g) return;
    const p = Math.max(0, Math.min(1, g.progress + delta));
    getDB().run('UPDATE goals SET progress=? WHERE id=?', [p, id]);
    saveDB(); load();
  }

  function deleteGoal(id: string) {
    if (!confirm('删除这个目标？')) return;
    getDB().run('DELETE FROM goals WHERE id=?', [id]);
    saveDB(); load();
  }

  function completeGoal(id: string) {
    getDB().run('UPDATE goals SET progress=1.0 WHERE id=?', [id]);
    saveDB(); load();
  }

  return (
    <div class="goals-page">
      <div class="goals-header">
        <button class="goals-back" onClick={() => nav('/memory')}>← 记忆</button>
        <span class="goals-title">目标 & 承诺</span>
        <button class="goals-add-btn" onClick={() => setAdding(true)}>+</button>
      </div>

      <div class="goals-scroll">
        <Show when={adding()}>
          <div class="goals-add-form">
            <input class="goals-input" placeholder="目标名称" value={newTitle()} onInput={e => setNewTitle(e.currentTarget.value)} />
            <input class="goals-input" placeholder="备注（截止日期、来源等）" value={newDetail()} onInput={e => setNewDetail(e.currentTarget.value)} />
            <div class="goals-add-actions">
              <button class="g-btn cancel" onClick={() => setAdding(false)}>取消</button>
              <button class="g-btn confirm" onClick={addGoal}>立下 Flag</button>
            </div>
          </div>
        </Show>

        <Show when={goals().length > 0} fallback={
          <div class="goals-empty">
            <div style={{ "font-size": "28px", "margin-bottom": "8px" }}>🎯</div>
            还没有设定目标。<br/>立个 Flag，搭档会帮你守住~
          </div>
        }>
          <For each={goals()}>
            {(g) => (
              <div class="goal-card" classList={{ done: g.progress >= 1 }}>
                <div class="goal-top">
                  <div class="goal-color-dot" style={{ background: g.color }} />
                  <div class="goal-info">
                    <div class="goal-name" classList={{ struck: g.progress >= 1 }}>{g.title}</div>
                    <Show when={g.detail}><div class="goal-detail">{g.detail}</div></Show>
                  </div>
                  <div class="goal-pct">{Math.round(g.progress * 100)}%</div>
                </div>
                <div class="goal-bar-bg"><div class="goal-bar" style={{ width: `${g.progress * 100}%`, background: g.color }} /></div>
                <div class="goal-actions">
                  <Show when={g.progress < 1}>
                    <button class="ga-btn" onClick={(e) => { e.stopPropagation(); updateProgress(g.id, -0.1); }}>-10%</button>
                    <button class="ga-btn" onClick={(e) => { e.stopPropagation(); updateProgress(g.id, 0.1); }}>+10%</button>
                    <button class="ga-btn done-btn" onClick={(e) => { e.stopPropagation(); completeGoal(g.id); }}>完成</button>
                  </Show>
                  <button class="ga-btn del-btn" onClick={(e) => { e.stopPropagation(); deleteGoal(g.id); }}>删除</button>
                </div>
              </div>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
}
