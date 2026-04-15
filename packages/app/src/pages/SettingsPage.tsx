import { createSignal } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { daemonConnected, daemonStatus } from '../services/daemon';
import { getDB } from '../services/db';
import './SettingsPage.css';

export default function SettingsPage() {
  const nav = useNavigate();
  const [dbStats, setDbStats] = createSignal({ locations: 0, events: 0, goals: 0, habits: 0, relationships: 0, emotions: 0 });

  // 加载统计
  try {
    const db = getDB();
    const q = (t: string) => { try { const r = db.exec(`SELECT COUNT(*) FROM ${t}`); return (r[0]?.values[0]?.[0] as number) || 0; } catch { return 0; } };
    setDbStats({
      locations: q('locations'), events: q('timeline'), goals: q('goals'),
      habits: q('habits'), relationships: q('relationships'), emotions: q('emotion_anchors'),
    });
  } catch {}

  function resetAll() {
    if (!confirm('确定要清除所有数据？这个操作不可逆！')) return;
    if (!confirm('真的确定？所有地点、事件、社交、目标、习惯、对话都会丢失。')) return;
    localStorage.clear();
    location.reload();
  }

  function exportData() {
    try {
      const db = getDB();
      const data = db.export();
      const blob = new Blob([data], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lo-os-backup-${new Date().toISOString().slice(0, 10)}.db`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('导出失败: ' + e);
    }
  }

  return (
    <div class="set-page">
      <div class="set-header">
        <button class="set-back" onClick={() => nav('/memory')}>← 返回</button>
        <span class="set-title">设置</span>
        <div style={{ width: '48px' }} />
      </div>

      <div class="set-scroll">
        {/* Daemon 状态 */}
        <section class="set-section">
          <div class="set-section-title">守护进程</div>
          <div class="set-row">
            <span class="set-label">连接状态</span>
            <span class="set-value" classList={{ connected: daemonConnected() }}>
              {daemonConnected() ? '✓ 已连接' : '✗ ' + daemonStatus()}
            </span>
          </div>
          <div class="set-row">
            <span class="set-label">地址</span>
            <span class="set-value">ws://127.0.0.1:9210</span>
          </div>
          <div class="set-hint">启动方式: cd packages/daemon && cargo run</div>
        </section>

        {/* 数据统计 */}
        <section class="set-section">
          <div class="set-section-title">数据统计</div>
          <div class="set-stats">
            <div class="set-stat"><span class="set-stat-num">{dbStats().locations}</span><span class="set-stat-label">地点</span></div>
            <div class="set-stat"><span class="set-stat-num">{dbStats().events}</span><span class="set-stat-label">事件</span></div>
            <div class="set-stat"><span class="set-stat-num">{dbStats().relationships}</span><span class="set-stat-label">联系人</span></div>
            <div class="set-stat"><span class="set-stat-num">{dbStats().goals}</span><span class="set-stat-label">目标</span></div>
            <div class="set-stat"><span class="set-stat-num">{dbStats().habits}</span><span class="set-stat-label">习惯</span></div>
            <div class="set-stat"><span class="set-stat-num">{dbStats().emotions}</span><span class="set-stat-label">情绪</span></div>
          </div>
        </section>

        {/* 数据管理 */}
        <section class="set-section">
          <div class="set-section-title">数据管理</div>
          <button class="set-action export" onClick={exportData}>导出数据库备份</button>
          <button class="set-action danger" onClick={resetAll}>清除所有数据</button>
          <div class="set-hint">所有数据存储在浏览器本地，不上传任何服务器。</div>
        </section>

        {/* 关于 */}
        <section class="set-section">
          <div class="set-section-title">关于</div>
          <div class="set-row"><span class="set-label">版本</span><span class="set-value">0.1.0 (Alpha)</span></div>
          <div class="set-row"><span class="set-label">架构</span><span class="set-value">SolidJS + SQLite WASM + Rust</span></div>
          <div class="set-row"><span class="set-label">设计文档</span><span class="set-value">v2.1 (ENI 审阅)</span></div>
        </section>
      </div>
    </div>
  );
}
