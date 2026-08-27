import type { NodeInfo } from '../types/komari';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 节点搜索：多字段小写包含；含 * 时按通配符匹配（不锚定） */
export function matchNode(node: NodeInfo, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const fields = [node.name, node.region, node.cpu_name, node.group, node.os, node.tags];
  if (q.includes('*')) {
    const re = new RegExp(q.split('*').map(escapeRegExp).join('.*'));
    return fields.some((f) => re.test(f.toLowerCase()));
  }
  return fields.some((f) => f.toLowerCase().includes(q));
}
