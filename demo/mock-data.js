// ============ Mock Data ============

// 持久记忆数据 — 跨场景共享
const MEMORY = {
  places: [
    { icon: '🏠', name: '宿舍 5 栋', detail: '302 室 · WiFi "宿舍5楼"', visits: 'lv.MAX · 每天', sentiment: '大本营' },
    { icon: '🏫', name: '教学楼 B · 203', detail: '数据结构 / 编译原理', visits: '本周 3 次', sentiment: '重要课在这' },
    { icon: '🏫', name: '教学楼 A · 101', detail: '高数 / 线代', visits: '本周 2 次', sentiment: '' },
    { icon: '🍜', name: '食堂', detail: '一楼麻辣烫 / 三楼砂锅粉', visits: '本周 5 次', sentiment: '常去' },
    { icon: '📚', name: '图书馆 2F', detail: '靠窗位置', visits: '本周 1 次', sentiment: '安静' },
    { icon: '🚪', name: '北门', detail: '烤肉店 · 麻辣烫（新开）', visits: '上次: 4/8', sentiment: '' },
  ],
  social: [
    { name: '小李', avatar: '🧑', relation: '好友 · 室友', detail: '🎂 生日 4/16 · 喜欢摄影 · 约了明晚打球', tag: '亲密' },
    { name: '张老师', avatar: '👨‍🏫', relation: '数据结构课', detail: '下周有小测', tag: '老师' },
    { name: '王同学', avatar: '👩', relation: '同班', detail: '上次合作: 小组讨论 4/5', tag: '同学' },
  ],
  goals: [
    { title: '高数不能挂', detail: '自己说的 · 期末 6/20', progress: 0.4, color: '#f87171' },
    { title: '算法作业', detail: '4/16 截止 · 已完成约 60%', progress: 0.6, color: '#fbbf24' },
    { title: '给小李买生日礼物', detail: '4/16 前 · 还没买', progress: 0, color: '#c084fc' },
  ],
  habits: [
    { text: '数据结构课有时不想去', src: '对话沉淀 · 4/11' },
    { text: '午饭经常点外卖', src: '行为统计' },
    { text: '晚上 11 点后还在用手机', src: '屏幕记录' },
    { text: '周三晚想吃烧烤', src: '对话 · 4/12' },
    { text: '周末喜欢睡懒觉', src: '行为统计' },
  ]
};

// 场景数据
const SCENES = {

  'weekend': {
    time: '10:30',
    location: '宿舍 5 栋',
    companion: { action: '悠闲地喝茶 ☕', state: 'relaxed' },
    map: {
      current: { x: 0.15, y: 0.62 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home', isCurrent: true },
        { x: 0.6, y: 0.15, label: '教学楼B', type: 'school' },
        { x: 0.48, y: 0.4, label: '食堂', type: 'food' },
        { x: 0.8, y: 0.39, label: '图书馆', type: 'poi' },
        { x: 0.62, y: 0.32, label: '🌸 公园', type: 'suggest' },
      ],
      path: []
    },
    bubble: {
      text: '周末早上好～今天没什么安排，外面天气不错，有什么打算吗？',
      reason: '日历无安排 · 天气晴 24°C · 精力充沛（睡了 9h）',
      replies: [
        { text: '再躺会~', type: '' },
        { text: '出去走走', type: 'primary' },
        { text: '有啥推荐', type: '' }
      ]
    },
    events: [
      { time: '01:30', title: '入睡', sub: '手机锁屏 + 无后续', dot: '#4ade80', conf: 75, tag: 'tag-inferred', tagText: '推断' },
      { time: '10:20', title: '自然醒', sub: '屏幕首次亮起', dot: '#4ade80', conf: 88, tag: 'tag-sensor', tagText: '传感器' },
      { time: '10:25', title: '刷手机', sub: '微信 → 微博 → 小红书', dot: '#c084fc', conf: 90, tag: 'tag-sensor', tagText: '传感器' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '宿舍', conf: 96, level: 'h' },
        { icon: '📅', label: '计划', value: '周末 · 无安排', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: '刷手机', conf: 80, level: 'h' },
        { icon: '💬', label: '意图', value: '未知', conf: 0, level: 'u' },
        { icon: '🔋', label: '能量', value: '高 · 睡了 9h', conf: 80, level: 'h' },
      ],
      reason: '周末无安排，用户自然醒后刷手机，所有信号一致。'
    }
  },

  'morning-rush': {
    time: '08:05',
    location: '校园 · 步行中',
    companion: { action: '也在赶路 🏃', state: 'rush' },
    map: {
      current: { x: 0.35, y: 0.52 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home' },
        { x: 0.6, y: 0.15, label: 'B203', type: 'school' },
        { x: 0.48, y: 0.4, label: '食堂', type: 'food' },
      ],
      path: [
        { x: 0.15, y: 0.62 }, { x: 0.25, y: 0.55 }, { x: 0.35, y: 0.52 }, { x: 0.6, y: 0.15 }
      ]
    },
    bubble: {
      text: '数据结构 08:30 开始，还有约 6 分钟路程。这周已缺了一节，下周有小测。',
      reason: '日历匹配 · 出勤记录本周已缺 1 次 · 小测信息来自课程群',
      replies: [
        { text: '知道了', type: 'primary' },
        { text: '不去了', type: '' },
        { text: '别管', type: '' }
      ]
    },
    events: [
      { time: '07:30', title: '起床', sub: '闹钟关闭', dot: '#4ade80', conf: 92, tag: 'tag-sensor', tagText: '传感器' },
      { time: '07:55', title: '出门', sub: 'WiFi "宿舍5楼" 断开', dot: '#4ade80', conf: 88, tag: 'tag-sensor', tagText: '传感器' },
      { time: '08:05', title: '步行前往教学楼', sub: 'GPS 移动 + 步频 110/min', dot: '#60a5fa', conf: 78, tag: 'tag-inferred', tagText: '推断' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '校园内 · 步行中', conf: 85, level: 'h' },
        { icon: '📅', label: '计划', value: '数据结构 08:30', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: '手机锁屏 · 步行', conf: 72, level: 'm' },
        { icon: '💬', label: '意图', value: '未知', conf: 0, level: 'u' },
        { icon: '🔋', label: '能量', value: '中 · 昨晚 23:40 睡', conf: 65, level: 'm' },
      ],
      reason: 'GPS 在校园内有位移，日历有课程安排，步频匹配步行。意图维无数据。'
    }
  },

  'class-boring': {
    time: '14:30',
    location: '教室 B203',
    companion: { action: '在旁边翻书 📖', state: 'reading' },
    map: {
      current: { x: 0.6, y: 0.15 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home' },
        { x: 0.6, y: 0.15, label: 'B203', type: 'school', isCurrent: true },
        { x: 0.48, y: 0.4, label: '食堂', type: 'food' },
      ],
      path: []
    },
    bubble: {
      text: '下周数据结构有小测，等下课后要不花半小时过一下重点？\n顺便今晚想吃啥？',
      reason: '不评判你上课刷手机 — 你说过这课有点无聊。提醒小测因为课程群有人提到。',
      replies: [
        { text: '好 提醒我', type: 'primary' },
        { text: '晚上出去吃', type: '' },
        { text: '别管~', type: '' }
      ]
    },
    events: [
      { time: '12:05', title: '午饭 · 食堂', sub: 'GPS 匹配食堂区域', dot: '#f87171', conf: 80, tag: 'tag-sensor', tagText: '传感器' },
      { time: '12:45', title: '午休（推测）', sub: '手机锁屏 + 历史模式', dot: '#fbbf24', conf: 58, tag: 'tag-inferred', tagText: '推断' },
      { time: '14:00', title: '到达 B203', sub: 'WiFi "教学楼3F"', dot: '#60a5fa', conf: 95, tag: 'tag-sensor', tagText: '传感器' },
      { time: '14:08', title: '开始刷微博', sub: 'App 前台', dot: '#c084fc', conf: 98, tag: 'tag-sensor', tagText: '传感器' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '教室 B203', conf: 95, level: 'h' },
        { icon: '📅', label: '计划', value: '数据结构 14:00-15:30', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: '微博活跃 22min', conf: 90, level: 'h' },
        { icon: '💬', label: '意图', value: '"这课有点无聊" (4/11)', conf: 70, level: 'm' },
        { icon: '🔋', label: '能量', value: '偏低 · 午后', conf: 60, level: 'm' },
      ],
      reason: 'WiFi 匹配教学楼3F + 日历确认有课。手机刷微博说明注意力不在课上。用户 4/11 说过"这课无聊"。'
    }
  },

  'dorm-coding': {
    time: '15:20',
    location: '宿舍 5 栋',
    companion: { action: '也在敲代码 💻', state: 'working' },
    map: {
      current: { x: 0.15, y: 0.62 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home', isCurrent: true },
        { x: 0.6, y: 0.15, label: 'B203 ⚠️', type: 'school' },
      ],
      path: []
    },
    bubble: {
      text: '今天下午数据结构没去呀？',
      reason: '定位在宿舍但日历显示有课，信息矛盾。你之前没说过今天要翘课。你的回答会帮我以后更准确。',
      replies: [
        { text: '嗯 在赶作业', type: 'primary' },
        { text: '不舒服', type: '' },
        { text: '别管~', type: '' }
      ]
    },
    events: [
      { time: '09:10', title: '打开 VS Code · hw3.cpp', sub: 'PC 端窗口', dot: '#c084fc', conf: 98, tag: 'tag-sensor', tagText: '传感器' },
      { time: '12:30', title: '外卖', sub: '美团通知"已送达"', dot: '#fbbf24', conf: 70, tag: 'tag-inferred', tagText: '推断' },
      { time: '14:00', title: '⚠️ 数据结构开始 · 未到场', sub: '日历有课但定位在宿舍 · 原因未知', dot: '#f87171', conf: 0, tag: 'tag-fail', tagText: '推断失败' },
      { time: '15:20', title: '持续编码', sub: 'VS Code 活跃', dot: '#c084fc', conf: 95, tag: 'tag-sensor', tagText: '传感器' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '宿舍', conf: 96, level: 'h' },
        { icon: '📅', label: '计划', value: '有课（未去）⚠️', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: 'VS Code hw3.cpp', conf: 95, level: 'h' },
        { icon: '💬', label: '意图', value: '未说明翘课原因', conf: 0, level: 'u' },
        { icon: '🔋', label: '能量', value: '高', conf: 75, level: 'h' },
      ],
      reason: 'WiFi 确认在宿舍，但日历有课 — 空间和计划矛盾。PC 在写作业。意图维为空，不确定翘课原因。'
    }
  },

  'after-class': {
    time: '21:32',
    location: '教学楼门口',
    companion: { action: '迎接你下课 👋', state: 'greeting' },
    map: {
      current: { x: 0.6, y: 0.22 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home' },
        { x: 0.6, y: 0.15, label: '教学楼', type: 'school' },
        { x: 0.48, y: 0.4, label: '食堂', type: 'food' },
        { x: 0.38, y: 0.55, label: '🍜 麻辣烫', type: 'suggest' },
      ],
      path: []
    },
    bubble: {
      text: '下课辛苦啦！跟你说几件事：\n🍜 楼下新开的麻辣烫，走路 3 分钟\n📝 算法作业还差 40%，后天交\n🏀 小李约了明晚打球',
      reason: 'POI 数据(附近餐饮) + DDL 统计 + 社交记录(小李)。你 4/12 说过想吃烧烤，附近没有，推荐了更近的麻辣烫。',
      replies: [
        { text: '去吃麻辣烫', type: 'primary' },
        { text: '直接回宿舍', type: '' },
        { text: '还有别的吗', type: '' }
      ]
    },
    events: [
      { time: '14:00', title: '图书馆自习', sub: 'WiFi "图书馆2F"', dot: '#c084fc', conf: 75, tag: 'tag-inferred', tagText: '推断' },
      { time: '18:00', title: '晚饭', sub: 'GPS 食堂区域', dot: '#f87171', conf: 78, tag: 'tag-sensor', tagText: '传感器' },
      { time: '19:00', title: '晚课开始', sub: '日历 + WiFi', dot: '#60a5fa', conf: 95, tag: 'tag-sensor', tagText: '传感器' },
      { time: '21:30', title: '下课', sub: 'GPS 开始移动', dot: '#4ade80', conf: 91, tag: 'tag-sensor', tagText: '传感器' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '教学楼门口', conf: 88, level: 'h' },
        { icon: '📅', label: '计划', value: '晚课刚结束', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: '手机刚亮屏', conf: 85, level: 'h' },
        { icon: '💬', label: '意图', value: '"想吃烧烤" (4/12)', conf: 65, level: 'm' },
        { icon: '🔋', label: '能量', value: '中', conf: 60, level: 'm' },
      ],
      reason: 'GPS 在教学楼，日历确认晚课刚结束。状态切换节点 — 触发"下课后"建议。'
    }
  },

  'late-night': {
    time: '02:10',
    location: '宿舍 5 栋',
    companion: { action: '困得不行了 😴', state: 'sleepy' },
    map: {
      current: { x: 0.15, y: 0.62 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home', isCurrent: true },
      ],
      path: []
    },
    bubble: {
      text: '都 2 点了还不睡！明早 9 点高数期末考，现在睡还能睡 6 小时。你自己说过"高数不能挂"，别熬了。',
      reason: '⚠️ 强干预原因：明天期末考（不可逆+极重要）+ 你自设目标"高数不能挂" + 凌晨 2 点还在游戏 + 22:15 你说"打两局就睡"但已超时 3.5h',
      replies: [
        { text: '你说得对 睡了', type: 'primary' },
        { text: '再打一局', type: 'danger' }
      ]
    },
    events: [
      { time: '22:15', title: '用户说"打两局就睡"', sub: '', dot: '#60a5fa', conf: 100, tag: 'tag-user', tagText: '用户说的' },
      { time: '22:20', title: '打开王者荣耀', sub: 'App 前台', dot: '#c084fc', conf: 98, tag: 'tag-sensor', tagText: '传感器' },
      { time: '23:30', title: '搭档提醒：该睡了', sub: '基于用户承诺 · 已超时', dot: '#fbbf24', conf: 100, tag: 'tag-inferred', tagText: '搭档' },
      { time: '23:32', title: '用户："最后一局"', sub: '', dot: '#60a5fa', conf: 100, tag: 'tag-user', tagText: '用户说的' },
      { time: '01:00', title: '仍在游戏', sub: '⚠️ 超承诺 2.5h', dot: '#f87171', conf: 98, tag: 'tag-sensor', tagText: '传感器' },
      { time: '02:10', title: '⚠️ 搭档强提醒', sub: '明天期末 · 强干预', dot: '#f87171', conf: 100, tag: 'tag-inferred', tagText: '搭档' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '宿舍', conf: 96, level: 'h' },
        { icon: '📅', label: '计划', value: '⚠️ 明天期末考', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: '王者荣耀 3.5h', conf: 98, level: 'h' },
        { icon: '💬', label: '意图', value: '"高数不能挂" + "两局就睡"', conf: 80, level: 'h' },
        { icon: '🔋', label: '能量', value: '严重不足', conf: 70, level: 'm' },
      ],
      reason: '⚠️ 明天期末 + 用户目标"不能挂" + 承诺"两局就睡"已超时 + 凌晨 2 点。'
    }
  },

  'birthday': {
    time: '20:00',
    location: '宿舍 5 栋',
    companion: { action: '在想事情 🤔', state: 'thinking' },
    map: {
      current: { x: 0.15, y: 0.62 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home', isCurrent: true },
      ],
      path: []
    },
    bubble: {
      text: '小李后天生日，你之前说要准备礼物。看你这几天一直在赶项目——要不今晚网上选一个？他喜欢摄影，送个配件？明天还来得及到。',
      reason: '后天 4/16 小李生日 · 你 4/10 说要买礼物 · 过去 4 天无购物行为 · 摄影爱好来自 3/15 对话',
      replies: [
        { text: '对 差点忘了', type: 'primary' },
        { text: '帮我想想送啥', type: '' },
        { text: '明天再说', type: 'warn' }
      ]
    },
    events: [
      { time: '10:00', title: '开始做项目 · Figma', sub: 'PC 端', dot: '#c084fc', conf: 95, tag: 'tag-sensor', tagText: '传感器' },
      { time: '12:30', title: '外卖', sub: '饿了么"已送达"', dot: '#fbbf24', conf: 72, tag: 'tag-inferred', tagText: '推断' },
      { time: '20:00', title: '搭档提醒：小李生日', sub: '后天 · 你说过要买礼物 · 至今无购物行为', dot: '#60a5fa', conf: 100, tag: 'tag-inferred', tagText: '搭档' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '宿舍', conf: 96, level: 'h' },
        { icon: '📅', label: '计划', value: '小李后天生日', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: 'Figma 赶项目', conf: 92, level: 'h' },
        { icon: '💬', label: '意图', value: '"要买礼物" (4/10)', conf: 85, level: 'h' },
        { icon: '🔋', label: '能量', value: '中', conf: 55, level: 'm' },
      ],
      reason: '小李后天生日 + 你 4/10 承诺买礼物 + 这几天无购物行为 + 再不买来不及。'
    }
  },

  'unknown': {
    time: '16:45',
    location: '未知区域',
    companion: { action: '四处张望 👀', state: 'curious' },
    map: {
      current: { x: 0.8, y: 0.55 },
      markers: [
        { x: 0.15, y: 0.62, label: '宿舍', type: 'home' },
        { x: 0.8, y: 0.55, label: '❓ 未知', type: 'unknown' },
      ],
      path: [
        { x: 0.15, y: 0.62 }, { x: 0.35, y: 0.6 }, { x: 0.55, y: 0.58 }, { x: 0.8, y: 0.55 }
      ]
    },
    bubble: {
      text: '到了一个新地方？我没有这里的信息。方便告诉我这是哪吗？起个名字的话，下次来我就认识了~',
      reason: '❌ 推断失败：这个地点没有历史数据，GPS 有定位但无匹配围栏。诚实地说 — 我不知道你在哪。',
      replies: [
        { text: '告诉你', type: 'primary' },
        { text: '只是路过', type: '' },
        { text: '不想说', type: '' }
      ]
    },
    events: [
      { time: '14:00', title: '离开宿舍', sub: 'WiFi 断开', dot: '#4ade80', conf: 88, tag: 'tag-sensor', tagText: '传感器' },
      { time: '14:10', title: '乘坐交通（推测）', sub: 'GPS 速度 > 30km/h', dot: '#fbbf24', conf: 45, tag: 'tag-inferred', tagText: '推断' },
      { time: '14:25', title: '⚠️ 信号丢失 15min', sub: '可能在地下', dot: '#f87171', conf: 0, tag: 'tag-fail', tagText: '断裂' },
      { time: '14:45', title: '到达未知区域', sub: '❌ 无匹配围栏 · 推断失败', dot: '#f87171', conf: 15, tag: 'tag-fail', tagText: '失败' },
    ],
    inference: {
      dims: [
        { icon: '📍', label: '空间', value: '❌ 未知（首次到达）', conf: 15, level: 'l' },
        { icon: '📅', label: '计划', value: '无安排', conf: 100, level: 'h' },
        { icon: '👆', label: '行为', value: '手机偶尔使用', conf: 50, level: 'm' },
        { icon: '💬', label: '意图', value: '完全未知', conf: 0, level: 'u' },
        { icon: '🔋', label: '能量', value: '未知', conf: 0, level: 'u' },
      ],
      reason: '❌ 这个地点从未来过，无历史数据，GPS 有定位但无法识别。需要你告诉我。'
    }
  }
};
