'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface DashboardStats {
  totalStudents: number;
  needSupport: number;
  onTrack: number;
  recentUpdates: number;
}

interface Student {
  id: string;
  name: string;
  grade: string;
  readingLevel: 'Emerging' | 'Developing' | 'Proficient';
  writingLevel: 'Emerging' | 'Developing' | 'Proficient';
  lastComment: string;
  lastUpdated: string;
}

export default function Home() {
  const [apiStatus, setApiStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 127,
    needSupport: 23,
    onTrack: 85,
    recentUpdates: 12
  });
  const [students, setStudents] = useState<Student[]>([]);
  const [activeTab, setActiveTab] = useState('Student Records');

  useEffect(() => {
    // Check API connection
    fetch('http://localhost:3001/health')
      .then(res => res.json())
      .then(data => {
        if (data.status === 'OK') {
          setApiStatus('connected');
          fetchDashboardData();
        } else {
          setApiStatus('error');
          loadMockData();
        }
      })
      .catch(() => {
        setApiStatus('error');
        loadMockData();
      });
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch students data
      const studentsResponse = await fetch('http://localhost:3001/api/students');
      if (studentsResponse.ok) {
        const studentsData = await studentsResponse.json();
        setStudents(studentsData.slice(0, 6)); // Show first 6 for dashboard
        
        // Update stats based on real data
        setStats({
          totalStudents: studentsData.length,
          needSupport: studentsData.filter((s: any) => s.needsSupport).length,
          onTrack: Math.round((studentsData.filter((s: any) => !s.needsSupport).length / studentsData.length) * 100),
          recentUpdates: studentsData.filter((s: any) => 
            new Date(s.updatedAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          ).length
        });
      } else {
        loadMockData();
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      loadMockData();
    }
  };

  const loadMockData = () => {
    // Mock data that matches your screenshot
    const mockStudents: Student[] = [
      {
        id: '1',
        name: 'Alex Thompson',
        grade: 'Grade 4',
        readingLevel: 'Developing',
        writingLevel: 'Emerging',
        lastComment: 'Struggles with comprehension of multi-paragraph...',
        lastUpdated: 'Oct 15, 2025'
      },
      {
        id: '2',
        name: 'Emma Rodriguez',
        grade: 'Grade 3',
        readingLevel: 'Proficient',
        writingLevel: 'Proficient',
        lastComment: 'Excellent progress! Reading above grade level...',
        lastUpdated: 'Oct 14, 2025'
      },
      {
        id: '3',
        name: 'Jordan Kim',
        grade: 'Grade 5',
        readingLevel: 'Emerging',
        writingLevel: 'Developing',
        lastComment: 'IEP accommodations in place. Benefits from ex...',
        lastUpdated: 'Oct 16, 2025'
      },
      {
        id: '4',
        name: 'Sophia Chen',
        grade: 'Grade 4',
        readingLevel: 'Developing',
        writingLevel: 'Developing',
        lastComment: 'English Language Learner. Strong math skills. R...',
        lastUpdated: 'Oct 13, 2025'
      },
      {
        id: '5',
        name: 'Marcus Johnson',
        grade: 'Grade 3',
        readingLevel: 'Developing',
        writingLevel: 'Emerging',
        lastComment: 'ADHD diagnosis. Benefits from movement bre...',
        lastUpdated: 'Oct 17, 2025'
      },
      {
        id: '6',
        name: 'Isabella Martinez',
        grade: 'Grade 5',
        readingLevel: 'Proficient',
        writingLevel: 'Developing',
        lastComment: 'Strong reader but struggles with written expre...',
        lastUpdated: 'Oct 12, 2025'
      }
    ];
    setStudents(mockStudents);
  };

  const getStatusColor = () => {
    switch (apiStatus) {
      case 'checking': return 'text-yellow-600';
      case 'connected': return 'text-green-600';
      case 'error': return 'text-red-600';
    }
  };

  const getStatusText = () => {
    switch (apiStatus) {
      case 'checking': return 'Checking connection...';
      case 'connected': return 'API Connected';
      case 'error': return 'API Disconnected';
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'Proficient': return 'bg-green-500';
      case 'Developing': return 'bg-yellow-500';
      case 'Emerging': return 'bg-orange-500';
      default: return 'bg-gray-500';
    }
  };

  const tabs = ['Student Records', 'Incident Reports', 'AI Insights', 'Analytics'];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-purple-700 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                <span className="text-blue-600 font-bold text-lg">📚</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Student Information System</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white`}>
                <div className={`w-2 h-2 rounded-full mr-1 ${
                  apiStatus === 'connected' ? 'bg-green-400' : 
                  apiStatus === 'error' ? 'bg-red-400' : 'bg-yellow-400'
                }`}></div>
                {getStatusText()}
              </div>
              <div className="text-white">
                <span className="text-sm">Welcome, Ms. Johnson</span>
                <button className="ml-3 bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-sm">
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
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
          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            {/* Total Students */}
            <div className="bg-gradient-to-r from-purple-500 to-purple-700 overflow-hidden shadow rounded-lg text-white">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100 text-sm font-medium">Total Students</p>
                    <p className="text-3xl font-bold">{stats.totalStudents}</p>
                  </div>
                  <div className="text-purple-200">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Need Support */}
            <div className="bg-gradient-to-r from-pink-500 to-red-500 overflow-hidden shadow rounded-lg text-white">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-pink-100 text-sm font-medium">Need Support</p>
                    <p className="text-3xl font-bold">{stats.needSupport}</p>
                  </div>
                  <div className="text-pink-200">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* On Track */}
            <div className="bg-gradient-to-r from-cyan-500 to-blue-500 overflow-hidden shadow rounded-lg text-white">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-cyan-100 text-sm font-medium">On Track</p>
                    <p className="text-3xl font-bold">{stats.onTrack}%</p>
                  </div>
                  <div className="text-cyan-200">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Updates */}
            <div className="bg-gradient-to-r from-green-500 to-green-600 overflow-hidden shadow rounded-lg text-white">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Recent Updates</p>
                    <p className="text-3xl font-bold">{stats.recentUpdates}</p>
                  </div>
                  <div className="text-green-200">
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white p-4 rounded-lg shadow mb-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Grade Level</label>
                <select className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option>All Grades</option>
                  <option>Grade 3</option>
                  <option>Grade 4</option>
                  <option>Grade 5</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reading Level</label>
                <select className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option>All Levels</option>
                  <option>Emerging</option>
                  <option>Developing</option>
                  <option>Proficient</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Support Needs</label>
                <select className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option>All Students</option>
                  <option>Needs Support</option>
                  <option>On Track</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Search Student</label>
                <input 
                  type="text" 
                  placeholder="Enter name..."
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Students Table */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reading Level
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Writing Level
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Recent Comments
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Last Updated
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {students.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-medium text-sm">
                              {student.name.split(' ').map(n => n[0]).join('')}
                            </span>
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900">{student.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {student.grade}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`w-3 h-3 rounded-full mr-2 ${getLevelColor(student.readingLevel)}`}></div>
                          <span className="text-sm text-gray-900">{student.readingLevel}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`w-3 h-3 rounded-full mr-2 ${getLevelColor(student.writingLevel)}`}></div>
                          <span className="text-sm text-gray-900">{student.writingLevel}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <div className="text-sm text-gray-500 truncate" title={student.lastComment}>
                          {student.lastComment}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {student.lastUpdated}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                        <button className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs">
                          View
                        </button>
                        <button className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded text-xs">
                          AI Suggest
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
