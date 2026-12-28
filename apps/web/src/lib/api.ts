const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}/${path.replace(/^\/+/, '')}`, options);
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return response.json();
}
