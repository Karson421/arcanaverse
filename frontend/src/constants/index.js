// src/constants/index.js

// Route Paths Constants Example
export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  PROFILE: '/profile',
};

// API Endpoints Constants Example
export const API = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  ENDPOINTS: {
    AUTH: '/auth',
    USERS: '/users',
  },
};
