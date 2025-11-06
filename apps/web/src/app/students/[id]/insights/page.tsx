'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { apiClient } from '@/lib/api';

interface Strategy {
  title: string;
  description: string;
  implementation: string;
  aiPrompt: string;
}

export default function AIInsights() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [strategy, setStrategy] = useState<Strategy | null>(null);
  const [patterns, setPatterns] = useState<any>(null);
  const [context, setContext] = useState('');
  const [error, setError] = useState('');

  const generateStrategy = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.post<{ success: boolean; strategy: Strategy }>(
        '/ai/strategy/generate',
        { studentId, context: context || undefined }
      );
      setStrategy(response.strategy);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate strategy');
    } finally {
      setLoading(false);
    }
  };

  const analyzePatterns = async () => {
    setAnalyzing(true);
    try {
      const response = await apiClient.post<{ success: boolean; analysis: any }>(
        '/ai/incidents/analyze',
        { studentId }
      );
      setPatterns(response.analysis);
    } catch (err) {
      console.error('Failed to analyze patterns:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  const saveStrategy = async () => {
    if (!strategy) return;
    
    try {
      await apiClient.post('/strategies', {
        studentId,
        title: strategy.title,
        description: strategy.description,
        implementation: strategy.implementation,
        isAiGenerated: true,
        aiPrompt: strategy.aiPrompt,
      });
      router.push(`/students/${studentId}`);
    } catch (err) {
      setError('Failed to save strategy');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-purple-600 to-blue-700 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <span className="text-3xl">🤖</span>
              <h1 className="text-2xl font-bold text-white">AI-Powered Insights</h1>
            </div>
            <button onClick={() => router.back()} className="text-white hover:text-blue-100">
              ← Back
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6">
          {/* Generate Strategy Section */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Generate Engagement Strategy</h2>
            <p className="text-gray-600 mb-4">
              AI will analyze the student's history, incidents, and past strategies to recommend personalized engagement approaches.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Context (Optional)
              </label>
              <textarea
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Add any specific situation or concern you'd like the AI to consider..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              />
            </div>

            <button
              onClick={generateStrategy}
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg disabled:opacity-50 transition"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Generating Strategy...
                </span>
              ) : (
                '✨ Generate AI Strategy'
              )}
            </button>

            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}
          </div>

          {/* Generated Strategy Display */}
          {strategy && (
            <div className="bg-gradient-to-br from-purple-50 to-blue-50 shadow-lg rounded-lg p-6 border-2 border-purple-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                  <span className="text-2xl mr-2">💡</span>
                  {strategy.title}
                </h2>
                <span className="bg-purple-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                  AI Generated
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Description:</h3>
                  <p className="text-gray-900 leading-relaxed">{strategy.description}</p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Implementation Steps:</h3>
                  <div className="bg-white rounded-lg p-4">
                    <p className="text-gray-900 whitespace-pre-line">{strategy.implementation}</p>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setStrategy(null)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Generate Another
                  </button>
                  <button
                    onClick={saveStrategy}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    💾 Save Strategy
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Analyze Patterns Section */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Incident Pattern Analysis</h2>
            <p className="text-gray-600 mb-4">
              AI will analyze incident patterns to identify common triggers, time patterns, and provide recommendations.
            </p>

            <button
              onClick={analyzePatterns}
              disabled={analyzing}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg disabled:opacity-50 transition"
            >
              {analyzing ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Analyzing Patterns...
                </span>
              ) : (
                '📊 Analyze Patterns'
              )}
            </button>
          </div>

          {/* Pattern Analysis Results */}
          {patterns && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Pattern Analysis Results</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Common Triggers</h3>
                  <ul className="space-y-2">
                    {patterns.commonTriggers?.map((trigger: string, idx: number) => (
                      <li key={idx} className="flex items-center text-sm">
                        <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                        {trigger}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Time Patterns</h3>
                  <ul className="space-y-2">
                    {patterns.timePatterns?.map((pattern: string, idx: number) => (
                      <li key={idx} className="flex items-center text-sm">
                        <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                        {pattern}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Location Patterns</h3>
                  <ul className="space-y-2">
                    {patterns.locationPatterns?.map((location: string, idx: number) => (
                      <li key={idx} className="flex items-center text-sm">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                        {location}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">AI Recommendations</h3>
                <ul className="space-y-2">
                  {patterns.recommendations?.map((rec: string, idx: number) => (
                    <li key={idx} className="flex items-start">
                      <span className="text-purple-600 font-bold mr-2">{idx + 1}.</span>
                      <span className="text-gray-900">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
