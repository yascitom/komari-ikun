import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchJson, getNodes, getLoadRecords, getPingRecords, getRecent } from '../src/lib/api';

const ok = (data: unknown) =>
  ({ ok: true, json: () => Promise.resolve({ status: 'success', message: '', data }) }) as Response;

afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('fetchJson 解包 data 字段', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok([{ uuid: 'a' }])));
    const data = await getNodes();
    expect(data).toEqual([{ uuid: 'a' }]);
    expect(fetch).toHaveBeenCalledWith('/api/nodes', undefined);
  });

  it('HTTP 错误抛出异常', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    await expect(fetchJson('/api/public')).rejects.toThrow('HTTP 500');
  });

  it('getLoadRecords 拼接查询参数', async () => {
    const mock = vi.fn().mockResolvedValue(ok({ count: 0, records: [] }));
    vi.stubGlobal('fetch', mock);
    await getLoadRecords('u1', 24);
    expect(mock).toHaveBeenCalledWith('/api/records/load?uuid=u1&hours=24', undefined);
  });

  it('getPingRecords / getRecent 路径正确', async () => {
    const mock = vi.fn().mockResolvedValue(ok(null));
    vi.stubGlobal('fetch', mock);
    await getPingRecords('u1', 4);
    await getRecent('u1');
    expect(mock).toHaveBeenNthCalledWith(1, '/api/records/ping?uuid=u1&hours=4', undefined);
    expect(mock).toHaveBeenNthCalledWith(2, '/api/recent/u1', undefined);
  });
});
