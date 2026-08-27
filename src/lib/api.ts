import type {
  ApiResp,
  LoadRecordsResp,
  LiveNodeData,
  NodeInfo,
  PingRecordsResp,
  PublicInfo,
} from '../types/komari';

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(url, init);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const json = (await resp.json()) as ApiResp<T>;
  return json.data;
}

export const getPublicInfo = () => fetchJson<PublicInfo>('/api/public');
export const getNodes = () => fetchJson<NodeInfo[]>('/api/nodes');
export const getRecent = (uuid: string) => fetchJson<LiveNodeData[]>(`/api/recent/${uuid}`);
export const getLoadRecords = (uuid: string, hours: number) =>
  fetchJson<LoadRecordsResp>(`/api/records/load?uuid=${uuid}&hours=${hours}`);
export const getPingRecords = (uuid: string, hours: number) =>
  fetchJson<PingRecordsResp>(`/api/records/ping?uuid=${uuid}&hours=${hours}`);
