import type { Job, JobStatus } from '../../api/client';

export type JobResultKey = 'applied' | 'skipped' | 'rejected';

export const jobResultSegments = (job: Job) => {
  const total = job.received;
  return (['applied', 'skipped', 'rejected'] as const).map((key) => ({
    key,
    value: job[key],
    percent: total > 0 ? (job[key] / total) * 100 : 0,
  }));
};

export const statusDistribution = (jobs: Job[]) => {
  const initial: Record<JobStatus, number> = { queued: 0, running: 0, succeeded: 0, partial: 0, failed: 0 };
  return jobs.reduce((result, job) => {
    result[job.status] += 1;
    return result;
  }, initial);
};
