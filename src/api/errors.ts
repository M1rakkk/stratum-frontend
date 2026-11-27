export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export class ApiNetworkError extends Error {
  constructor(message = 'Не удалось связаться с сервером') {
    super(message);
    this.name = 'ApiNetworkError';
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError || error instanceof ApiNetworkError) return error.message;
  return 'Произошла непредвиденная ошибка';
};
