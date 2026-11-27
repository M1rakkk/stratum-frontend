import type { JobStatus } from './client';

export const queryKeys = {
  overview: (authEpoch: number) => ['overview', authEpoch] as const,
  sources: (authEpoch: number, limit = 200, offset = 0) => ['sources', authEpoch, { limit, offset }] as const,
  source: (authEpoch: number, sourceId: string) => ['source', authEpoch, sourceId] as const,
  bindings: (authEpoch: number) => ['bindings', authEpoch] as const,
  sourceRuns: (authEpoch: number, sourceId: string) => ['source-runs', authEpoch, sourceId] as const,
  runs: (authEpoch: number, limit = 6, offset = 0) => ['runs', authEpoch, { limit, offset }] as const,
  runsList: (authEpoch: number, filters: { sourceId?: string; status?: JobStatus; limit: number; offset: number }) => ['runs-list', authEpoch, filters] as const,
  run: (authEpoch: number, jobId: string) => ['run', authEpoch, jobId] as const,
  rejects: (authEpoch: number, jobId: string, limit: number, offset: number) => ['rejects', authEpoch, jobId, { limit, offset }] as const,
  readings: (authEpoch: number, filters: Record<string, string | number | undefined>) => ['readings', authEpoch, filters] as const,
  versions: (authEpoch: number, sourceId: string, eventId: string, limit: number, offset: number) => ['versions', authEpoch, sourceId, eventId, { limit, offset }] as const,
};
