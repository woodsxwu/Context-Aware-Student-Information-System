import OpenAI from 'openai';
import { PrismaClient } from '@sis/database';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export class AIService {
  private openai: OpenAI;

  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is required');
    }
    
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: 'https://openrouter.ai/api/v1',
      defaultHeaders: {
        'HTTP-Referer': 'http://localhost:3001', // Your site URL for OpenRouter
        'X-Title': 'SIS AI Service', // Your app name for OpenRouter
      },
    });
  }

  async generateEngagementStrategy(studentId: string, context?: string): Promise<{
    title: string;
    description: string;
    implementation: string;
    aiPrompt: string;
  }> {
    try {
      // Fetch student information and incident history
      const student = await prisma.student.findUnique({
        where: { id: studentId },
        include: {
          incidents: {
            orderBy: { createdAt: 'desc' },
            take: 5,
            include: {
              strategies: {
                select: {
                  title: true,
                  description: true,
                  effectiveness: true,
                },
              },
            },
          },
          strategies: {
            orderBy: { createdAt: 'desc' },
            take: 10,
            select: {
              title: true,
              description: true,
              effectiveness: true,
              notes: true,
            },
          },
        },
      });

      if (!student) {
        throw new Error('Student not found');
      }

      // Build context for AI prompt
      const studentContext = this.buildStudentContext(student, context);
      const prompt = this.buildPrompt(studentContext);

      logger.info(`Generating AI strategy for student ${student.firstName} ${student.lastName}`);

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are an expert educational psychologist and special education specialist. 
            Your role is to provide practical, evidence-based engagement strategies for students with learning disabilities and behavioral challenges.
            Always consider the student's individual needs, past incidents, and what has worked before.
            Provide specific, actionable strategies that teachers and educational assistants can implement immediately.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 1000,
        temperature: 0.7,
      });

      const response = completion.choices[0].message.content;
      if (!response) {
        throw new Error('No response from AI service');
      }

      // Parse the AI response into structured format
      const strategy = this.parseAIResponse(response);
      
      logger.info(`AI strategy generated successfully for student ${studentId}`);
      
      return {
        ...strategy,
        aiPrompt: prompt,
      };

    } catch (error) {
      logger.error('Error generating AI strategy:', error);
      throw new Error('Failed to generate engagement strategy');
    }
  }

  private buildStudentContext(student: any, additionalContext?: string): string {
    const recentIncidents = student.incidents.map((incident: any) => ({
      date: incident.date,
      description: incident.description,
      triggers: incident.triggers,
      response: incident.response,
      outcome: incident.outcome,
      strategies: incident.strategies,
    }));

    const effectiveStrategies = student.strategies
      .filter((s: any) => s.effectiveness === 'EFFECTIVE' || s.effectiveness === 'HIGHLY_EFFECTIVE')
      .map((s: any) => ({
        title: s.title,
        description: s.description,
        notes: s.notes,
      }));

    return JSON.stringify({
      student: {
        name: `${student.firstName} ${student.lastName}`,
        grade: student.grade,
        condition: student.condition,
        conditionDetails: student.conditionDetails,
        supportLevel: student.supportLevel,
        accommodations: student.accommodations,
        iepGoals: student.iepGoals,
      },
      recentIncidents,
      effectiveStrategies,
      additionalContext,
    }, null, 2);
  }

  private buildPrompt(studentContext: string): string {
    return `
Based on the following student information and history, please provide a comprehensive engagement strategy:

${studentContext}

Please provide:
1. A clear, specific title for the strategy
2. A detailed description of the approach
3. Step-by-step implementation instructions that teachers and EAs can follow
4. Consider the student's specific condition, past incidents, and what has worked before

Format your response as JSON with the following structure:
{
  "title": "Strategy Title",
  "description": "Detailed description of the strategy and its rationale",
  "implementation": "Step-by-step implementation guide"
}

Focus on practical, evidence-based approaches that address the student's specific needs and triggers.
`;
  }

  private parseAIResponse(response: string): {
    title: string;
    description: string;
    implementation: string;
  } {
    try {
      // Try to parse as JSON first
      const parsed = JSON.parse(response);
      if (parsed.title && parsed.description && parsed.implementation) {
        return parsed;
      }
    } catch {
      // If JSON parsing fails, extract information using regex
      const titleMatch = response.match(/(?:title["\s]*:["\s]*|Title[:\s]+)([^"\n]+)/i);
      const descMatch = response.match(/(?:description["\s]*:["\s]*|Description[:\s]+)([^"]+?)(?=implementation|$)/is);
      const implMatch = response.match(/(?:implementation["\s]*:["\s]*|Implementation[:\s]+)([^"]+?)$/is);

      return {
        title: titleMatch?.[1]?.trim() || 'AI-Generated Strategy',
        description: descMatch?.[1]?.trim() || response.substring(0, 200) + '...',
        implementation: implMatch?.[1]?.trim() || 'Please refer to the full strategy description for implementation details.',
      };
    }

    // Fallback
    return {
      title: 'AI-Generated Engagement Strategy',
      description: response,
      implementation: 'Please review the strategy description and adapt to your specific classroom context.',
    };
  }

  async analyzeIncidentPatterns(studentId: string): Promise<{
    commonTriggers: string[];
    timePatterns: string[];
    locationPatterns: string[];
    recommendations: string[];
  }> {
    try {
      const incidents = await prisma.incident.findMany({
        where: { studentId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      if (incidents.length === 0) {
        return {
          commonTriggers: [],
          timePatterns: [],
          locationPatterns: [],
          recommendations: ['Insufficient incident data for pattern analysis'],
        };
      }

      const analysisData = {
        incidents: incidents.map(inc => ({
          date: inc.date,
          time: inc.time,
          location: inc.location,
          triggers: inc.triggers,
          description: inc.description,
          severity: inc.severity,
        })),
      };

      const prompt = `
Analyze the following incident data and identify patterns:

${JSON.stringify(analysisData, null, 2)}

Please provide:
1. Most common triggers (list top 5)
2. Time patterns (when incidents most frequently occur)
3. Location patterns (where incidents most frequently occur)
4. Specific recommendations to prevent future incidents

Format as JSON:
{
  "commonTriggers": ["trigger1", "trigger2"],
  "timePatterns": ["pattern1", "pattern2"],
  "locationPatterns": ["location1", "location2"],
  "recommendations": ["rec1", "rec2"]
}
`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a data analyst specializing in educational behavioral patterns. Provide clear, actionable insights.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 800,
        temperature: 0.3,
      });

      const response = completion.choices[0].message.content;
      if (!response) {
        throw new Error('No response from AI service');
      }

      try {
        return JSON.parse(response);
      } catch {
        return {
          commonTriggers: ['Pattern analysis available in full report'],
          timePatterns: ['Data analysis in progress'],
          locationPatterns: ['Comprehensive review needed'],
          recommendations: [response],
        };
      }

    } catch (error) {
      logger.error('Error analyzing incident patterns:', error);
      throw new Error('Failed to analyze incident patterns');
    }
  }
}