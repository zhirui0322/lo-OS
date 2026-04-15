import { onMount, onCleanup, createSignal } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { locationRepo } from '../services/db';
import { store } from '../services/store';
import SceneOverlay from '../components/SceneOverlay';
import { daemonConnected, daemonStatus } from '../services/daemon';
import './MapPage.css';

export default function MapPage() {
  let canvasRef: HTMLCanvasElement | undefined;
  let nameInputRef: HTMLInputElement | undefined;
  let menuRef: HTMLDivElement | undefined;
  let confirmBtnRef: HTMLButtonElement | undefined;
  let cancelBtnRef: HTMLButtonElement | undefined;
  let renderer: MapRenderer | null = null;
  const nav = useNavigate();
  const [locName, setLocName] = createSignal('宿舍 5 栋');
  const [time, setTime] = createSignal('');
  const [menuVisible, setMenuVisible] = createSignal(false);
  const [menuPos, setMenuPos] = createSignal({ px: 0, py: 0, mapX: 0, mapY: 0 });

  function updateTime() {
    const d = new Date();
    setTime(`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`);
  }

  function loadLocations() {
    if (!renderer) return;
    const locs = locationRepo.getAll();
    const markers = locs.map(l => ({
      id: l.id, x: l.x, y: l.y, label: l.name, type: l.markerType, isCurrent: l.markerType === 'home',
    }));
    const home = locs.find(l => l.markerType === 'home');
    const cur = home ? { x: home.x, y: home.y } : locs.length ? { x: locs[0].x, y: locs[0].y } : { x: 0.5, y: 0.5 };
    if (home) setLocName(home.name);
    renderer.set(markers, [], cur);
    renderer.onMarkerClick = (id: string) => nav(`/location/${id}`);
  }

  function openMenu(clientX: number, clientY: number, mapX: number, mapY: number) {
    setMenuPos({ px: clientX, py: clientY, mapX, mapY });
    setMenuVisible(true);
    setTimeout(() => { if (nameInputRef) { nameInputRef.value = ''; nameInputRef.focus(); } }, 50);
  }

  function closeMenu() {
    setMenuVisible(false);
  }

  function handleConfirm() {
    const val = nameInputRef?.value?.trim();
    if (!val) { nameInputRef?.focus(); return; }
    const { mapX, mapY } = menuPos();
    locationRepo.create({ name: val, x: mapX, y: mapY, markerType: 'poi' });
    closeMenu();
    loadLocations();
  }

  // 全局点击关闭菜单（排除菜单自身）— 冒泡阶段
  function onDocClick(e: MouseEvent) {
    if (menuVisible() && menuRef && !menuRef.contains(e.target as Node)) {
      closeMenu();
    }
  }

  onMount(() => {
    updateTime();
    const timer = setInterval(updateTime, 30000);
    document.addEventListener('mousedown', onDocClick);

    // 原生绑定按钮事件，绕开 SolidJS 事件委托
    // 用 setTimeout 确保 DOM 已渲染
    setTimeout(() => {
      document.querySelector('.ctx-btn.confirm')?.addEventListener('click', (e) => { e.stopPropagation(); handleConfirm(); });
      document.querySelector('.ctx-btn.cancel')?.addEventListener('click', (e) => { e.stopPropagation(); closeMenu(); });
    }, 0);

    if (canvasRef) {
      renderer = new MapRenderer(canvasRef);

      canvasRef.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const rect = canvasRef!.getBoundingClientRect();
        openMenu(e.clientX, e.clientY,
          (e.clientX - rect.left) / rect.width,
          (e.clientY - rect.top) / rect.height);
      });

      let lpTimer = 0;
      let ts = { x: 0, y: 0 };
      canvasRef.addEventListener('touchstart', (e) => {
        const t = e.touches[0]; ts = { x: t.clientX, y: t.clientY };
        lpTimer = window.setTimeout(() => {
          const rect = canvasRef!.getBoundingClientRect();
          openMenu(t.clientX, t.clientY,
            (t.clientX - rect.left) / rect.width,
            (t.clientY - rect.top) / rect.height);
        }, 500);
      }, { passive: true });
      canvasRef.addEventListener('touchmove', (e) => {
        if (Math.hypot(e.touches[0].clientX - ts.x, e.touches[0].clientY - ts.y) > 10) clearTimeout(lpTimer);
      }, { passive: true });
      canvasRef.addEventListener('touchend', () => clearTimeout(lpTimer));

      if (store.dbReady()) loadLocations();
      else {
        const ck = setInterval(() => { if (store.dbReady()) { clearInterval(ck); loadLocations(); } }, 100);
      }
    }

    onCleanup(() => {
      clearInterval(timer);
      document.removeEventListener('mousedown', onDocClick);
      renderer?.destroy();
    });
  });

  return (
    <div class="map-page">
      <div class="map-header">
        <div class="map-loc">
          <div class="map-loc-dot" />
          <span class="map-loc-name">{locName()}</span>
        </div>
        <div class="map-status-right">
          <div class="daemon-badge" classList={{ on: daemonConnected() }} title={daemonStatus()}>
            <span class="daemon-dot" />
            <span class="daemon-text">{daemonConnected() ? 'Daemon' : '离线'}</span>
          </div>
          <div class="map-time">{time()}</div>
        </div>
      </div>
      <div class="map-wrap">
        <canvas ref={canvasRef} class="map-canvas" />
        <SceneOverlay />
      </div>

      {/* 上下文菜单 — 始终在 DOM 中，用 CSS 控制显隐 */}
      <div
        ref={menuRef}
        class="map-ctx-menu"
        classList={{ visible: menuVisible() }}
        style={{ left: `${menuPos().px}px`, top: `${menuPos().py}px` }}
      >
        <div class="ctx-title">在此标记地点</div>
        <input
          ref={nameInputRef}
          class="ctx-input"
          placeholder="起个名字..."
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleConfirm();
            if (e.key === 'Escape') closeMenu();
          }}
        />
        <div class="ctx-actions">
          <button ref={cancelBtnRef} class="ctx-btn cancel">取消</button>
          <button ref={confirmBtnRef} class="ctx-btn confirm">标记</button>
        </div>
        <div class="ctx-hint">右键 / 长按空白处 = 添加地点</div>
      </div>
    </div>
  );
}

// ---- Map Renderer ----
interface Marker { id?: string; x: number; y: number; label: string; type: string; isCurrent?: boolean; }
interface Pt { x: number; y: number; }

class MapRenderer {
  private ctx: CanvasRenderingContext2D;
  private dpr: number;
  private w = 0; private h = 0;
  private markers: Marker[] = [];
  private path: Pt[] = [];
  private cur: Pt | null = null;
  private phase = 0;
  private raf = 0;
  public onMarkerClick: ((id: string) => void) | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.dpr = devicePixelRatio || 1;
    this.resize();
    window.addEventListener('resize', this.resizeHandler);
    canvas.addEventListener('click', this.clickHandler);
  }

  private resizeHandler = () => this.resize();
  private clickHandler = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) / rect.width;
    const my = (e.clientY - rect.top) / rect.height;
    let closest: Marker | null = null;
    let minDist = 0.05;
    for (const m of this.markers) {
      if (m.isCurrent) continue;
      const d = Math.hypot(m.x - mx, m.y - my);
      if (d < minDist) { minDist = d; closest = m; }
    }
    if (closest?.id && this.onMarkerClick) this.onMarkerClick(closest.id);
  };

  resize() {
    const r = this.canvas.parentElement!.getBoundingClientRect();
    this.canvas.width = r.width * this.dpr; this.canvas.height = r.height * this.dpr;
    this.canvas.style.width = r.width + 'px'; this.canvas.style.height = r.height + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.w = r.width; this.h = r.height; this.draw();
  }

  set(markers: Marker[], path: Pt[], cur?: Pt) {
    this.markers = markers; this.path = path; this.cur = cur || null;
    if (this.raf) cancelAnimationFrame(this.raf);
    const tick = () => { this.phase += 0.018; this.draw(); this.raf = requestAnimationFrame(tick); };
    tick();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resizeHandler);
    this.canvas.removeEventListener('click', this.clickHandler);
  }

  private draw() {
    const { ctx: c, w, h } = this;
    c.fillStyle = '#e8e1d2'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(59,50,41,0.04)'; c.lineWidth = 0.5;
    for (let i = 0; i < w; i += 30) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); }
    for (let i = 0; i < h; i += 30) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    c.strokeStyle = 'rgba(59,50,41,0.07)'; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, h*.5); c.lineTo(w, h*.5); c.stroke();
    c.beginPath(); c.moveTo(w*.4, 0); c.lineTo(w*.4, h); c.stroke();
    c.lineWidth = 5; c.strokeStyle = 'rgba(59,50,41,0.04)';
    c.beginPath(); c.moveTo(w*.7, 0); c.lineTo(w*.7, h); c.stroke();
    c.beginPath(); c.moveTo(0, h*.28); c.lineTo(w, h*.28); c.stroke();
    c.beginPath(); c.moveTo(0, h*.72); c.lineTo(w, h*.72); c.stroke();
    const bs = [
      { x:.08,y:.55,w:.12,h:.14,l:'生活区',cl:'rgba(122,158,126,0.1)' },
      { x:.55,y:.10,w:.22,h:.14,l:'教学区',cl:'rgba(107,141,181,0.1)' },
      { x:.42,y:.36,w:.16,h:.1,l:'食堂区',cl:'rgba(196,115,91,0.08)' },
      { x:.75,y:.34,w:.18,h:.12,l:'图书馆',cl:'rgba(139,110,138,0.08)' },
      { x:.1,y:.28,w:.2,h:.14,l:'操场',cl:'rgba(196,154,60,0.06)' },
    ];
    bs.forEach(b => {
      const bx=b.x*w,by=b.y*h,bw=b.w*w,bh=b.h*h;
      c.fillStyle = b.cl; c.beginPath(); c.roundRect(bx,by,bw,bh,8); c.fill();
      c.strokeStyle='rgba(59,50,41,0.05)'; c.lineWidth=0.8; c.stroke();
      c.fillStyle='rgba(59,50,41,0.18)'; c.font='9px "Klee","ZCOOL XiaoWei","Noto Serif SC",serif';
      c.textAlign='center'; c.fillText(b.l,bx+bw/2,by+bh/2+3);
    });
    c.textAlign='left';
    if (this.path.length > 1) {
      c.strokeStyle='rgba(107,141,181,0.45)'; c.lineWidth=2.5;
      c.setLineDash([6,4]); c.lineDashOffset=-this.phase*25; c.lineCap='round';
      c.beginPath(); c.moveTo(this.path[0].x*w,this.path[0].y*h);
      for (let i=1;i<this.path.length;i++) c.lineTo(this.path[i].x*w,this.path[i].y*h);
      c.stroke(); c.setLineDash([]);
    }
    this.markers.forEach(m => !m.isCurrent && this.drawPin(c,m,w,h));
    if (this.cur) this.drawMe(c,this.cur,w,h);
  }

  private drawMe(c: CanvasRenderingContext2D, p: Pt, w: number, h: number) {
    const x=p.x*w,y=p.y*h,pu=Math.sin(this.phase*2);
    c.fillStyle='rgba(122,158,126,0.08)'; c.beginPath(); c.arc(x,y,22+pu*4,0,Math.PI*2); c.fill();
    c.strokeStyle='rgba(122,158,126,0.3)'; c.lineWidth=1.5; c.beginPath(); c.arc(x,y,9,0,Math.PI*2); c.stroke();
    c.fillStyle='#7a9e7e'; c.beginPath(); c.arc(x,y,5,0,Math.PI*2); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(x,y,2,0,Math.PI*2); c.fill();
  }

  private drawPin(c: CanvasRenderingContext2D, m: Marker, w: number, h: number) {
    const x=m.x*w,y=m.y*h;
    const cols:Record<string,string>={home:'#7a9e7e',school:'#6b8db5',food:'#c4735b',poi:'#c49a3c',suggest:'#d4884a',unknown:'#c4735b'};
    const cl=cols[m.type]||'#9e8e7a';
    c.fillStyle=cl; c.beginPath(); c.arc(x,y-7,5.5,Math.PI,0); c.lineTo(x,y+2); c.closePath(); c.fill();
    c.fillStyle='rgba(255,255,255,0.4)'; c.beginPath(); c.arc(x,y-7,2,0,Math.PI*2); c.fill();
    c.fillStyle='rgba(59,50,41,0.5)'; c.font='10px "Klee","Noto Serif SC",serif'; c.textAlign='center';
    c.fillText(m.label,x,y-18); c.textAlign='left';
  }
}
