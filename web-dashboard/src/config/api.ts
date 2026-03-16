// Central API configuration for the Web Dashboard
// Uses VITE_API_URL in production builds, falls back to localhost for dev
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default API_BASE_URL;
