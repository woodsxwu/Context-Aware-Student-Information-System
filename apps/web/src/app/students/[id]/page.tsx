'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { authService } from '@/lib/auth';
import { apiClient } from '@/lib/api';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  grade: string;
  studentId: string;
  condition: string;
  conditionDetails: string;
  supportLevel: string;
  emergencyContact: string;
  emergencyPhone: string;
  medicalInfo: string;
  accommodations: string[];
  iepGoals: string;
  createdAt: string;
  updatedAt: string;
  assignments: Array<{
    user: {
      id: string;
      firstName: string;
      lastName: string;
      role: string;
    };
  }>;
  incidents: Array<{
    id: string;
    date: string;
    time: string;
    severity: string;
    description: string;
  }>;
  strategies: Array<{
    id: string;
    title: string;
    effectiveness: string;
  }>;
}

export default function StudentDetail() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      router.push('/login');
      return;
    }

    fetchStudent();
  }, [studentId]);

  const fetchStudent = async () => {
    try {
      const response = await apiClient.get<{ student: Student }>(`/students/${studentId}`);
      setStudent(response.student);
    } catch (error) {
      console.error('Error fetching student:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-4">⏳</div>
          <p className="text-gray-600">Loading student profile...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-4">❌</div>
          <p className="text-gray-600">Student not found</p>
          <button
            onClick={() => router.push('/')}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const getSupportLevelColor = (level: string) => {
    const colors: { [key: string]: string } = {
      'LOW': 'bg-green-100 text-green-800',
      'MODERATE': 'bg-yellow-100 text-yellow-800',
      'HIGH': 'bg-orange-100 text-orange-800',
      'INTENSIVE': 'bg-red-100 text-red-800',
    };
    return colors[level] || 'bg-gray-100 text-gray-800';
  };

  const getSeverityColor = (severity: string) => {
    const colors: { [key: string]: string } = {
      'LOW': 'bg-blue-100 text-blue-800',
      'MODERATE': 'bg-yellow-100 text-yellow-800',
      'HIGH': 'bg-orange-100 text-orange-800',
      'CRITICAL': 'bg-red-100 text-red-800',
    };
    return colors[severity] || 'bg-gray-100 text-gray-800';
  };

  const getEffectivenessColor = (effectiveness: string) => {
    const colors: { [key: string]: string } = {
      'NOT_EFFECTIVE': 'bg-red-100 text-red-800',
      'SOMEWHAT_EFFECTIVE': 'bg-yellow-100 text-yellow-800',
      'EFFECTIVE': 'bg-green-100 text-green-800',
      'HIGHLY_EFFECTIVE': 'bg-green-200 text-green-900',
    };
    return colors[effectiveness] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-purple-700 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button onClick={() => router.push('/')} className="text-white hover:text-blue-100">
                ← Back
              </button>
              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                <span className="text-blue-600 font-bold text-lg">
                  {student.firstName[0]}{student.lastName[0]}
                </span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {student.firstName} {student.lastName}
                </h1>
                <p className="text-blue-100">ID: {student.studentId}</p>
              </div>
            </div>
            <button
              onClick={() => authService.logout() || router.push('/login')}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {['overview', 'incidents', 'strategies', 'progress'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition capitalize ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-6">
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Student Information</h2>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-600">Date of Birth</p>
                    <p className="text-lg font-medium text-gray-900">
                      {new Date(student.dateOfBirth).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Grade</p>
                    <p className="text-lg font-medium text-gray-900">{student.grade}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Condition</p>
                    <p className="text-lg font-medium text-gray-900">{student.condition || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Support Level</p>
                    <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getSupportLevelColor(student.supportLevel)}`}>
                      {student.supportLevel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Medical & Accommodations</h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600">Medical Information</p>
                    <p className="text-gray-900">{student.medicalInfo || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Accommodations</p>
                    <div className="flex flex-wrap gap-2">
                      {student.accommodations?.length > 0 ? (
                        student.accommodations.map((acc, idx) => (
                          <span key={idx} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                            {acc}
                          </span>
                        ))
                      ) : (
                        <p className="text-gray-500">No accommodations listed</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'incidents' && (
            <div className="bg-white shadow rounded-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-gray-900">Recent Incidents</h2>
                <button
                  onClick={() => router.push(`/students/${studentId}/incidents/new`)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition"
                >
                  + Report Incident
                </button>
              </div>
              {student.incidents.length > 0 ? (
                <div className="space-y-4">
                  {student.incidents.map((incident) => (
                    <div key={incident.id} className="border rounded-lg p-4 hover:shadow-md transition cursor-pointer"
                      onClick={() => router.push(`/incidents/${incident.id}`)}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{incident.description}</p>
                          <p className="text-sm text-gray-600 mt-1">
                            {new Date(incident.date).toLocaleDateString()} at {incident.time}
                          </p>
                        </div>
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getSeverityColor(incident.severity)}`}>
                          {incident.severity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No incidents reported</p>
              )}
            </div>
          )}

          {activeTab === 'strategies' && (
            <div className="bg-white shadow rounded-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-gray-900">Engagement Strategies</h2>
                <div className="space-x-2">
                  <button
                    onClick={() => router.push(`/students/${studentId}/strategies/new`)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition"
                  >
                    + Add Strategy
                  </button>
                  <button
                    onClick={() => router.push(`/students/${studentId}/insights`)}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded transition"
                  >
                    🤖 AI Suggest
                  </button>
                </div>
              </div>
              {student.strategies.length > 0 ? (
                <div className="space-y-4">
                  {student.strategies.map((strategy) => (
                    <div key={strategy.id} className="border rounded-lg p-4 hover:shadow-md transition cursor-pointer"
                      onClick={() => router.push(`/strategies/${strategy.id}`)}>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{strategy.title}</p>
                        </div>
                        {strategy.effectiveness && (
                          <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getEffectivenessColor(strategy.effectiveness)}`}>
                            {strategy.effectiveness}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No strategies created yet</p>
              )}
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Progress Reports</h2>
              <p className="text-gray-500">Progress reports feature coming soon</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
