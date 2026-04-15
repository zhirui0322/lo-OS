import { type ParentProps } from 'solid-js';
import BottomNav from './components/BottomNav';
import Companion from './components/Companion';

export default function App(props: ParentProps) {
  return (
    <>
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', "flex-direction": 'column' }}>
        {props.children}
      </div>
      <Companion />
      <BottomNav />
    </>
  );
}
