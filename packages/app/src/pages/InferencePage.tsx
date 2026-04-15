import { createSignal, onMount, For } from 'solid-js';
import { getCurrentContext, getCompanionAction } from '../services/companion';
import './InferencePage.css';

interface Dim {
  icon: string; label: string; value: string;
  conf: number; level: 'h' | 'm' | 'l' | 'u';
  source: string;
}

export default function InferencePage() {
  const [dims, setDims] = createSignal<Dim[]>([]);
  const [reason, setReason] = createSignal('');
  const [overall, setOverall] = createSignal(0);
  const [companionAction, setCompanionAction] = createSignal('');

  onMount(() => {
    const ctx = getCurrentContext();
    setCompanionAction(getCompanionAction(ctx));

    // 基于当前真实时间构造推断结果
    const h = ctx.hour;
    const isLate = h >= 23 || h < 6;
    const isMorning = h >= 6 && h < 12;
    const isAfternoon = h >= 12 && h < 18;

    const d: Dim[] = [
      {
        icon: '📍', label: '空间',
        value: ctx.location,
        conf: 92, level: 'h',
        source: 'WiFi 指纹匹配'
      },
      {
        icon: '📅', label: '计划',
        value: ctx.isWeekend
          ? '周末 · 无安排'
          : isMorning ? '上午可能有课' : isAfternoon ? '下午时段' : '晚间',
        conf: ctx.isWeekend ? 100 : 70, level: ctx.isWeekend ? 'h' : 'm',
        source: '日历读取'
      },
      {
        icon: '👆', label: '行为',
        value: '浏览器活跃 · lo-OS Demo',
        conf: 95, level: 'h',
        source: '活跃窗口检测'
      },
      {
        icon: '💬', label: '意图',
        value: '未知 — 用户未说明',
        conf: 0, level: 'u',
        source: '无数据'
      },
      {
        icon: '🔋', label: '能量',
        value: isLate ? '偏低 · 深夜时段'
          : isMorning ? '正常 · 上午时段'
          : isAfternoon ? '中等 · 下午'
          : '中等 · 晚间',
        conf: 60, level: 'm',
        source: `时段推测 · ${ctx.lastSleep?.toFixed(0)}h 睡眠`
      },
      {
        icon: '🌊', label: '情绪',
        value: '数据不足 · 需要更多记录',
        conf: 0, level: 'u',
        source: '情绪锚点系统未激活'
      }
    ];

    setDims(d);
    const avg = d.reduce((s, x) => s + x.conf, 0) / d.length;
    setOverall(Math.round(avg));

    const reasons = [];
    if (ctx.location !== '未知') reasons.push(`WiFi 确认在 ${ctx.location}`);
    if (ctx.isWeekend) reasons.push('周末无课程安排');
    reasons.push(`当前时间 ${h}:${String(new Date().getMinutes()).padStart(2, '0')}`);
    reasons.push('意图维和情绪维暂无数据，置信度因此偏低');
    setReason(reasons.join(' · '));
  });

  const confColor = (l: string) => ({ h: 'conf-h', m: 'conf-m', l: 'conf-l', u: 'conf-u' }[l] || 'conf-u');

  return (
    <div class="inf-page">
      <div class="inf-title-bar">
        <div class="inf-title">当前推断</div>
        <div class="inf-overall">
          <span class="inf-overall-num">{overall()}%</span>
          <span class="inf-overall-label">综合置信度</span>
        </div>
      </div>

      <div class="inf-scroll">
        {/* 搭档状态 */}
        <div class="inf-companion">
          <div class="inf-comp-label">搭档状态</div>
          <div class="inf-comp-action">{companionAction()}</div>
        </div>

        {/* 六维状态 */}
        <div class="inf-dims">
          <For each={dims()}>
            {(d) => (
              <div class="inf-dim">
                <div class="inf-dim-head">
                  <span class="inf-dim-icon">{d.icon}</span>
                  <span class="inf-dim-label">{d.label}</span>
                  <span class={`inf-dim-conf ${confColor(d.level)}`}>
                    {d.conf > 0 ? `${d.conf}%` : '?'}
                  </span>
                </div>
                <div class="inf-dim-value">{d.value}</div>
                <div class="inf-dim-source">来源: {d.source}</div>
                {/* 置信度条 */}
                <div class="inf-dim-bar-bg">
                  <div
                    class={`inf-dim-bar ${confColor(d.level)}`}
                    style={{ width: `${Math.max(d.conf, 3)}%` }}
                  />
                </div>
              </div>
            )}
          </For>
        </div>

        {/* 推断理由 */}
        <div class="inf-reason-block">
          <div class="inf-reason-title">推断依据</div>
          <div class="inf-reason-text">{reason()}</div>
        </div>

        {/* 纠正入口 */}
        <div class="inf-correct">
          <div class="inf-correct-text">推断不准确？告诉搭档正确状态</div>
          <button class="inf-correct-btn" onClick={() => {
            // 触发搭档对话
            const comp = (window as any).__companion;
            if (comp) {
              comp.setChatOpen(true);
              setTimeout(() => comp.addMsg('comp', '推断哪里不对吗？告诉我，我来修正~'), 300);
            }
          }}>纠正搭档</button>
        </div>
      </div>
    </div>
  );
}
