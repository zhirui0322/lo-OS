import { createSignal, Show, onMount } from 'solid-js';
import './Companion.css';
import type { BubbleData } from '@lo-os/shared';
import { getCurrentContext, getCompanionAction, decideCompanionMessage, getCompanionResponse } from '../services/companion';
import { store } from '../services/store';
import { getDB, saveDB } from '../services/db';

export default function Companion() {
  const [bubbleData, setBubbleData] = createSignal<BubbleData | null>(null);
  const [chatOpen, setChatOpen] = createSignal(false);
  const [messages, setMessages] = createSignal<{ role: string; text: string }[]>([]);
  const [actionLabel, setActionLabel] = createSignal('悠闲地喝茶 ☕');

  // expose globally for other components
  (window as any).__companion = { setBubbleData, setActionLabel, setChatOpen, setMessages, addMsg };

  // 搭档自动发言
  onMount(() => {
    function trySpeak() {
      if (!store.dbReady()) return;
      const ctx = getCurrentContext();
      setActionLabel(getCompanionAction(ctx));
      const decision = decideCompanionMessage(ctx);
      if (decision && decision.shouldSpeak) {
        setBubbleData({
          text: decision.text,
          reason: decision.reason,
          replies: decision.replies,
        });
        setActionLabel(decision.action);
      }
    }
    // 首次延迟发言
    setTimeout(() => {
      if (store.dbReady()) trySpeak();
      else {
        const ck = setInterval(() => { if (store.dbReady()) { clearInterval(ck); trySpeak(); } }, 200);
      }
    }, 1500);
  });

  function addMsg(role: string, text: string) {
    setMessages(m => [...m, { role, text }]);
    // 持久化到 DB
    if (store.dbReady()) {
      try {
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        getDB().run(
          'INSERT INTO conversations (id, role, content, interaction_level, created_at) VALUES (?,?,?,?,?)',
          [id, role === 'comp' ? 'companion' : 'user', text, 'L4', Date.now()]
        );
        saveDB();
      } catch {}
    }
  }

  function dismissBubble() { setBubbleData(null); }

  function toggleChat() {
    if (chatOpen()) {
      setChatOpen(false);
      setMessages([]);
    } else {
      dismissBubble();
      setChatOpen(true);
      if (messages().length === 0) addMsg('comp', '在呢~ 有什么事？');
    }
  }

  function onReply(text: string) {
    dismissBubble();
    setChatOpen(true);
    setMessages([]);
    setTimeout(() => {
      addMsg('user', text);
      setTimeout(() => addMsg('comp', getCompanionResponse(text)), 500);
    }, 150);
  }

  function sendChat() {
    const input = document.getElementById('cc-inp') as HTMLInputElement;
    const t = input?.value.trim();
    if (!t) return;
    addMsg('user', t);
    input.value = '';
    setTimeout(() => {
      const rs = ['嗯嗯，记住了~', '了解！', '好的~', '没问题！', '知道了！'];
      addMsg('comp', rs[Math.floor(Math.random() * rs.length)]);
    }, 500 + Math.random() * 400);
  }

  return (
    <>
      <div class="comp-label">{actionLabel()}</div>
      <div class="comp-wrap">
        <Show when={bubbleData()}>
          {(data) => (
            <div class="comp-bub">
              <div class="bub-x" onClick={dismissBubble}>✕</div>
              <div class="bub-txt">{data().text}</div>
              <Show when={data().reason}><div class="bub-reason">{data().reason}</div></Show>
              <div class="bub-replies">
                {data().replies.map(r => (
                  <button class={`rpl ${r.type}`} onClick={() => onReply(r.text)}>{r.text}</button>
                ))}
              </div>
            </div>
          )}
        </Show>

        <Show when={chatOpen()}>
          <div class="comp-chat">
            <div class="cc-msgs" id="cc-msgs-el">
              {messages().map(m => (
                <div class={`ccm ${m.role === 'comp' ? 'c' : 'u'}`}>{m.text}</div>
              ))}
            </div>
            <div class="cc-inp-row">
              <input id="cc-inp" placeholder="说点什么..." onKeyDown={(e) => e.key === 'Enter' && sendChat()} />
              <button class="cc-send" onClick={sendChat}>↑</button>
            </div>
          </div>
        </Show>

        <div class="comp-av" onClick={toggleChat}>
          <div class="spirit-core" />
          <div class="spirit-ring" />
          <div class="spirit-ring r2" />
          <div class="spirit-dot d1" />
          <div class="spirit-dot d2" />
          <div class="spirit-dot d3" />
          <div class="comp-status" />
        </div>
      </div>
    </>
  );
}

// Uses companion engine for responses
