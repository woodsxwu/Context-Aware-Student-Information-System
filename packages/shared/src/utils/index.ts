// API Constants
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  STUDENTS: {
    LIST: '/students',
    DETAIL: (id: string) => `/students/${id}`,
    CREATE: '/students',
    UPDATE: (id: string) => `/students/${id}`,
    DELETE: (id: string) => `/students/${id}`,
    ASSIGNMENTS: (id: string) => `/students/${id}/assignments`,
  },
  INCIDENTS: {
    LIST: '/incidents',
    DETAIL: (id: string) => `/incidents/${id}`,
    CREATE: '/incidents',
    UPDATE: (id: string) => `/incidents/${id}`,
    DELETE: (id: string) => `/incidents/${id}`,
    STATS: '/incidents/stats/summary',
  },
  STRATEGIES: {
    LIST: '/strategies',
    DETAIL: (id: string) => `/strategies/${id}`,
    CREATE: '/strategies',
    UPDATE: (id: string) => `/strategies/${id}`,
    DELETE: (id: string) => `/strategies/${id}`,
    EFFECTIVE: (studentId: string) => `/strategies/student/${studentId}/effective`,
    STATS: '/strategies/stats/effectiveness',
  },
  AI: {
    GENERATE_STRATEGY: '/ai/strategies/generate',
    ANALYZE_PATTERNS: '/ai/incidents/analyze',
    SUGGESTIONS: '/ai/strategies/suggestions',
    HEALTH: '/ai/health',
  },
  ANALYTICS: {
    DASHBOARD: '/analytics/dashboard',
    STUDENTS: '/analytics/students',
    INCIDENTS_TRENDS: '/analytics/incidents/trends',
    STRATEGIES_EFFECTIVENESS: '/analytics/strategies/effectiveness',
    EXPORT: '/analytics/export',
  },
  USERS: {
    LIST: '/users',
    DETAIL: (id: string) => `/users/${id}`,
    CREATE: '/users',
    UPDATE: (id: string) => `/users/${id}`,
    DELETE: (id: string) => `/users/${id}`,
    RESET_PASSWORD: (id: string) => `/users/${id}/reset-password`,
    STATS: (id: string) => `/users/${id}/stats`,
  },
} as const;

// Form Validation Helpers
export const VALIDATION_RULES = {
  REQUIRED: 'This field is required',
  EMAIL: 'Please enter a valid email address',
  MIN_LENGTH: (min: number) => `Must be at least ${min} characters`,
  MAX_LENGTH: (max: number) => `Must be no more than ${max} characters`,
  PHONE: 'Please enter a valid phone number',
  DATE: 'Please enter a valid date',
} as const;

// Utility Functions
export const formatDate = (date: string | Date): string => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (date: string | Date): string => {
  return new Date(date).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatTime = (time: string): string => {
  return time;
};

export const capitalizeFirst = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export const formatFullName = (firstName: string, lastName: string): string => {
  return `${firstName} ${lastName}`;
};

export const formatSeverityColor = (severity: string): string => {
  const colors = {
    LOW: '#4caf50',      // Green
    MODERATE: '#ff9800',  // Orange
    HIGH: '#f44336',      // Red
    CRITICAL: '#9c27b0',  // Purple
  };
  return colors[severity as keyof typeof colors] || '#757575';
};

export const formatEffectivenessColor = (effectiveness: string): string => {
  const colors = {
    NOT_EFFECTIVE: '#f44336',        // Red
    SOMEWHAT_EFFECTIVE: '#ff9800',   // Orange
    EFFECTIVE: '#4caf50',            // Green
    HIGHLY_EFFECTIVE: '#2196f3',     // Blue
  };
  return colors[effectiveness as keyof typeof colors] || '#757575';
};

export const formatSupportLevelColor = (level: string): string => {
  const colors = {
    LOW: '#4caf50',      // Green
    MODERATE: '#ff9800',  // Orange
    HIGH: '#f44336',      // Red
    INTENSIVE: '#9c27b0', // Purple
  };
  return colors[level as keyof typeof colors] || '#757575';
};

// Local Storage Helpers
export const TOKEN_KEY = 'sis_auth_token';
export const USER_KEY = 'sis_user_data';

// Environment detection utility - use safer approach
declare const window: any;
declare const localStorage: any;

const isBrowser = (() => {
  try {
    return typeof window !== 'undefined' && window.localStorage;
  } catch {
    return false;
  }
})();

// Safe localStorage access with fallback
const getLocalStorage = () => {
  if (isBrowser) {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }
  return null;
};

export const storage = {
  getToken: (): string | null => {
    const ls = getLocalStorage();
    return ls ? ls.getItem(TOKEN_KEY) : null;
  },
  setToken: (token: string): void => {
    const ls = getLocalStorage();
    if (ls) ls.setItem(TOKEN_KEY, token);
  },
  removeToken: (): void => {
    const ls = getLocalStorage();
    if (ls) ls.removeItem(TOKEN_KEY);
  },
  getUser: (): any | null => {
    const ls = getLocalStorage();
    if (!ls) return null;
    try {
      const userData = ls.getItem(USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch {
      return null;
    }
  },
  setUser: (user: any): void => {
    const ls = getLocalStorage();
    if (ls) {
      try {
        ls.setItem(USER_KEY, JSON.stringify(user));
      } catch {
        // Silently fail if localStorage is full or unavailable
      }
    }
  },
  removeUser: (): void => {
    const ls = getLocalStorage();
    if (ls) ls.removeItem(USER_KEY);
  },
  clear: (): void => {
    const ls = getLocalStorage();
    if (ls) {
      ls.removeItem(TOKEN_KEY);
      ls.removeItem(USER_KEY);
    }
  },
};

// HTTP Client Helper
export const createAuthHeaders = (): Record<string, string> => {
  const token = storage.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Role-based Access Control
export const hasPermission = (userRole: string, requiredRoles: string[]): boolean => {
  return requiredRoles.includes(userRole);
};

export const canViewStudent = (userRole: string, assignedStudents: string[], studentId: string): boolean => {
  if (userRole === 'ADMIN') return true;
  return assignedStudents.includes(studentId);
};

// Error Handling
export const getErrorMessage = (error: any): string => {
  if (typeof error === 'string') return error;
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.message) return error.message;
  return 'An unexpected error occurred';
};

// Data Processing Helpers
export const groupBy = <T>(array: T[], key: keyof T): Record<string, T[]> => {
  return array.reduce((result, item) => {
    const groupKey = String(item[key]);
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {} as Record<string, T[]>);
};

export const sortBy = <T>(array: T[], key: keyof T, direction: 'asc' | 'desc' = 'asc'): T[] => {
  return array.sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    
    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void => {
  let timeoutId: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};