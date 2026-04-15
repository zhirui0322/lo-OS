import { createSignal, Show, For } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { getDB, saveDB, seedMockData } from '../services/db';
import { store } from '../services/store';
import './OnboardingPage.css';

const STEPS = [
  {
    title: '你好呀',
    sub: '我是你的数字生活搭档',
    desc: '我会在后台默默了解你的生活节奏，在合适的时候给你建议、提醒、陪伴。不需要你填任何表格。',
    emoji: '👋',
  },
  {
    title: '你的数据，只属于你',
    sub: '纯本地 · 不上传 · 不经过云端',
    desc: '所有数据永远只存在你自己的设备上。设备间通过局域网直连同步，没有任何服务器参与。',
    emoji: '🔒',
  },
  {
    title: '认识一下？',
    sub: '告诉我一些基本信息，让我更快了解你',
    desc: '当然，不说也完全没关系。我可以慢慢从你的行为中学习。',
    emoji: '🤝',
    hasInput: true,
  },
  {
    title: '准备好了',
    sub: '前几天我会多问你一些问题',
    desc: '因为刚认识，有些事情我还猜不准。如果我猜错了，告诉我就好，下次就不会了。',
    emoji: '🌱',
  },
];

export default function OnboardingPage() {
  const nav = useNavigate();
  const [step, setStep] = createSignal(0);
  const [name, setName] = createSignal('');
  const [identity, setIdentity] = createSignal('');

  function next() {
    if (step() < STEPS.length - 1) {
      setStep(step() + 1);
    } else {
      finish();
    }
  }

  function skip() { finish(); }

  function finish() {
    // 标记已完成引导
    localStorage.setItem('lo-os-onboarded', '1');

    // 如果用户填了名字，存到 DB
    if (name().trim() && store.dbReady()) {
      try {
        const db = getDB();
        const id = Date.now().toString(36);
        db.run(
          'INSERT INTO intents (id, type, content, decay_type, weight, created_at) VALUES (?,?,?,?,?,?)',
          [id, 'preference', `用户名字: ${name().trim()}`, 'permanent', 1.0, Date.now()]
        );
        if (identity().trim()) {
          const id2 = Date.now().toString(36) + 'b';
          db.run(
            'INSERT INTO intents (id, type, content, decay_type, weight, created_at) VALUES (?,?,?,?,?,?)',
            [id2, 'preference', `身份: ${identity().trim()}`, 'permanent', 1.0, Date.now()]
          );
        }
        saveDB();
      } catch {}
    }

    nav('/', { replace: true });
  }

  const current = () => STEPS[step()];
  const isLast = () => step() === STEPS.length - 1;

  return (
    <div class="ob-page">
      {/* 进度条 */}
      <div class="ob-progress">
        <For each={STEPS}>
          {(_, i) => (
            <div class="ob-prog-dot" classList={{ active: i() <= step() }} />
          )}
        </For>
      </div>

      {/* 内容 */}
      <div class="ob-content" style={{ animation: 'obIn 0.4s ease' }}>
        <div class="ob-emoji">{current().emoji}</div>
        <div class="ob-title">{current().title}</div>
        <div class="ob-sub">{current().sub}</div>
        <div class="ob-desc">{current().desc}</div>

        {/* 输入步骤 */}
        <Show when={current().hasInput}>
          <div class="ob-inputs">
            <div class="ob-input-group">
              <label class="ob-label">怎么称呼你？</label>
              <input
                class="ob-input"
                placeholder="随便起个名字..."
                value={name()}
                onInput={e => setName(e.currentTarget.value)}
              />
            </div>
            <div class="ob-input-group">
              <label class="ob-label">你是...？</label>
              <div class="ob-tags">
                {['学生', '上班族', '自由职业', '创作者', '其他'].map(t => (
                  <button
                    class="ob-tag"
                    classList={{ selected: identity() === t }}
                    onClick={() => setIdentity(identity() === t ? '' : t)}
                  >{t}</button>
                ))}
              </div>
            </div>
            <div class="ob-skip-hint">不想说也没关系，跳过就行~</div>
          </div>
        </Show>
      </div>

      {/* 按钮 */}
      <div class="ob-actions">
        <Show when={step() > 0 && !isLast()}>
          <button class="ob-btn skip" onClick={skip}>跳过，直接开始</button>
        </Show>
        <button class="ob-btn next" onClick={next}>
          {isLast() ? '开始使用' : '下一步'}
        </button>
      </div>
    </div>
  );
}
