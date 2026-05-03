import { QueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';

export function getApiUrl(): string {
  if (Platform.OS === 'web') return '';
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl;
  if (Platform.OS === 'android') return 'http://10.0.2.2:5000';
  return 'http://localhost:5000';
}

export async function apiRequest(
  path: string,
  options?: RequestInit
): Promise<Response> {
  const base = getApiUrl();
  const url = `${base}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  return res;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 5, retry: 1 },
  },
});
