export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Demo fixtures are strictly limited to local development mode and disabled in production builds.
export const IS_DEMO_MODE =
  Boolean(import.meta.env.DEV) && import.meta.env.VITE_USE_DEMO_FIXTURES === 'true';
