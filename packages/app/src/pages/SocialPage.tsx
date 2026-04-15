import { createSignal, onMount, For, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { getDB, saveDB } from '../services/db';
import { store } from '../services/store';
import './SocialPage.css';

interface Person {
  id: string; name: string; avatar: string;
  relationship_type: string; intimacy_level: number;
  birthday: string | null; notes: string; last_interaction: number | null;
}

export default function SocialPage() {
  const nav = useNavigate();
  const [people, setPeople] = createSignal<Person[]>([]);
  const [adding, setAdding] = createSignal(false);
  const [newName, setNewName] = createSignal('');
  const [newType, setNewType] = createSignal('');
  const [selected, setSelected] = createSignal<Person | null>(null);

  onMount(() => {
    const wait = () => { if (store.dbReady()) load(); else setTimeout(wait, 100); };
    wait();
  });

  function load() {
    try {
      const rows = getDB().exec('SELECT * FROM relationships ORDER BY intimacy_level DESC');
      if (rows.length) setPeople(rows[0].values.map(r => {
        const o: any = {}; rows[0].columns.forEach((c, i) => o[c] = r[i]); return o as Person;
      }));
    } catch {}
  }

  function addPerson() {
    const n = newName().trim();
    if (!n) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    getDB().run(
      'INSERT INTO relationships (id,name,avatar,relationship_type,intimacy_level,created_at) VALUES (?,?,?,?,?,?)',
      [id, n, '👤', newType() || '联系人', 0.5, Date.now()]
    );
    saveDB();
    setAdding(false); setNewName(''); setNewType('');
    load();
  }

  function deletePerson(id: string) {
    if (!confirm('删除这个联系人？')) return;
    getDB().run('DELETE FROM relationships WHERE id=?', [id]);
    saveDB(); setSelected(null); load();
  }

  function intimacyLabel(l: number) {
    if (l >= 0.8) return '亲密';
    if (l >= 0.5) return '熟悉';
    if (l >= 0.3) return '认识';
    return '点头之交';
  }

  function intimacyColor(l: number) {
    if (l >= 0.8) return 'var(--plum)';
    if (l >= 0.5) return 'var(--sage)';
    return 'var(--ink3)';
  }

  function birthdayStatus(b: string | null) {
    if (!b) return null;
    const [mm, dd] = b.split('-').map(Number);
    const today = new Date();
    const diff = (mm - (today.getMonth() + 1)) * 30 + (dd - today.getDate());
    if (diff === 0) return '🎂 今天生日！';
    if (diff === 1) return '🎂 明天生日';
    if (diff === 2) return '🎂 后天生日';
    if (diff > 0 && diff <= 7) return `🎂 ${diff}天后生日`;
    return `🎂 ${mm}月${dd}日`;
  }

  return (
    <div class="soc-page">
      <div class="soc-header">
        <button class="soc-back" onClick={() => nav('/memory')}>← 记忆</button>
        <span class="soc-title">社交关系</span>
        <button class="soc-add-btn" onClick={() => setAdding(true)}>+</button>
      </div>

      <div class="soc-scroll">
        {/* 添加联系人 */}
        <Show when={adding()}>
          <div class="soc-add-form">
            <input class="soc-input" placeholder="姓名" value={newName()} onInput={e => setNewName(e.currentTarget.value)} />
            <input class="soc-input" placeholder="关系（朋友/同学/家人...）" value={newType()} onInput={e => setNewType(e.currentTarget.value)} />
            <div class="soc-add-actions">
              <button class="soc-btn cancel" onClick={() => setAdding(false)}>取消</button>
              <button class="soc-btn confirm" onClick={addPerson}>添加</button>
            </div>
          </div>
        </Show>

        {/* 列表 */}
        <Show when={people().length > 0} fallback={
          <div class="soc-empty">还没有联系人，点右上角 + 添加吧~</div>
        }>
          <For each={people()}>
            {(p) => (
              <div class="soc-card" classList={{ expanded: selected()?.id === p.id }} onClick={() => setSelected(selected()?.id === p.id ? null : p)}>
                <div class="soc-card-main">
                  <div class="soc-avatar" style={{ background: `color-mix(in srgb, ${intimacyColor(p.intimacy_level)} 15%, var(--parchment))` }}>
                    {p.avatar}
                  </div>
                  <div class="soc-info">
                    <div class="soc-name">{p.name}</div>
                    <div class="soc-type">{p.relationship_type}</div>
                  </div>
                  <div class="soc-right">
                    <span class="soc-intimacy" style={{ color: intimacyColor(p.intimacy_level) }}>{intimacyLabel(p.intimacy_level)}</span>
                    <Show when={birthdayStatus(p.birthday)}>
                      {(s) => <span class="soc-birthday">{s()}</span>}
                    </Show>
                  </div>
                </div>

                {/* 展开详情 */}
                <Show when={selected()?.id === p.id}>
                  <div class="soc-detail">
                    <Show when={p.birthday}>
                      <div class="soc-detail-row">
                        <span class="soc-detail-label">生日</span>
                        <span class="soc-detail-value">{p.birthday}</span>
                      </div>
                    </Show>
                    <div class="soc-detail-row">
                      <span class="soc-detail-label">亲密度</span>
                      <span class="soc-detail-value">{Math.round(p.intimacy_level * 100)}%</span>
                    </div>
                    <div class="soc-detail-row">
                      <span class="soc-detail-label">关系</span>
                      <span class="soc-detail-value">{p.relationship_type}</span>
                    </div>
                    <button class="soc-delete" onClick={(e) => { e.stopPropagation(); deletePerson(p.id); }}>删除联系人</button>
                  </div>
                </Show>
              </div>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
}
