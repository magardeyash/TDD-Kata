export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown[];

  constructor(status: number, code: string, message: string, details: unknown[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setAuthToken(_token: string | null): void {
  // stub
}

export async function apiRequest<T>(_path: string, _options?: RequestInit): Promise<T> {
  throw new Error('Not implemented');
}
