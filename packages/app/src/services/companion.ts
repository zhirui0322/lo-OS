// ============ 搭档决策引擎 ============
// 基于设计文档 v2.1: 情绪阈值 + 承诺特权 + 六因子权重

import { getDB } from './db';

export interface CompanionDecision {
  shouldSpeak: boolean;
  text: string;
  reason: string;
  replies: { text: string; type: '' | 'primary' | 'warn' | 'danger' }[];
  action: string; // 搭档当前动作描述
  urgency: 'low' | 'medium' | 'high' | 'critical';
}

interface SceneContext {
  hour: number;
  dayOfWeek: number;
  isWeekend: boolean;
  location: string;
  lastSleep?: number; // 小时
  activeApp?: string;
  calendarEvent?: string;
  hasCommitment?: boolean;
  commitmentText?: string;
}

// 模拟场景上下文
export function getCurrentContext(): SceneContext {
  const now = new Date();
  return {
    hour: now.getHours(),
    dayOfWeek: now.getDay(),
    isWeekend: now.getDay() === 0 || now.getDay() === 6,
    location: getTopLocation(),
    lastSleep: 7 + Math.random() * 2,
  };
}

function getTopLocation(): string {
  try {
    const rows = getDB().exec(
      "SELECT name FROM locations WHERE marker_type = 'home' LIMIT 1"
    );
    if (rows.length && rows[0].values.length) return rows[0].values[0][0] as string;
  } catch {}
  return '未知';
}

// 搭档状态映射
export function getCompanionAction(ctx: SceneContext): string {
  const h = ctx.hour;
  if (h >= 0 && h < 7) return '睡着了 💤';
  if (h >= 7 && h < 8) return '伸懒腰中 🥱';
  if (h >= 8 && h < 12) {
    if (ctx.isWeekend) return '悠闲地喝茶 ☕';
    return '在旁边看书 📖';
  }
  if (h >= 12 && h < 13) return '在吃饭 🍚';
  if (h >= 13 && h < 14) return '有点犯困... 😴';
  if (h >= 14 && h < 18) {
    if (ctx.isWeekend) return '悠闲地听音乐 🎵';
    return '也在忙自己的事 💻';
  }
  if (h >= 18 && h < 19) return '准备晚饭 🍜';
  if (h >= 19 && h < 22) return '在旁边陪着你 🌙';
  if (h >= 22 && h < 24) return '打了个哈欠 🥱';
  return '悠闲地喝茶 ☕';
}

// 搭档主动发言决策
export function decideCompanionMessage(ctx: SceneContext): CompanionDecision | null {
  const h = ctx.hour;

  // 检查是否有未完成的目标要提醒
  const urgentGoal = checkUrgentGoals();
  if (urgentGoal) return urgentGoal;

  // 检查是否有社交提醒（生日等）
  const socialReminder = checkSocialReminders();
  if (socialReminder) return socialReminder;

  // 基于时段的常规问候/建议
  if (h >= 7 && h < 9 && !ctx.isWeekend) {
    return {
      shouldSpeak: true,
      text: '早上好~ 今天有什么安排？',
      reason: '新的一天开始，看看日历有没有重要事项',
      replies: [
        { text: '没什么特别的', type: '' },
        { text: '今天挺忙的', type: '' },
        { text: '不想动...', type: '' },
      ],
      action: '伸懒腰中 🥱',
      urgency: 'low',
    };
  }

  if (h >= 7 && h < 11 && ctx.isWeekend) {
    return {
      shouldSpeak: true,
      text: '周末早上好～ 今天没什么安排，外面天气不错，有什么打算吗？',
      reason: '周末 · 日历无安排 · 精力充沛',
      replies: [
        { text: '再躺会~', type: '' },
        { text: '出去走走', type: 'primary' },
        { text: '有啥推荐', type: '' },
      ],
      action: '悠闲地喝茶 ☕',
      urgency: 'low',
    };
  }

  if (h >= 12 && h < 13) {
    return {
      shouldSpeak: true,
      text: '该吃午饭啦，今天想吃什么？',
      reason: '饭点提醒 · 时间 12 点',
      replies: [
        { text: '去食堂', type: 'primary' },
        { text: '点外卖', type: '' },
        { text: '不饿', type: '' },
      ],
      action: '在吃饭 🍚',
      urgency: 'low',
    };
  }

  if (h >= 22 && h < 24) {
    return {
      shouldSpeak: true,
      text: '已经十点多了，今天辛苦啦。准备休息了吗？',
      reason: '夜间关怀 · 时间 ' + h + ':' + new Date().getMinutes().toString().padStart(2, '0'),
      replies: [
        { text: '准备睡了', type: 'primary' },
        { text: '再忙一会', type: '' },
        { text: '睡不着', type: '' },
      ],
      action: '打了个哈欠 🥱',
      urgency: 'low',
    };
  }

  if (h >= 0 && h < 2) {
    return {
      shouldSpeak: true,
      text: '都这么晚了还不睡呀... 明天还有事呢，早点休息吧。',
      reason: '⚠️ 深夜提醒 · 凌晨 ' + h + ' 点 · 影响明天状态',
      replies: [
        { text: '你说得对 睡了', type: 'primary' },
        { text: '再等一下', type: 'warn' },
      ],
      action: '困得不行了 😴',
      urgency: 'high',
    };
  }

  return null;
}

function checkUrgentGoals(): CompanionDecision | null {
  try {
    const rows = getDB().exec(
      "SELECT title, detail, progress, color FROM goals WHERE progress < 1.0 ORDER BY expires_at ASC LIMIT 1"
    );
    if (!rows.length || !rows[0].values.length) return null;
    const [title, detail, progress] = rows[0].values[0] as [string, string, number];
    if (progress >= 0.8) return null; // 快完成了不催

    // 只在特定时段提醒
    const h = new Date().getHours();
    if (h < 9 || h > 21) return null;

    return {
      shouldSpeak: true,
      text: `对了，「${title}」${detail ? ' · ' + detail : ''}，进度好像还没到一半，要不抽空推进一下？`,
      reason: `目标追踪 · "${title}" 进度 ${Math.round(progress * 100)}%`,
      replies: [
        { text: '好 一会看看', type: 'primary' },
        { text: '已经在做了', type: '' },
        { text: '知道了', type: '' },
      ],
      action: '在想事情 🤔',
      urgency: 'medium',
    };
  } catch { return null; }
}

function checkSocialReminders(): CompanionDecision | null {
  try {
    const rows = getDB().exec(
      "SELECT name, birthday, relationship_type FROM relationships WHERE birthday IS NOT NULL"
    );
    if (!rows.length) return null;

    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayStr = `${mm}-${dd}`;

    // 检查前后 3 天
    for (const r of rows[0].values) {
      const [name, birthday] = r as [string, string];
      if (!birthday) continue;
      const bParts = birthday.split('-');
      const bMonth = parseInt(bParts[0]), bDay = parseInt(bParts[1]);
      const diff = (bMonth - (today.getMonth() + 1)) * 30 + (bDay - today.getDate());

      if (diff >= 0 && diff <= 2) {
        const when = diff === 0 ? '今天' : diff === 1 ? '明天' : '后天';
        return {
          shouldSpeak: true,
          text: `${name}${when}生日${diff === 0 ? '！' : '，'}${diff > 0 ? '要不提前准备一下？' : '记得发个祝福哦~'}`,
          reason: `社交提醒 · ${name}生日 ${birthday} · ${when}`,
          replies: [
            { text: diff === 0 ? '谢谢提醒！' : '对 差点忘了', type: 'primary' },
            { text: '已经准备了', type: '' },
            { text: '知道了', type: '' },
          ],
          action: '在想事情 🤔',
          urgency: diff === 0 ? 'high' : 'medium',
        };
      }
    }
  } catch {}
  return null;
}

// 搭档回复逻辑
const RESPONSES: Record<string, string> = {
  '没什么特别的': '好嘞，那就轻松度过吧~',
  '今天挺忙的': '加油！需要帮你安排一下优先级吗？',
  '不想动...': '那就先躺着，想动了叫我~',
  '再躺会~': '哈哈享受周末~ 想动了叫我！',
  '出去走走': '附近公园的花开了🌸 走路 15 分钟，带杯咖啡？',
  '有啥推荐': '公园赏花🌸 · 万达有个新展 · 或者校园跑个步？',
  '去食堂': '走吧！三楼砂锅粉不错~',
  '点外卖': '行，想吃什么？我帮你想想...',
  '不饿': '那等会再吃，别太晚哦~',
  '准备睡了': '晚安～明天见💤',
  '再忙一会': '好吧，别太晚了~',
  '睡不着': '那就听会舒缓音乐？或者跟我聊聊天~',
  '你说得对 睡了': '这就对了！明天加油💪 晚安💤',
  '再等一下': '那我一会再来催你...真得睡了啊。',
  '好 一会看看': '没问题，需要帮忙理思路的话叫我~',
  '已经在做了': '哦那太好了！加油💪',
  '知道了': '嗯嗯~',
  '对 差点忘了': '还好提醒了你！想好送什么了吗？',
  '已经准备了': '不错！有心了~',
  '谢谢提醒！': '赶紧发个祝福吧！🎂',
};

export function getCompanionResponse(text: string): string {
  if (RESPONSES[text]) return RESPONSES[text];
  const fallbacks = ['嗯嗯，记住了~', '了解！', '好的~', '没问题！', '知道了！', '嗯嗯~'];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}
