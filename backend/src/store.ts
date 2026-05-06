export type JobStatus =
  | "SUBMITTING"
  | "PENDING_COMMITMENT"
  | "COMMITTED"
  | "EXECUTOR_PROCESSING"
  | "RESULT_READY"
  | "PENDING_SETTLEMENT"
  | "SETTLED"
  | "FAILED"
  | "EXPIRED";

export interface JobRecord {
  jobId: string;
  runId?: string;
  sender?: string;
  executor?: string;
  precompile?: string;
  status: JobStatus;
  result?: string;
  error?: string;
  updatedAt: string;
}

const jobs = new Map<string, JobRecord>();
let lastIndexedBlock = 0n;

export function upsertJob(jobId: string, patch: Partial<JobRecord>) {
  const existing = jobs.get(jobId);
  jobs.set(jobId, {
    jobId,
    status: existing?.status ?? "SUBMITTING",
    updatedAt: new Date().toISOString(),
    ...existing,
    ...patch
  });
}

export function getJob(jobId: string) {
  return jobs.get(jobId);
}

export function listJobs() {
  return [...jobs.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function setCheckpoint(block: bigint) {
  lastIndexedBlock = block;
}

export function getCheckpoint() {
  return lastIndexedBlock;
}
