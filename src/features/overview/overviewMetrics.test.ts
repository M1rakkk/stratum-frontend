import { describe, expect, it } from 'vitest';
import type { Job } from '../../api/client';
import { jobResultSegments, statusDistribution } from './overviewMetrics';

let sequence = 0;
const job = (status: Job['status'], values: Partial<Job> = {}): Job => ({
  id: `job-${sequence++}`, source_id: 'source', cause: 'manual', status, attempt: 1, created: 1,
  received: 10, applied: 7, skipped: 2, rejected: 1, ...values,
});

describe('overview factual metrics', () => {
  it('считает доли результата от received', () => {
    expect(jobResultSegments(job('succeeded')).map((segment) => segment.percent)).toEqual([70, 20, 10]);
    expect(jobResultSegments(job('running', { received: 0, applied: 0, skipped: 0, rejected: 0 })).every((segment) => segment.percent === 0)).toBe(true);
  });

  it('считает только статусы переданной выборки', () => {
    const distribution = statusDistribution([job('succeeded'), job('succeeded'), job('partial')]);
    expect(distribution.succeeded).toBe(2);
    expect(distribution.partial).toBe(1);
    expect(distribution.failed).toBe(0);
  });
});
