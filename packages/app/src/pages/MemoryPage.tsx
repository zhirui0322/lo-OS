import { createSignal, onMount, Show, For } from 'solid-js';
import { A } from '@solidjs/router';
import { locationRepo, getDB, timelineRepo } from '../services/db';
import { store } from '../services/store';
import './MemoryPage.css';

export default function MemoryPage() {
  const [locCount, setLocCount] = createSignal(0);
  const [eventCount, setEventCount] = createSignal(0);
  const [socialCount, setSocialCount] = createSignal(0);
  const [goalCount, setGoalCount] = createSignal(0);
  const [habitCount, setHabitCount] = createSignal(0);
  const [recentEvents, setRecentEvents] = createSignal<any[]>([]);
  const [topGoal, setTopGoal] = createSignal<any>(null);
  const [upcomingBirthday, setUpcomingBirthday] = createSignal<string | null>(null);

  onMount(() => {
    const wait = () => { if (store.dbReady()) loadAll(); else setTimeout(wait, 100); };
    wait();
  });

  function loadAll() {
    setLocCount(locationRepo.getAll().length);
    const evts = timelineRepo.getToday();
    setEventCount(evts.length);
    setRecentEvents(evts.slice(-3).reverse());

    try {
      const r1 = getDB().exec('SELECT COUNT(*) FROM relationships');
      setSocialCount((r1[0]?.values[0]?.[0] as number) || 0);

      const r2 = getDB().exec('SELECT COUNT(*) FROM goals WHERE progress < 1');
      setGoalCount((r2[0]?.values[0]?.[0] as number) || 0);

      const r3 = getDB().exec('SELECT COUNT(*) FROM habits');
      setHabitCount((r3[0]?.values[0]?.[0] as number) || 0);

      // 最紧急的目标
      const g = getDB().exec('SELECT title, progress, color FROM goals WHERE progress < 1 ORDER BY progress ASC LIMIT 1');
      if (g.length && g[0].values.length) {
        const [title, progress, color] = g[0].values[0];
        setTopGoal({ title, progress, color });
      }

      // 近期生日
      const bdays = getDB().exec('SELECT name, birthday FROM relationships WHERE birthday IS NOT NULL');
      if (bdays.length) {
        const today = new Date();
        for (const r of bdays[0].values) {
          const [name, bd] = r as [string, string];
          if (!bd) continue;
          const [mm, dd] = bd.split('-').map(Number);
          const diff = (mm - (today.getMonth() + 1)) * 30 + (dd - today.getDate());
          if (diff >= 0 && diff <= 7) {
            const when = diff === 0 ? '今天' : diff === 1 ? '明天' : diff === 2 ? '后天' : `${diff}天后`;
            setUpcomingBirthday(`${name} ${when}生日`);
            break;
          }
        }
      }
    } catch {}
  }

  function formatTime(ts: number) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  return (
    <div class="mem-page">
      <div class="pg-title">记忆</div>
      <div class="mem-scroll">

        {/* 推断入口 */}
        <A href="/inference" class="mem-entry inf-entry">
          <span class="mem-entry-icon">🧠</span>
          <div class="mem-entry-info">
            <div class="mem-entry-title">当前推断</div>
            <div class="mem-entry-sub">搭档对你状态的理解</div>
          </div>
          <span class="mem-entry-arrow">→</span>
        </A>

        {/* 今日事件 */}
        <A href="/events" class="mem-card">
          <div class="mem-card-head">
            <span class="mem-card-icon">📋</span>
            <span class="mem-card-title">今日事件</span>
            <span class="mem-card-badge">{eventCount()}</span>
            <span class="mem-card-arrow">→</span>
          </div>
          <Show when={recentEvents().length > 0}>
            <div class="mem-card-preview">
              <For each={recentEvents()}>
                {(e) => (
                  <div class="mem-preview-item">
                    <span class="mem-preview-time">{formatTime(e.start_time)}</span>
                    <span class="mem-preview-dot" style={{ background: e.dot_color || 'var(--sage)' }} />
                    <span class="mem-preview-text">{e.title}</span>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </A>

        {/* 地点 */}
        <div class="mem-card-row">
          <A href="/" class="mem-card half">
            <div class="mem-card-head">
              <span class="mem-card-icon">📍</span>
              <span class="mem-card-title">地点</span>
              <span class="mem-card-badge">{locCount()}</span>
            </div>
            <div class="mem-card-hint">在地图页查看</div>
          </A>

          <A href="/social" class="mem-card half">
            <div class="mem-card-head">
              <span class="mem-card-icon">👥</span>
              <span class="mem-card-title">社交</span>
              <span class="mem-card-badge">{socialCount()}</span>
            </div>
            <Show when={upcomingBirthday()}>
              <div class="mem-card-alert">{upcomingBirthday()}</div>
            </Show>
          </A>
        </div>

        {/* 目标 */}
        <A href="/goals" class="mem-card">
          <div class="mem-card-head">
            <span class="mem-card-icon">🎯</span>
            <span class="mem-card-title">目标 & 承诺</span>
            <span class="mem-card-badge">{goalCount()} 进行中</span>
            <span class="mem-card-arrow">→</span>
          </div>
          <Show when={topGoal()}>
            {(g) => (
              <div class="mem-card-goal">
                <span class="mem-goal-name">{g().title}</span>
                <div class="mem-goal-bar-bg"><div class="mem-goal-bar" style={{ width: `${g().progress * 100}%`, background: g().color }} /></div>
              </div>
            )}
          </Show>
        </A>

        {/* 习惯 + 情绪 */}
        <div class="mem-card-row">
          <A href="/habits" class="mem-card half">
            <div class="mem-card-head">
              <span class="mem-card-icon">💡</span>
              <span class="mem-card-title">偏好</span>
              <span class="mem-card-badge">{habitCount()}</span>
            </div>
            <div class="mem-card-hint">对话/行为沉淀</div>
          </A>

          <A href="/emotions" class="mem-card half">
            <div class="mem-card-head">
              <span class="mem-card-icon">🌊</span>
              <span class="mem-card-title">情绪</span>
            </div>
            <div class="mem-card-hint">心流 & 情绪锚点</div>
          </A>
        </div>

        {/* 设置 */}
        <A href="/settings" class="mem-card">
          <div class="mem-card-head">
            <span class="mem-card-icon">⚙</span>
            <span class="mem-card-title">设置</span>
            <span class="mem-card-arrow">→</span>
          </div>
          <div class="mem-card-hint">数据管理 · 守护进程 · 导出</div>
        </A>

      </div>
    </div>
  );
}
