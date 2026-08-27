import { onUnmounted, ref } from 'vue';
import { getRecent } from '../lib/api';
import { pickLatestRecent } from '../lib/live';
import type { LiveNodeData, WsMessage } from '../types/komari';

const online = ref<string[] | null>(null); // null = 尚未拿到任何数据
const data = ref<Record<string, LiveNodeData>>({});
const connected = ref(false);

let ws: WebSocket | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let started = false;

function wsUrl(): string {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/api/clients`;
}

function applyPayload(payload: { online: string[]; data: Record<string, LiveNodeData> }) {
  online.value = payload.online;
  Object.assign(data.value, payload.data);
}

/** WS 断开期间用 /api/recent 轮询全部节点 */
function startPolling(uuids: () => string[]) {
  if (pollTimer) return;
  pollTimer = setInterval(async () => {
    for (const uuid of uuids()) {
      try {
        const latest = pickLatestRecent(await getRecent(uuid));
        if (latest) {
          data.value[uuid] = latest;
          if (online.value && !online.value.includes(uuid)) online.value = [...online.value, uuid];
        }
      } catch {
        /* 单节点失败忽略，下一轮再说 */
      }
    }
  }, 5000);
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

export function useLiveData(getUuids: () => string[]) {
  function connect() {
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
    ws = new WebSocket(wsUrl());
    ws.onopen = () => {
      connected.value = true;
      stopPolling();
      ws!.send('get');
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string) as WsMessage;
        if (msg.status === 'success') applyPayload(msg.data);
      } catch {
        /* 忽略坏包 */
      }
    };
    ws.onclose = () => {
      connected.value = false;
      startPolling(getUuids);
      retryTimer = setTimeout(connect, 3000);
    };
    ws.onerror = () => ws?.close();
  }

  function start() {
    if (started) return;
    started = true;
    connect();
  }

  onUnmounted(() => {
    // 单例服务：组件卸载不断连，App 常驻
  });

  return { online, data, connected, start };
}
