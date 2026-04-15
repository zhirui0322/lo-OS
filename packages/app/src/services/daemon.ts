// ============ Daemon WebSocket 客户端 ============
// 连接本地守护进程 ws://127.0.0.1:9210

import { createSignal } from 'solid-js';

const [daemonConnected, setDaemonConnected] = createSignal(false);
const [daemonStatus, setDaemonStatus] = createSignal<string>('未连接');

let ws: WebSocket | null = null;
let rpcId = 0;
const pendingCalls: Map<number, { resolve: (v: any) => void; reject: (e: any) => void }> = new Map();

export { daemonConnected, daemonStatus };

export function connectDaemon() {
  if (ws && ws.readyState === WebSocket.OPEN) return;

  try {
    ws = new WebSocket('ws://127.0.0.1:9210');

    ws.onopen = () => {
      setDaemonConnected(true);
      setDaemonStatus('已连接');
      console.log('[daemon] 已连接');
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.id !== undefined && pendingCalls.has(msg.id)) {
          pendingCalls.get(msg.id)!.resolve(msg.result);
          pendingCalls.delete(msg.id);
        }
      } catch {}
    };

    ws.onclose = () => {
      setDaemonConnected(false);
      setDaemonStatus('已断开');
      console.log('[daemon] 断开，5s 后重连');
      setTimeout(connectDaemon, 5000);
    };

    ws.onerror = () => {
      setDaemonConnected(false);
      setDaemonStatus('连接失败');
    };
  } catch {
    setDaemonStatus('无法连接');
  }
}

export function rpc(method: string, params?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      reject(new Error('daemon not connected'));
      return;
    }
    const id = ++rpcId;
    pendingCalls.set(id, { resolve, reject });
    ws.send(JSON.stringify({ jsonrpc: '2.0', id, method, params: params || {} }));

    // 超时 5s
    setTimeout(() => {
      if (pendingCalls.has(id)) {
        pendingCalls.delete(id);
        reject(new Error('rpc timeout'));
      }
    }, 5000);
  });
}

// 尝试连接
connectDaemon();
