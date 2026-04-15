// ============ Navigation-style 2D Map ============

class MapRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = window.devicePixelRatio || 1;
    this.markers = [];
    this.path = [];
    this.currentPos = null;
    this.phase = 0;
    this.raf = null;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = r.width * this.dpr;
    this.canvas.height = r.height * this.dpr;
    this.canvas.style.width = r.width + 'px';
    this.canvas.style.height = r.height + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.w = r.width;
    this.h = r.height;
    this.draw();
  }

  setData(markers, path, current) {
    this.markers = markers || [];
    this.path = path || [];
    this.currentPos = current || null;
    this.startLoop();
  }

  startLoop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    const tick = () => { this.phase += 0.02; this.draw(); this.raf = requestAnimationFrame(tick); };
    tick();
  }

  draw() {
    const { ctx, w, h } = this;

    // Base
    ctx.fillStyle = '#1a1d26';
    ctx.fillRect(0, 0, w, h);

    this.drawRoads(ctx, w, h);
    this.drawBuildings(ctx, w, h);
    this.drawPath(ctx, w, h);
    this.markers.forEach(m => this.drawMarker(ctx, m, w, h));
    if (this.currentPos) this.drawCurrentLocation(ctx, this.currentPos, w, h);
  }

  drawRoads(ctx, w, h) {
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Main horizontal road
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    // Main vertical road
    ctx.beginPath();
    ctx.moveTo(w * 0.4, 0);
    ctx.lineTo(w * 0.4, h);
    ctx.stroke();

    // Secondary roads
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';

    ctx.beginPath();
    ctx.moveTo(w * 0.7, 0);
    ctx.lineTo(w * 0.7, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    ctx.lineTo(w, h * 0.28);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w, h * 0.72);
    ctx.stroke();

    // small paths
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.02)';
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.28);
    ctx.lineTo(w * 0.2, h * 0.72);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.55, h * 0.28);
    ctx.lineTo(w * 0.55, h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawBuildings(ctx, w, h) {
    const blds = [
      // 生活区
      { x: 0.08, y: 0.55, w: 0.12, h: 0.14, label: '5栋宿舍', color: 'rgba(74,222,128,0.06)' },
      { x: 0.22, y: 0.56, w: 0.1, h: 0.12, label: '6栋宿舍', color: 'rgba(74,222,128,0.04)' },
      // 教学区
      { x: 0.55, y: 0.12, w: 0.18, h: 0.12, label: '教学楼 B', color: 'rgba(96,165,250,0.06)' },
      { x: 0.42, y: 0.08, w: 0.1, h: 0.16, label: '教学楼 A', color: 'rgba(96,165,250,0.04)' },
      // 食堂
      { x: 0.42, y: 0.38, w: 0.14, h: 0.08, label: '食堂', color: 'rgba(248,113,113,0.05)' },
      // 图书馆
      { x: 0.75, y: 0.36, w: 0.16, h: 0.1, label: '图书馆', color: 'rgba(192,132,252,0.05)' },
      // 操场
      { x: 0.1, y: 0.3, w: 0.18, h: 0.12, label: '操场', color: 'rgba(251,191,36,0.04)' },
      // 校门
      { x: 0.7, y: 0.68, w: 0.12, h: 0.06, label: '北门', color: 'rgba(255,255,255,0.03)' },
    ];

    blds.forEach(b => {
      const bx = b.x * w, by = b.y * h, bw = b.w * w, bh = b.h * h;

      ctx.fillStyle = b.color;
      ctx.beginPath();
      this.roundRect(ctx, bx, by, bw, bh, 6);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 0.5;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.font = '9px -apple-system, PingFang SC, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, bx + bw / 2, by + bh / 2 + 3);
    });

    ctx.textAlign = 'left';
  }

  drawPath(ctx, w, h) {
    if (this.path.length < 2) return;

    // Dashed moving path
    ctx.strokeStyle = 'rgba(96,165,250,0.4)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = -this.phase * 30;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.path[0].x * w, this.path[0].y * h);
    for (let i = 1; i < this.path.length; i++) {
      ctx.lineTo(this.path[i].x * w, this.path[i].y * h);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawCurrentLocation(ctx, pos, w, h) {
    const x = pos.x * w, y = pos.y * h;
    const pulse = Math.sin(this.phase * 2);

    // Accuracy circle
    const radius = 24 + pulse * 4;
    ctx.fillStyle = 'rgba(96,165,250,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Outer ring
    ctx.strokeStyle = 'rgba(96,165,250,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();

    // Inner dot
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();

    // White center
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMarker(ctx, m, w, h) {
    if (m.isCurrent) return; // current drawn separately
    const x = m.x * w, y = m.y * h;

    const colors = {
      home: '#4ade80', school: '#60a5fa', food: '#f87171',
      poi: '#fbbf24', suggest: '#fb923c', unknown: '#f87171', default: '#888'
    };
    const c = colors[m.type] || colors.default;

    // Pin shape
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y - 8, 6, Math.PI, 0);
    ctx.lineTo(x, y + 2);
    ctx.closePath();
    ctx.fill();

    // Inner white dot
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(x, y - 8, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '10px -apple-system, PingFang SC, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.label, x, y - 20);

    // ? for unknown
    if (m.type === 'unknown') {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('?', x, y - 6);
    }

    ctx.textAlign = 'left';
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
