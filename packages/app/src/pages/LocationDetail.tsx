import { createSignal, onMount, Show, For } from 'solid-js';
import { useParams, useNavigate, A } from '@solidjs/router';
import { locationRepo, timelineRepo, saveDB, getDB } from '../services/db';
import { store } from '../services/store';
import './LocationDetail.css';

export default function LocationDetail() {
  const params = useParams();
  const nav = useNavigate();
  const [loc, setLoc] = createSignal<any>(null);
  const [editing, setEditing] = createSignal(false);
  const [editName, setEditName] = createSignal('');
  const [events, setEvents] = createSignal<any[]>([]);
  const [addingSentiment, setAddingSentiment] = createSignal(false);
  const [sentimentText, setSentimentText] = createSignal('');
  const [stats, setStats] = createSignal({ eventCount: 0, firstVisit: '', lastVisit: '' });

  onMount(() => {
    if (!store.dbReady()) {
      const ck = setInterval(() => { if (store.dbReady()) { clearInterval(ck); loadAll(); } }, 100);
    } else loadAll();
  });

  function loadAll() {
    const l = locationRepo.getById(params.id);
    if (!l) { nav('/'); return; }
    setLoc(l);
    setEditName(l.name);

    // 加载关联事件
    const evts = timelineRepo.getByLocation(l.id);
    setEvents(evts);

    // 统计
    if (evts.length > 0) {
      setStats({
        eventCount: evts.length,
        firstVisit: formatDate(evts[evts.length - 1].start_time),
        lastVisit: formatDate(evts[0].start_time),
      });
    }
  }

  function saveName() {
    if (!loc()) return;
    locationRepo.update(loc()!.id, { name: editName() });
    setLoc({ ...loc()!, name: editName() });
    setEditing(false);
  }

  function addSentiment() {
    const text = sentimentText().trim();
    if (!text || !loc()) return;
    const current = loc()!.userSentiment || {};
    const key = `感受${Object.keys(current).length + 1}`;
    current[key] = { attitude: text };
    locationRepo.update(loc()!.id, { userSentiment: JSON.stringify(current) });
    setLoc({ ...loc()!, userSentiment: current });
    setSentimentText('');
    setAddingSentiment(false);
  }

  function deleteSentiment(key: string) {
    if (!loc()) return;
    const current = { ...loc()!.userSentiment };
    delete current[key];
    locationRepo.update(loc()!.id, { userSentiment: JSON.stringify(current) });
    setLoc({ ...loc()!, userSentiment: current });
  }

  function deleteLoc() {
    if (!confirm('删除这个地点？关联的事件不会被删除。')) return;
    locationRepo.delete(loc()!.id);
    nav('/');
  }

  function formatTime(ts: number) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function formatDate(ts: number) {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${formatTime(ts)}`;
  }

  function confClass(c: number) { return c >= 80 ? 'c-h' : c >= 50 ? 'c-m' : c > 0 ? 'c-l' : 'c-u'; }

  return (
    <div class="loc-detail">
      <div class="loc-detail-header">
        <button class="loc-back" onClick={() => nav(-1)}>← 返回</button>
      </div>

      <Show when={loc()} fallback={<div class="loc-loading">加载中...</div>}>
        {(l) => (
          <div class="loc-detail-scroll">
            {/* 基本信息 */}
            <div class="loc-hero">
              <div class="loc-hero-icon">{l().icon}</div>
              <Show when={!editing()} fallback={
                <div class="loc-edit-row">
                  <input class="loc-edit-input" value={editName()} onInput={e => setEditName(e.currentTarget.value)}
                    onKeyDown={e => { if (e.key === 'Enter') saveName(); }} />
                  <button class="loc-edit-save" onClick={saveName}>保存</button>
                </div>
              }>
                <div class="loc-hero-name" onClick={() => setEditing(true)}>{l().name} ✎</div>
              </Show>
              <div class="loc-hero-sub">
                {l().markerType} · 创建于 {new Date(l().createdAt).toLocaleDateString('zh-CN')}
              </div>
            </div>

            {/* 统计卡片 */}
            <div class="loc-stats">
              <div class="loc-stat">
                <div class="loc-stat-num">{stats().eventCount}</div>
                <div class="loc-stat-label">关联事件</div>
              </div>
              <div class="loc-stat">
                <div class="loc-stat-num">{stats().firstVisit || '-'}</div>
                <div class="loc-stat-label">首次记录</div>
              </div>
              <div class="loc-stat">
                <div class="loc-stat-num">{stats().lastVisit || '-'}</div>
                <div class="loc-stat-label">最近记录</div>
              </div>
            </div>

            {/* 属性 */}
            <section class="loc-section">
              <div class="loc-section-title">地点属性</div>
              <div class="loc-props">
                <div class="loc-prop"><span class="loc-prop-label">坐标</span><span class="loc-prop-value">({l().x.toFixed(2)}, {l().y.toFixed(2)})</span></div>
                <div class="loc-prop"><span class="loc-prop-label">围栏半径</span><span class="loc-prop-value">{l().geofenceRadius}m</span></div>
                <div class="loc-prop"><span class="loc-prop-label">WiFi</span><span class="loc-prop-value">{l().wifiFingerprints.length ? l().wifiFingerprints.join(', ') : '未记录'}</span></div>
              </div>
            </section>

            {/* 我的感受 */}
            <section class="loc-section">
              <div class="loc-section-title-row">
                <span class="loc-section-title">我的感受</span>
                <button class="loc-section-btn" onClick={() => setAddingSentiment(true)}>+ 添加</button>
              </div>

              <Show when={addingSentiment()}>
                <div class="loc-sentiment-add">
                  <input class="loc-sentiment-input" placeholder="对这个地方的想法..."
                    value={sentimentText()} onInput={e => setSentimentText(e.currentTarget.value)}
                    onKeyDown={e => { if (e.key === 'Enter') addSentiment(); if (e.key === 'Escape') setAddingSentiment(false); }} />
                  <div class="loc-sentiment-btns">
                    <button class="ls-btn cancel" onClick={() => setAddingSentiment(false)}>取消</button>
                    <button class="ls-btn confirm" onClick={addSentiment}>保存</button>
                  </div>
                </div>
              </Show>

              <Show when={Object.keys(l().userSentiment || {}).length > 0} fallback={
                <Show when={!addingSentiment()}>
                  <div class="loc-empty">还没有记录感受～</div>
                </Show>
              }>
                <div class="loc-sentiments">
                  <For each={Object.entries(l().userSentiment || {})}>
                    {([key, val]: [string, any]) => (
                      <div class="loc-sentiment">
                        <span class="loc-sentiment-val">{val.attitude}</span>
                        <button class="loc-sentiment-del" onClick={() => deleteSentiment(key)}>✕</button>
                      </div>
                    )}
                  </For>
                </div>
              </Show>
            </section>

            {/* 历史事件 */}
            <section class="loc-section">
              <div class="loc-section-title">这里发生过 ({events().length})</div>
              <Show when={events().length > 0} fallback={<div class="loc-empty">暂无事件记录</div>}>
                <div class="loc-events">
                  <For each={events()}>
                    {(e) => (
                      <div class="loc-ev">
                        <div class="loc-ev-time">{formatDate(e.start_time)}</div>
                        <div class="loc-ev-dot" style={{ background: e.dot_color || 'var(--sage)' }} />
                        <div class="loc-ev-body">
                          <div class="loc-ev-title">{e.title}</div>
                          <Show when={e.subtitle}><div class="loc-ev-sub">{e.subtitle}</div></Show>
                          <div class="loc-ev-meta">
                            <span class={`loc-ev-conf ${confClass(e.confidence)}`}>{e.confidence > 0 ? `${e.confidence}%` : '?'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              </Show>
            </section>

            {/* 操作 */}
            <div class="loc-actions">
              <button class="loc-action-btn edit" onClick={() => setEditing(true)}>编辑名称</button>
              <button class="loc-action-btn delete" onClick={deleteLoc}>删除地点</button>
            </div>
          </div>
        )}
      </Show>
    </div>
  );
}
