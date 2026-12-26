import { ApiError } from './api';

export function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error instanceof Error && error.message.includes('Network request failed')) return true;
  return false;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.body as any;
    if (body?.message) return body.message;
    if (error.status === 401) return 'Session expired. Please log in again.';
    if (error.status === 403) return 'You do not have permission to perform this action.';
    if (error.status === 404) return 'Resource not found.';
    if (error.status >= 500) return 'Server error. Please try again later.';
    return `Request failed (${error.status})`;
  }
  if (isNetworkError(error)) return 'Network error. Please check your connection.';
  return 'An unexpected error occurred.';
}
