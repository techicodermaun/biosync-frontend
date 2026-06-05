// Central API base URL.
// Empty string in dev: all fetch('/api/...') calls go through Vite proxy → localhost:8080 (no CORS).
// Set VITE_API_URL in production .env to point at your deployed backend.
export const API_BASE: string = import.meta.env.VITE_API_URL ?? '';
