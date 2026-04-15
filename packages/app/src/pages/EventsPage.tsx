import { createSignal, onMount, For, Show, createMemo } from 'solid-js';
import { timelineRepo } from '../services/db';
import { store } from '../services/store';
import './EventsPage.css';

type Filter = 'all' | 'sensor' | 'inferred' | 'user' | 'companion';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export default function EventsPage() {
  const [events, setEvents] = createSignal<any[]>([]);
  const [date, setDate] = createSignal(new Date());
  const [filter, setFilter] = createSignal<Filter>('all');
  const [expanded, setExpanded] = createSignal<string | null>(null);
  const [calOpen, setCalOpen] = createSignal(false);
  const [calMonth, setCalMonth] = createSignal(new Date());

  onMount(() => {
    if (store.dbReady()) loadEvents();
    else {
      const ck = setInterval(() => { if (store.dbReady()) { clearInterval(ck); loadEvents(); } }, 100);
    }
  });

  function loadEvents() {
    setEvents(timelineRepo.getByDate(date()));
  }

  function pickDate(d: Date) {
    setDate(d);
    setCalOpen(false);
    setExpanded(null);
    setEvents(timelineRepo.getByDate(d));
  }

  function shiftDate(days: number) {
    const d = new Date(date());
    d.setDate(d.getDate() + days);
    if (d > new Date()) return;
    pickDate(d);
  }

  function goToday() { pickDate(new Date()); }

  // Calendar grid
  const calDays = createMemo(() => {
    const m = calMonth();
    const year = m.getFullYear(), month = m.getMonth();
    const first = new Date(year, month, 1);
    const startDay = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const selected = date();

    const days: { num: number; date: Date; isToday: boolean; isSelected: boolean; isFuture: boolean; isOtherMonth: boolean }[] = [];

    // Previous month padding
    const prevDays = new Date(year, month, 0).getDate();
    for (let i = startDay - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevDays - i);
      days.push({ num: prevDays - i, date: d, isToday: false, isSelected: false, isFuture: d > today, isOtherMonth: true });
    }

    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      days.push({
        num: i, date: d,
        isToday: i === today.getDate() && month === today.getMonth() && year === today.getFullYear(),
        isSelected: i === selected.getDate() && month === selected.getMonth() && year === selected.getFullYear(),
        isFuture: d > today,
        isOtherMonth: false,
      });
    }

    // Next month padding
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push({ num: i, date: d, isToday: false, isSelected: false, isFuture: d > today, isOtherMonth: true });
    }

    return days;
  });

  function shiftCalMonth(dir: number) {
    const m = new Date(calMonth());
    m.setMonth(m.getMonth() + dir);
    setCalMonth(m);
  }

  function formatTime(ts: number) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function dateLabel(d: Date) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const target = new Date(d); target.setHours(0, 0, 0, 0);
    const diff = Math.floor((today.getTime() - target.getTime()) / 86400000);
    if (diff === 0) return '今天';
    if (diff === 1) return '昨天';
    if (diff === 2) return '前天';
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }

  function confClass(c: number) { return c >= 80 ? 'c-h' : c >= 50 ? 'c-m' : c > 0 ? 'c-l' : 'c-u'; }
  function tagClass(t: string) {
    const m: Record<string, string> = { sensor: 't-sen', inferred: 't-inf', user: 't-usr', companion: 't-comp' };
    return m[t] || 't-fail';
  }

  const filtered = createMemo(() => {
    const f = filter();
    if (f === 'all') return events();
    return events().filter(e => e.tag === f);
  });

  const sensorCount = createMemo(() => events().filter(e => e.tag === 'sensor').length);
  const inferCount = createMemo(() => events().filter(e => e.tag === 'inferred').length);

  return (
    <div class="ev-page">
      {/* 头部：日期选择 */}
      <div class="ev-header">
        <button class="ev-arrow" onClick={() => shiftDate(-1)}>‹</button>
        <button class="ev-date-btn" onClick={() => setCalOpen(!calOpen())}>
          <span class="ev-date-label">{dateLabel(date())}</span>
          <span class="ev-date-full">{`${date().getMonth()+1}月${date().getDate()}日 周${WEEKDAYS[date().getDay()]}`}</span>
          <span class="ev-date-caret">{calOpen() ? '▴' : '▾'}</span>
        </button>
        <button class="ev-arrow" onClick={() => shiftDate(1)} disabled={dateLabel(date()) === '今天'}>›</button>
      </div>

      {/* 日历面板 */}
      <div class="ev-cal" classList={{ open: calOpen() }}>
        <div class="cal-header">
          <button class="cal-nav" onClick={() => shiftCalMonth(-1)}>‹</button>
          <span class="cal-title">{calMonth().getFullYear()}年{calMonth().getMonth() + 1}月</span>
          <button class="cal-nav" onClick={() => shiftCalMonth(1)}>›</button>
        </div>
        <div class="cal-weekdays">
          {WEEKDAYS.map(w => <span class="cal-wd">{w}</span>)}
        </div>
        <div class="cal-grid">
          <For each={calDays()}>
            {(d) => (
              <button
                class="cal-day"
                classList={{
                  today: d.isToday,
                  selected: d.isSelected,
                  future: d.isFuture,
                  other: d.isOtherMonth,
                }}
                disabled={d.isFuture}
                onClick={() => !d.isFuture && pickDate(d.date)}
              >{d.num}</button>
            )}
          </For>
        </div>
        <button class="cal-today-btn" onClick={goToday}>回到今天</button>
      </div>

      {/* 筛选 */}
      <div class="ev-filters">
        {([
          ['all', '全部', null],
          ['sensor', '传感器', sensorCount],
          ['inferred', '推断', inferCount],
          ['user', '用户', null],
          ['companion', '搭档', null],
        ] as [Filter, string, (() => number) | null][]).map(([key, label, countFn]) => (
          <button class="ev-filter" classList={{ active: filter() === key }} onClick={() => setFilter(key)}>
            {label}
            <Show when={countFn}>{(fn) => <span class="ev-filter-count">{fn()()}</span>}</Show>
          </button>
        ))}
      </div>

      {/* 事件流 */}
      <div class="ev-scroll">
        <Show when={filtered().length > 0} fallback={
          <div class="ev-empty">
            <div class="ev-empty-icon">📋</div>
            <div class="ev-empty-text">{filter() === 'all' ? '这天还没有记录~' : '没有匹配的记录'}</div>
          </div>
        }>
          <div class="ev-timeline">
            <div class="ev-line" />
            <For each={filtered()}>
              {(e) => (
                <div class="ev-item" classList={{ expanded: expanded() === e.id }} onClick={() => setExpanded(expanded() === e.id ? null : e.id)}>
                  <div class="ev-time">{formatTime(e.start_time)}</div>
                  <div class="ev-dot" style={{ background: e.dot_color || 'var(--sage)' }} />
                  <div class="ev-content">
                    <div class="ev-title">{e.title}</div>
                    <Show when={e.subtitle}><div class="ev-sub">{e.subtitle}</div></Show>
                    <div class="ev-meta">
                      <span class={`ev-tag ${tagClass(e.tag)}`}>{e.tag_text}</span>
                      <span class={`ev-conf ${confClass(e.confidence)}`}>{e.confidence > 0 ? `${e.confidence}%` : '?'}</span>
                    </div>
                    <Show when={expanded() === e.id}>
                      <div class="ev-detail">
                        <div class="ev-detail-row"><span class="ev-detail-label">数据来源</span><span class="ev-detail-value">{e.source || e.tag}</span></div>
                        <div class="ev-detail-row"><span class="ev-detail-label">置信度</span><span class="ev-detail-value">{e.confidence > 0 ? `${e.confidence}%` : '未知'}</span></div>
                        <Show when={e.location_id}><div class="ev-detail-row"><span class="ev-detail-label">关联地点</span><span class="ev-detail-value">📍 已关联</span></div></Show>
                        <Show when={e.confidence > 0 && e.confidence < 60}><div class="ev-detail-hint">置信度较低 — 可能不准确</div></Show>
                        <Show when={e.confidence === 0}><div class="ev-detail-hint warn">推断失败 — 需要你告知</div></Show>
                      </div>
                    </Show>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>

      {/* 底部统计 */}
      <div class="ev-stats">
        <span>{filtered().length} 条记录</span>
        <Show when={sensorCount() > 0}><span>· 传感器 {sensorCount()}</span></Show>
        <Show when={inferCount() > 0}><span>· 推断 {inferCount()}</span></Show>
      </div>
    </div>
  );
}
