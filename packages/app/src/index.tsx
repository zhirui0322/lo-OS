import { render } from 'solid-js/web';
import { Router, Route, Navigate } from '@solidjs/router';
import './styles/global.css';
import App from './App';
import MapPage from './pages/MapPage';
import MemoryPage from './pages/MemoryPage';
import LocationDetail from './pages/LocationDetail';
import EventsPage from './pages/EventsPage';
import InferencePage from './pages/InferencePage';
import SocialPage from './pages/SocialPage';
import GoalsPage from './pages/GoalsPage';
import HabitsPage from './pages/HabitsPage';
import EmotionPage from './pages/EmotionPage';
import SettingsPage from './pages/SettingsPage';
import OnboardingPage from './pages/OnboardingPage';
import { initDB, seedMockData } from './services/db';
import { store } from './services/store';

// Init DB before render
initDB().then(() => {
  seedMockData();
  store.setDbReady(true);
});

// 是否已完成引导
const isOnboarded = () => localStorage.getItem('lo-os-onboarded') === '1';

// Onboarding 不需要底部导航和搭档浮窗
function OnboardingShell(props: any) {
  return <div style={{ height: '100%', display: 'flex', "flex-direction": 'column' }}>{props.children}</div>;
}

render(
  () => (
    <Router>
      {/* 引导页 — 独立 shell */}
      <Route path="/onboarding" component={OnboardingShell}>
        <Route path="/" component={OnboardingPage} />
      </Route>
      {/* 主应用 — 带底部导航和搭档 */}
      <Route path="/" component={App}>
        <Route path="/" component={() => isOnboarded() ? <MapPage /> : <Navigate href="/onboarding" />} />
        <Route path="/memory" component={MemoryPage} />
        <Route path="/events" component={EventsPage} />
        <Route path="/inference" component={InferencePage} />
        <Route path="/social" component={SocialPage} />
        <Route path="/goals" component={GoalsPage} />
        <Route path="/habits" component={HabitsPage} />
        <Route path="/emotions" component={EmotionPage} />
        <Route path="/settings" component={SettingsPage} />
        <Route path="/location/:id" component={LocationDetail} />
      </Route>
    </Router>
  ),
  document.getElementById('root')!
);
