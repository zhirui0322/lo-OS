import { useLocation, A } from '@solidjs/router';
import './BottomNav.css';

export default function BottomNav() {
  const loc = useLocation();
  return (
    <nav class="bnav">
      <A href="/" class="bnav-item" classList={{ on: loc.pathname === '/' }}>
        <span class="bnav-icon">🗺</span>
        <span class="bnav-label">地图</span>
      </A>
      <A href="/events" class="bnav-item" classList={{ on: loc.pathname === '/events' }}>
        <span class="bnav-icon">📋</span>
        <span class="bnav-label">事件</span>
      </A>
      <A href="/memory" class="bnav-item" classList={{ on: loc.pathname === '/memory' }}>
        <span class="bnav-icon">🧠</span>
        <span class="bnav-label">记忆</span>
      </A>
    </nav>
  );
}
