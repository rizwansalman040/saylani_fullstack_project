const defaultApi = import.meta.env.DEV ? 'http://localhost:5000' : 'https://saylani-full-stack-project.onrender.com';
export const API_URL = import.meta.env.VITE_USE_SAME_ORIGIN_API === 'true'
  ? ''
  : (import.meta.env.VITE_API_URL || defaultApi).replace(/\/$/, '');
