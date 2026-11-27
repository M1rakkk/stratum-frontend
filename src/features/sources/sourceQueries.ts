import { apiClient, type Source } from '../../api/client';

export async function findSourceById(sourceId: string, signal?: AbortSignal): Promise<Source> {
  const pageSize = 200;
  for (let offset = 0; offset < 4_000; offset += pageSize) {
    const sources = await apiClient.sources({ limit: pageSize, offset }, signal);
    const source = sources.find((item) => item.id === sourceId);
    if (source) return source;
    if (sources.length < pageSize) break;
  }
  throw new Error('Источник не найден');
}
