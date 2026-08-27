export interface ApiResp<T> {
  status: string;
  message: string;
  data: T;
}

export interface NodeInfo {
  uuid: string;
  name: string;
  cpu_name: string;
  virtualization: string;
  arch: string;
  cpu_cores: number;
  os: string;
  kernel_version: string;
  gpu_name: string;
  region: string;
  mem_total: number;
  swap_total: number;
  disk_total: number;
  weight: number;
  price: number;
  billing_cycle: number;
  currency: string;
  expired_at: string | null;
  group: string;
  tags: string;
  hidden: boolean;
  created_at: string;
  updated_at: string;
}

export interface GpuDetail {
  name: string;
  memory_total: number;
  memory_used: number;
  utilization: number;
  temperature: number;
}

export interface LiveNodeData {
  cpu: { usage: number };
  ram: { total: number; used: number };
  swap: { total: number; used: number };
  load: { load1: number; load5: number; load15: number };
  disk: { total: number; used: number };
  network: { up: number; down: number; totalUp: number; totalDown: number };
  connections: { tcp: number; udp: number };
  uptime: number;
  process: number;
  message: string;
  updated_at: string;
  gpu?: { count: number; average_usage: number; detailed_info: GpuDetail[] };
}

export interface LivePayload {
  online: string[];
  data: Record<string, LiveNodeData>;
}

export interface WsMessage {
  status: string;
  data: LivePayload;
}

export interface PublicInfo {
  sitename: string;
  description: string;
  theme: string;
  theme_settings?: Record<string, unknown>;
  private_site?: boolean;
  record_enabled?: boolean;
}

export interface LoadRecord {
  client: string;
  time: string;
  cpu: number;
  gpu: number;
  ram: number;
  ram_total: number;
  swap: number;
  swap_total: number;
  load: number;
  temp: number;
  disk: number;
  disk_total: number;
  net_in: number;
  net_out: number;
  net_total_up: number;
  net_total_down: number;
  process: number;
  connections: number;
  connections_udp: number;
}

export interface LoadRecordsResp {
  count: number;
  records: LoadRecord[];
}

export interface PingRecord {
  task_id: number;
  time: string;
  value: number; // -1 表示丢包
  client: string;
}

export interface PingTaskInfo {
  id: number;
  name: string;
  type: string;
  interval: number;
  default_on: boolean;
  loss?: number;
  min?: number;
  max?: number;
  avg?: number;
  total?: number;
}

export interface PingRecordsResp {
  count: number;
  records: PingRecord[];
  tasks?: PingTaskInfo[];
}

export interface ThemeSettings {
  meme_mode: boolean;
  easter_egg: boolean;
  default_appearance: 'dark' | 'light' | 'system';
  card_density: 'compact' | 'comfortable' | 'large';
  banner_text: string;
  easter_egg_audio: string;
  ping_summary: boolean;
  show_expiry_on_card: boolean;
  ov_offline: boolean;
  ov_highload: boolean;
  ov_expiring: boolean;
  ov_cost: boolean;
  bg_url_dark: string;
  bg_url_light: string;
  bg_blur: number;
  reduce_motion: boolean;
  enable_tools: boolean;
}
