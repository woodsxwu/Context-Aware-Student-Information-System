// User Types
export enum UserRole {
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  EDUCATIONAL_ASSISTANT = 'EDUCATIONAL_ASSISTANT',
  COUNSELOR = 'COUNSELOR',
  PRINCIPAL = 'PRINCIPAL'
}

export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Student Types
export enum SupportLevel {
  LOW = 'LOW',
  MODERATE = 'MODERATE',
  HIGH = 'HIGH',
  INTENSIVE = 'INTENSIVE'
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  grade: string;
  studentId: string;
  condition?: string;
  conditionDetails?: string;
  supportLevel: SupportLevel;
  emergencyContact: string;
  emergencyPhone: string;
  medicalInfo?: string;
  accommodations: string[];
  iepGoals?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Incident Types
export enum IncidentSeverity {
  LOW = 'LOW',
  MODERATE = 'MODERATE',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface Incident {
  id: string;
  studentId: string;
  reportedBy: string;
  date: string;
  time: string;
  location: string;
  severity: IncidentSeverity;
  description: string;
  triggers: string[];
  context?: string;
  response: string;
  outcome: string;
  followUp?: string;
  isResolved: boolean;
  createdAt: string;
  updatedAt: string;
}

// Strategy Types
export enum StrategyEffectiveness {
  NOT_EFFECTIVE = 'NOT_EFFECTIVE',
  SOMEWHAT_EFFECTIVE = 'SOMEWHAT_EFFECTIVE',
  EFFECTIVE = 'EFFECTIVE',
  HIGHLY_EFFECTIVE = 'HIGHLY_EFFECTIVE'
}

export interface Strategy {
  id: string;
  studentId: string;
  incidentId?: string;
  createdBy: string;
  title: string;
  description: string;
  implementation: string;
  effectiveness?: StrategyEffectiveness;
  notes?: string;
  isAiGenerated: boolean;
  aiPrompt?: string;
  dateUsed?: string;
  createdAt: string;
  updatedAt: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

// Authentication Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// Dashboard Types
export interface DashboardOverview {
  totalStudents: number;
  totalIncidents: number;
  totalStrategies: number;
  recentIncidents: number;
  effectiveStrategies: number;
  effectivenessRate: number;
}

export interface DashboardData {
  overview: DashboardOverview;
  distributions: {
    studentsBySupport: Array<{ supportLevel: SupportLevel; _count: number }>;
    incidentsBySeverity: Array<{ severity: IncidentSeverity; _count: number }>;
  };
  trends: {
    monthlyIncidents: Array<{ month: string; count: number; avg_severity: number }>;
  };
}

// Form Types
export interface StudentFormData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  grade: string;
  studentId: string;
  condition?: string;
  conditionDetails?: string;
  supportLevel: SupportLevel;
  emergencyContact: string;
  emergencyPhone: string;
  medicalInfo?: string;
  accommodations: string[];
  iepGoals?: string;
}

export interface IncidentFormData {
  studentId: string;
  date: string;
  time: string;
  location: string;
  severity: IncidentSeverity;
  description: string;
  triggers: string[];
  context?: string;
  response: string;
  outcome: string;
  followUp?: string;
}

export interface StrategyFormData {
  studentId: string;
  incidentId?: string;
  title: string;
  description: string;
  implementation: string;
  effectiveness?: StrategyEffectiveness;
  notes?: string;
  dateUsed?: string;
}

// AI Types
export interface AIStrategyRequest {
  studentId: string;
  context?: string;
  incidentId?: string;
}

export interface AIAnalysisResult {
  commonTriggers: string[];
  timePatterns: string[];
  locationPatterns: string[];
  recommendations: string[];
}

export interface AIPatternAnalysis {
  studentId: string;
  studentName: string;
  condition?: string;
  analysis: AIAnalysisResult;
  analyzedAt: string;
}