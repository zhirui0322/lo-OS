// ============ App ============

const app = {
  map: null,
  current: null,
  bubbleVisible: false,
  chatOpen: false,

  init() {
    this.map = new MapRenderer(document.getElementById('map-canvas'));
    this.load('weekend');
  },

  // ---- Page switch ----
  switchPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + page).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === page));
    if (page === 'map') this.map.resize();
  },

  // ---- Load scene ----
  load(key) {
    const s = SCENES[key];
    if (!s) return;
    this.current = key;
    this.dismissBubble();
    this.closeChatPanel();

    // Header
    document.getElementById('map-loc-name').textContent = s.location;
    document.getElementById('map-time').textContent = s.time;

    // Companion
    document.getElementById('companion-action-label').textContent = s.companion.action;

    // Map
    this.map.setData(s.map.markers, s.map.path, s.map.current);

    // Events
    this.renderEvents(s.events);

    // Memory blocks (shared + scene inference)
    this.renderMemory(s.inference);

    // Bubble (delayed)
    if (s.bubble) {
      setTimeout(() => {
        if (this.current === key) this.showBubble(s.bubble);
      }, 1200);
    }

    document.getElementById('mock-menu').classList.add('hidden');
    this.switchPage('map');
  },

  // ---- Events ----
  renderEvents(events) {
    const el = document.getElementById('events-list');
    document.getElementById('event-count').textContent = events.length;
    el.innerHTML = events.map(e => {
      const confCls = e.conf >= 80 ? 'conf-h' : e.conf >= 50 ? 'conf-m' : e.conf > 0 ? 'conf-l' : 'conf-u';
      return `<div class="ev-item">
        <div class="ev-time">${e.time}</div>
        <div class="ev-dot" style="background:${e.dot}"></div>
        <div class="ev-body">
          <div class="ev-title">${e.title}</div>
          ${e.sub ? `<div class="ev-sub">${e.sub}</div>` : ''}
          <span class="ev-tag ${e.tag}">${e.tagText}</span>
        </div>
        <div class="ev-conf ${confCls}">${e.conf > 0 ? e.conf + '%' : '?'}</div>
      </div>`;
    }).join('');
  },

  // ---- Memory ----
  renderMemory(inference) {
    // Places
    const pl = document.getElementById('places-list');
    document.getElementById('place-count').textContent = MEMORY.places.length;
    pl.innerHTML = MEMORY.places.map(p =>
      `<div class="place-item">
        <div class="place-icon">${p.icon}</div>
        <div class="place-info">
          <div class="place-name">${p.name}</div>
          <div class="place-detail">${p.detail}</div>
        </div>
        <div class="place-visits">${p.visits}</div>
      </div>`
    ).join('');

    // Social
    const sl = document.getElementById('social-list');
    sl.innerHTML = MEMORY.social.map(s =>
      `<div class="social-item">
        <div class="social-avatar" style="background:rgba(192,132,252,0.12)">${s.avatar}</div>
        <div class="social-info">
          <div class="social-name">${s.name}</div>
          <div class="social-detail">${s.detail}</div>
        </div>
        <span class="social-tag">${s.tag}</span>
      </div>`
    ).join('');

    // Goals
    const gl = document.getElementById('goals-list');
    gl.innerHTML = MEMORY.goals.map(g =>
      `<div class="goal-item">
        <div class="goal-title">${g.title}</div>
        <div class="goal-detail">${g.detail}</div>
        <div class="goal-progress"><div class="goal-bar" style="width:${g.progress * 100}%;background:${g.color}"></div></div>
      </div>`
    ).join('');

    // Habits
    const hl = document.getElementById('habits-list');
    hl.innerHTML = MEMORY.habits.map(h =>
      `<div class="habit-item">
        <div class="habit-text">${h.text}</div>
        <div class="habit-src">${h.src}</div>
      </div>`
    ).join('');

    // Inference
    const il = document.getElementById('inference-block');
    il.innerHTML = inference.dims.map(d => {
      const cls = { h: 'conf-h', m: 'conf-m', l: 'conf-l', u: 'conf-u' }[d.level];
      return `<div class="inf-dim">
        <div class="inf-icon">${d.icon}</div>
        <div class="inf-label">${d.label}</div>
        <div class="inf-value">${d.value}</div>
        <div class="inf-conf ${cls}">${d.conf > 0 ? d.conf + '%' : '?'}</div>
      </div>`;
    }).join('') + `<div class="inf-reason">${inference.reason}</div>`;
  },

  // ---- Bubble ----
  showBubble(data) {
    this.bubbleVisible = true;
    this.currentBubble = data;
    document.getElementById('comp-bubble-text').textContent = data.text;
    document.getElementById('comp-bubble-reason').textContent = data.reason || '';

    const rEl = document.getElementById('comp-bubble-replies');
    rEl.innerHTML = '';
    data.replies.forEach(r => {
      const btn = document.createElement('button');
      btn.className = 'reply-btn ' + (r.type || '');
      btn.textContent = r.text;
      btn.onclick = () => this.onReply(r.text);
      rEl.appendChild(btn);
    });

    document.getElementById('companion-bubble').classList.remove('hidden');
  },

  dismissBubble() {
    this.bubbleVisible = false;
    document.getElementById('companion-bubble').classList.add('hidden');
  },

  onReply(text) {
    this.dismissBubble();
    this.openChatWith(text);
  },

  // ---- Companion Chat ----
  toggleCompanionChat() {
    if (this.chatOpen) {
      this.closeChatPanel();
    } else {
      this.dismissBubble();
      this.chatOpen = true;
      document.getElementById('companion-chat').classList.remove('hidden');
      const msgs = document.getElementById('comp-chat-messages');
      if (msgs.children.length === 0) {
        this.addMsg('comp', '在呢~ 有什么事？');
      }
    }
  },

  closeChatPanel() {
    this.chatOpen = false;
    document.getElementById('companion-chat').classList.add('hidden');
    document.getElementById('comp-chat-messages').innerHTML = '';
  },

  openChatWith(userText) {
    this.chatOpen = true;
    document.getElementById('companion-chat').classList.remove('hidden');
    const msgs = document.getElementById('comp-chat-messages');
    msgs.innerHTML = '';
    setTimeout(() => {
      this.addMsg('user', userText);
      setTimeout(() => {
        const resp = this.getResponse(userText);
        this.addMsg('comp', resp);
      }, 600);
    }, 200);
  },

  addMsg(role, text) {
    const el = document.createElement('div');
    el.className = 'cc-msg ' + role;
    el.textContent = text;
    const msgs = document.getElementById('comp-chat-messages');
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
  },

  sendCompanionChat() {
    const input = document.getElementById('comp-chat-input');
    const t = input.value.trim();
    if (!t) return;
    this.addMsg('user', t);
    input.value = '';
    setTimeout(() => {
      const resps = ['嗯嗯，记住了~', '了解！', '好的~', '没问题！', '知道了！'];
      this.addMsg('comp', resps[Math.floor(Math.random() * resps.length)]);
    }, 600 + Math.random() * 400);
  },

  getResponse(text) {
    const map = {
      '知道了': '好嘞！到了教室帮你安静下来~',
      '不去了': '行，那算法作业后天交，趁今天有空先搞？',
      '好 提醒我': '没问题，下课了提醒你。重点在第5章~',
      '晚上出去吃': '北门新开的烤肉评价不错，走路6分钟~',
      '去吃麻辣烫': '好嘞！北门方向走，右手边第二家~',
      '直接回宿舍': '也行，路上注意安全~',
      '你说得对 睡了': '明早 7:30 叫你。晚安💤',
      '再打一局': '……2:40 我必须来拉你。',
      '对 差点忘了': '还好提醒了！看看相机配件？他喜欢摄影嘛~',
      '帮我想想送啥': '相机背带或镜头盖？实用有心意，200以内~',
      '告诉你': '好呀！这是哪呢？给它起个名字吧~',
      '再躺会~': '哈哈享受周末~ 想动了叫我！',
      '出去走走': '公园樱花开了🌸 走路15分钟，带杯咖啡？',
      '嗯 在赶作业': '了解！安心写，这个明天交，时间够~',
      '不舒服': '好好休息！要不帮你设个吃药提醒？',
      '别管~': '好好好~ 🤫',
      '有啥推荐': '1. 公园樱花🌸 2. 万达有新展 3. 校园跑个步？',
      '还有别的吗': '食堂三楼砂锅粉到10点，或者直接点外卖？',
      '只是路过': '了解，那我不标记了。需要的时候叫我~',
      '不想说': '没关系！随时可以告诉我~',
      '明天再说': '行，明天中午再提醒你一次？别忘了哦~',
    };
    return map[text] || '好的，记住了~';
  },

  // ---- Add Place (placeholder) ----
  promptAddPlace() {
    const name = prompt('给这个地点起个名字:');
    if (name) {
      alert('已标记: ' + name + '\n（Demo 模式，实际版本会保存到地点记忆中）');
    }
  }
};

// Boot
document.addEventListener('DOMContentLoaded', () => app.init());
