import { onMount, onCleanup } from 'solid-js';
import * as PIXI from 'pixi.js';
import './SceneOverlay.css';

/**
 * PixiJS 场景叠加层 — 渲染在地图页上方
 * 日夜光影 + 天气粒子 + 搭档精灵 + 记忆物件
 */
export default function SceneOverlay() {
  let containerRef: HTMLDivElement | undefined;
  let app: PIXI.Application | null = null;

  onMount(() => {
    if (!containerRef) return;

    app = new PIXI.Application({
      resizeTo: containerRef,
      backgroundAlpha: 0,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    containerRef.appendChild(app.view as HTMLCanvasElement);

    const w = app.screen.width;
    const h = app.screen.height;

    // ---- 日夜光影覆盖层 ----
    const ambientLayer = new PIXI.Graphics();
    app.stage.addChild(ambientLayer);

    // ---- 粒子容器 ----
    const particleContainer = new PIXI.Container();
    app.stage.addChild(particleContainer);

    // 粒子
    const particles: { g: PIXI.Graphics; vx: number; vy: number; life: number; type: string }[] = [];
    spawnParticles(particleContainer, particles, w, h);

    // 动画循环
    let time = 0;
    app.ticker.add(() => {
      time += 0.016;
      updateAmbient(ambientLayer, w, h);
      updateParticles(particles, w, h, time);
    });
  });

  onCleanup(() => {
    app?.destroy(true);
  });

  return <div ref={containerRef} class="scene-overlay" />;
}

// ---- 日夜光影 ----
function updateAmbient(g: PIXI.Graphics, w: number, h: number) {
  g.clear();
  const hour = new Date().getHours();
  const min = new Date().getMinutes();
  const t = hour + min / 60;

  let alpha = 0;
  let color = 0x000000;

  if (t >= 6 && t < 8) {
    // 晨光 — 暖黄
    alpha = 0.06 * (1 - (t - 6) / 2);
    color = 0xffd080;
  } else if (t >= 8 && t < 17) {
    // 白天 — 几乎透明
    alpha = 0.01;
    color = 0xfff8e0;
  } else if (t >= 17 && t < 19) {
    // 黄昏 — 橙色
    alpha = 0.04 + 0.06 * ((t - 17) / 2);
    color = 0xff8040;
  } else if (t >= 19 && t < 22) {
    // 夜晚渐暗
    alpha = 0.08 + 0.12 * ((t - 19) / 3);
    color = 0x1a1040;
  } else if (t >= 22 || t < 2) {
    // 深夜
    alpha = 0.2;
    color = 0x0a0820;
  } else if (t >= 2 && t < 6) {
    // 凌晨
    alpha = 0.18 - 0.12 * ((t - 2) / 4);
    color = 0x101030;
  }

  g.beginFill(color, alpha);
  g.drawRect(0, 0, w, h);
  g.endFill();

  // 窗户光斑（夜间）
  if (t >= 19 || t < 6) {
    const glowAlpha = 0.03 + 0.02 * Math.sin(Date.now() / 2000);
    g.beginFill(0xfff0b0, glowAlpha);
    g.drawCircle(w * 0.85, h * 0.15, 40);
    g.endFill();
  }
}

// ---- 粒子系统 ----
function spawnParticles(
  container: PIXI.Container,
  particles: { g: PIXI.Graphics; vx: number; vy: number; life: number; type: string }[],
  w: number, h: number
) {
  const hour = new Date().getHours();

  // 灰尘/光斑（白天）
  if (hour >= 8 && hour < 18) {
    for (let i = 0; i < 12; i++) {
      const g = new PIXI.Graphics();
      g.beginFill(0xffd89b, 0.08 + Math.random() * 0.08);
      g.drawCircle(0, 0, 1 + Math.random() * 1.5);
      g.endFill();
      g.x = Math.random() * w;
      g.y = Math.random() * h * 0.6;
      container.addChild(g);
      particles.push({
        g, vx: -0.05 + Math.random() * 0.1, vy: 0.08 + Math.random() * 0.12,
        life: Math.random() * Math.PI * 2, type: 'dust'
      });
    }
  }

  // 萤火虫（夜晚）
  if (hour >= 19 || hour < 5) {
    for (let i = 0; i < 8; i++) {
      const g = new PIXI.Graphics();
      g.beginFill(0xffee88, 0.6);
      g.drawCircle(0, 0, 1.5);
      g.endFill();
      // glow
      const glow = new PIXI.Graphics();
      glow.beginFill(0xffee88, 0.1);
      glow.drawCircle(0, 0, 6);
      glow.endFill();
      const c = new PIXI.Container();
      c.addChild(glow, g);
      c.x = Math.random() * w;
      c.y = h * 0.3 + Math.random() * h * 0.5;
      container.addChild(c);
      particles.push({
        g: c as any, vx: 0, vy: 0,
        life: Math.random() * Math.PI * 2, type: 'firefly'
      });
    }
  }

  // 星星（深夜）
  if (hour >= 21 || hour < 5) {
    for (let i = 0; i < 20; i++) {
      const g = new PIXI.Graphics();
      g.beginFill(0xffffff, 0.15 + Math.random() * 0.3);
      g.drawCircle(0, 0, 0.3 + Math.random() * 0.8);
      g.endFill();
      g.x = Math.random() * w;
      g.y = Math.random() * h * 0.25;
      container.addChild(g);
      particles.push({
        g, vx: 0, vy: 0,
        life: Math.random() * Math.PI * 2, type: 'star'
      });
    }
  }
}

function updateParticles(
  particles: { g: any; vx: number; vy: number; life: number; type: string }[],
  w: number, h: number, time: number
) {
  for (const p of particles) {
    p.life += 0.015;
    switch (p.type) {
      case 'dust':
        p.g.x += p.vx;
        p.g.y += p.vy;
        p.g.alpha = 0.06 + 0.06 * Math.sin(p.life * 2);
        if (p.g.y > h * 0.7) { p.g.y = -5; p.g.x = Math.random() * w; }
        break;
      case 'firefly':
        p.g.x += Math.sin(p.life * 0.7) * 0.4;
        p.g.y += Math.cos(p.life * 0.5) * 0.3;
        p.g.alpha = 0.3 + 0.7 * Math.abs(Math.sin(p.life * 1.2));
        break;
      case 'star':
        p.g.alpha = 0.1 + 0.35 * Math.abs(Math.sin(p.life * (0.5 + Math.random() * 0.3)));
        break;
    }
  }
}

