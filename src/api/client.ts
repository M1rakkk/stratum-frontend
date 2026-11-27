import type { components } from './generated';
import { ApiError, ApiNetworkError } from './errors';

export type Identity = components['schemas']['Identity'];
export type Session = components['schemas']['Session'];
export type Overview = components['schemas']['Overview'];
export type Job = components['schemas']['Job'];
export type JobStatus = Job['status'];
export type Source = components['schemas']['Source'];
export type Binding = components['schemas']['Binding'];
export type Reading = components['schemas']['Reading'];
export type Rejection = components['schemas']['Rejection'];
export type NewSource = components['schemas']['NewSource'];
export type SourceUpdate = components['schemas']['SourceUpdate'];
export type EventBatch = components['schemas']['EventBatch'];
export type JobRef = components['schemas']['JobRef'];
export type HookKey = components['schemas']['HookKey'];

type QueryValue = string | number | boolean | null | undefined;
type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal | undefined;
  session?: boolean;
  headers?: Record<string, string> | undefined;
};

const DEFAULT_API_URL = 'http://127.0.0.1:8000';

export class StratumApiClient {
  readonly baseUrl: string;
  #token: string | null = null;
  #onUnauthorized: (() => void) | null = null;

  constructor(baseUrl = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  setToken(token: string | null) {
    this.#token = token;
  }

  setUnauthorizedHandler(handler: (() => void) | null) {
    this.#onUnauthorized = handler;
  }

  async #request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query, signal, session = true, headers: extraHeaders } = options;
    const url = new URL(`${this.baseUrl}${path}`);
    Object.entries(query ?? {}).forEach(([name, value]) => {
      if (value !== undefined && value !== null) url.searchParams.set(name, String(value));
    });

    const headers = new Headers(extraHeaders);
    if (session && this.#token) headers.set('Authorization', `Bearer ${this.#token}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      const init: RequestInit = { method, headers };
      if (body !== undefined) init.body = JSON.stringify(body);
      if (signal) init.signal = signal;
      response = await fetch(url, init);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw new ApiNetworkError();
    }

    if (response.status === 204) return undefined as T;

    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        if (!response.ok) throw new ApiError(response.status, response.statusText || 'Ошибка сервера');
        throw new ApiError(response.status, 'Сервер вернул ответ в неизвестном формате');
      }
    }

    if (!response.ok) {
      const detail =
        typeof payload === 'object' && payload !== null && 'detail' in payload
          ? String(payload.detail)
          : response.statusText || 'Ошибка API';
      if (session && response.status === 401) {
        this.#token = null;
        this.#onUnauthorized?.();
      }
      throw new ApiError(response.status, detail);
    }

    return payload as T;
  }

  health(signal?: AbortSignal) {
    return this.#request<components['schemas']['Health']>('/health', { session: false, signal });
  }

  login(workspace: string, login: string, password: string) {
    return this.#request<Session>('/v1/session', {
      method: 'POST',
      session: false,
      body: { workspace, login, password },
    });
  }

  logout() {
    return this.#request<void>('/v1/session', { method: 'DELETE' });
  }

  me(signal?: AbortSignal) {
    return this.#request<Identity>('/v1/me', { signal });
  }

  overview(signal?: AbortSignal) {
    return this.#request<Overview>('/v1/overview', { signal });
  }

  bindings(signal?: AbortSignal) {
    return this.#request<Binding[]>('/v1/bindings', { signal });
  }

  sources(query: { limit?: number; offset?: number } = {}, signal?: AbortSignal) {
    return this.#request<Source[]>('/v1/sources', { query, signal });
  }

  createSource(body: NewSource) {
    return this.#request<Source>('/v1/sources', { method: 'POST', body });
  }

  updateSource(sourceId: string, body: SourceUpdate) {
    return this.#request<Source>(`/v1/sources/${encodeURIComponent(sourceId)}`, { method: 'PATCH', body });
  }

  startRun(sourceId: string) {
    return this.#request<JobRef>(`/v1/sources/${encodeURIComponent(sourceId)}/runs`, { method: 'POST' });
  }

  rotateKey(sourceId: string) {
    return this.#request<HookKey>(`/v1/sources/${encodeURIComponent(sourceId)}/key`, { method: 'POST' });
  }

  receiveWebhook(sourceId: string, key: string, body: EventBatch) {
    return this.#request<JobRef>(`/v1/hooks/${encodeURIComponent(sourceId)}`, {
      method: 'POST',
      session: false,
      headers: { 'X-Source-Key': key },
      body,
    });
  }

  runs(
    query: { source_id?: string; status?: JobStatus; limit?: number; offset?: number } = {},
    signal?: AbortSignal,
  ) {
    return this.#request<Job[]>('/v1/runs', { query, signal });
  }

  run(jobId: string, signal?: AbortSignal) {
    return this.#request<Job>(`/v1/runs/${encodeURIComponent(jobId)}`, { signal });
  }

  rejects(jobId: string, query: { limit?: number; offset?: number } = {}, signal?: AbortSignal) {
    return this.#request<Rejection[]>(`/v1/runs/${encodeURIComponent(jobId)}/rejects`, { query, signal });
  }

  retryRun(jobId: string) {
    return this.#request<JobRef>(`/v1/runs/${encodeURIComponent(jobId)}/retry`, { method: 'POST' });
  }

  readings(
    query: {
      source_id?: string;
      station?: string;
      metric?: string;
      since?: string;
      until?: string;
      limit?: number;
      offset?: number;
    } = {},
    signal?: AbortSignal,
  ) {
    return this.#request<Reading[]>('/v1/readings', { query, signal });
  }

  versions(
    sourceId: string,
    eventId: string,
    query: { limit?: number; offset?: number } = {},
    signal?: AbortSignal,
  ) {
    return this.#request<Reading[]>(
      `/v1/sources/${encodeURIComponent(sourceId)}/events/${encodeURIComponent(eventId)}/versions`,
      { query, signal },
    );
  }
}

export const apiClient = new StratumApiClient();
