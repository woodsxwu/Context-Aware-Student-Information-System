import { Router } from 'express';
import { PrismaClient, UserRole } from '@sis/database';
import { query, validationResult } from 'express-validator';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';
import express from 'express';

const router = Router();
const prisma = new PrismaClient();

// Get dashboard overview
router.get('/dashboard', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    // Build where clause based on user role
    let studentWhere: any = {};
    let incidentWhere: any = {};
    let strategyWhere: any = {};

    if (req.user!.role !== UserRole.ADMIN) {
      const studentFilter = {
        assignments: {
          some: {
            userId: req.user!.id,
            isActive: true,
          },
        },
      };
      studentWhere = studentFilter;
      incidentWhere.student = studentFilter;
      strategyWhere.student = studentFilter;
    }

    const [
      totalStudents,
      totalIncidents,
      totalStrategies,
      recentIncidents,
      incidentTrends,
      strategyEffectiveness,
    ] = await Promise.all([
      prisma.student.count({ where: studentWhere }),
      prisma.incident.count({ where: incidentWhere }),
      prisma.strategy.count({ where: strategyWhere }),
      prisma.incident.findMany({
        where: {
          ...incidentWhere,
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          student: {
            select: {
              firstName: true,
              lastName: true,
              grade: true,
            },
          },
        },
      }),
      prisma.incident.groupBy({
        by: ['date'],
        where: {
          ...incidentWhere,
          date: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
        _count: {
          id: true,
        },
        orderBy: {
          date: 'desc',
        },
      }),
      prisma.strategy.groupBy({
        by: ['effectiveness'],
        where: strategyWhere,
        _count: {
          id: true,
        },
      }),
    ]);

    res.json({
      overview: {
        totalStudents,
        totalIncidents,
        totalStrategies,
      },
      recentIncidents,
      incidentTrends,
      strategyEffectiveness,
    });
  } catch (error) {
    next(error);
  }
});

// Get incident analytics
router.get('/incidents', [
  authenticate,
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('studentId').optional().isString(),
  query('grade').optional().isString(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { startDate, endDate, studentId, grade } = req.query;

    // Build where clause
    let where: any = {};

    // Role-based filtering
    if (req.user!.role !== UserRole.ADMIN) {
      where.student = {
        assignments: {
          some: {
            userId: req.user!.id,
            isActive: true,
          },
        },
      };
    }

    // Date filtering
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    // Student filtering
    if (studentId) where.studentId = studentId;
    if (grade) where.student = { ...where.student, grade };

    const [
      totalIncidents,
      severityBreakdown,
      locationBreakdown,
      triggerBreakdown,
      monthlyTrends,
      topStudents,
    ] = await Promise.all([
      prisma.incident.count({ where }),
      prisma.incident.groupBy({
        by: ['severity'],
        where,
        _count: {
          id: true,
        },
      }),
      prisma.incident.groupBy({
        by: ['location'],
        where,
        _count: {
          id: true,
        },
        orderBy: {
          _count: {
            id: 'desc',
          },
        },
        take: 10,
      }),
      prisma.incident.groupBy({
        by: ['triggers'],
        where,
        _count: {
          id: true,
        },
        orderBy: {
          _count: {
            id: 'desc',
          },
        },
        take: 10,
      }),
      prisma.$queryRaw`
        SELECT 
          DATE_TRUNC('month', date) as month,
          COUNT(*) as count
        FROM "Incident" i
        ${where.studentId ? `WHERE "studentId" = ${where.studentId}` : ''}
        GROUP BY DATE_TRUNC('month', date)
        ORDER BY month DESC
        LIMIT 12
      `,
      prisma.incident.groupBy({
        by: ['studentId'],
        where,
        _count: {
          id: true,
        },
        orderBy: {
          _count: {
            id: 'desc',
          },
        },
        take: 10,
      }),
    ]);

    // Get student details for top students
    const studentIds = topStudents.map(item => item.studentId);
    const studentDetails = await prisma.student.findMany({
      where: {
        id: {
          in: studentIds,
        },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        grade: true,
      },
    });

    const topStudentsWithDetails = topStudents.map(item => ({
      ...item,
      student: studentDetails.find(s => s.id === item.studentId),
    }));

    res.json({
      totalIncidents,
      severityBreakdown,
      locationBreakdown,
      triggerBreakdown,
      monthlyTrends,
      topStudents: topStudentsWithDetails,
    });
  } catch (error) {
    next(error);
  }
});

// Get strategy analytics
router.get('/strategies', [
  authenticate,
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('studentId').optional().isString(),
  query('createdBy').optional().isString(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { startDate, endDate, studentId, createdBy } = req.query;

    // Build where clause
    let where: any = {};

    // Role-based filtering
    if (req.user!.role !== UserRole.ADMIN) {
      where.student = {
        assignments: {
          some: {
            userId: req.user!.id,
            isActive: true,
          },
        },
      };
    }

    // Date filtering
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    // Other filters
    if (studentId) where.studentId = studentId;
    if (createdBy) where.createdBy = createdBy;

    const [
      totalStrategies,
      effectivenessBreakdown,
      aiVsManual,
      creatorBreakdown,
      effectivenessOverTime,
    ] = await Promise.all([
      prisma.strategy.count({ where }),
      prisma.strategy.groupBy({
        by: ['effectiveness'],
        where,
        _count: {
          id: true,
        },
      }),
      prisma.strategy.groupBy({
        by: ['isAiGenerated', 'effectiveness'],
        where,
        _count: {
          id: true,
        },
      }),
      prisma.strategy.groupBy({
        by: ['createdBy'],
        where,
        _count: {
          id: true,
        },
        orderBy: {
          _count: {
            id: 'desc',
          },
        },
        take: 10,
      }),
      prisma.$queryRaw`
        SELECT 
          DATE_TRUNC('month', "createdAt") as month,
          effectiveness,
          COUNT(*) as count
        FROM "Strategy" s
        ${where.studentId ? `WHERE "studentId" = ${where.studentId}` : ''}
        GROUP BY DATE_TRUNC('month', "createdAt"), effectiveness
        ORDER BY month DESC
        LIMIT 50
      `,
    ]);

    res.json({
      totalStrategies,
      effectivenessBreakdown,
      aiVsManual,
      creatorBreakdown,
      effectivenessOverTime,
    });
  } catch (error) {
    next(error);
  }
});

// Get student analytics
router.get('/students', [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.PRINCIPAL),
  query('grade').optional().isString(),
  query('condition').optional().isString(),
  query('supportLevel').optional().isIn(['LOW', 'MEDIUM', 'HIGH']),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { grade, condition, supportLevel } = req.query;

    let where: any = {};
    if (grade) where.grade = grade;
    if (condition) where.condition = condition;
    if (supportLevel) where.supportLevel = supportLevel;

    const [
      totalStudents,
      gradeDistribution,
      conditionDistribution,
      supportLevelDistribution,
      studentsWithMostIncidents,
      studentsWithMostStrategies,
    ] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.groupBy({
        by: ['grade'],
        where,
        _count: {
          id: true,
        },
        orderBy: {
          grade: 'asc',
        },
      }),
      prisma.student.groupBy({
        by: ['condition'],
        where,
        _count: {
          id: true,
        },
      }),
      prisma.student.groupBy({
        by: ['supportLevel'],
        where,
        _count: {
          id: true,
        },
      }),
      prisma.student.findMany({
        where,
        take: 10,
        orderBy: {
          incidents: {
            _count: 'desc',
          },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          grade: true,
          condition: true,
          _count: {
            select: {
              incidents: true,
            },
          },
        },
      }),
      prisma.student.findMany({
        where,
        take: 10,
        orderBy: {
          strategies: {
            _count: 'desc',
          },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          grade: true,
          condition: true,
          _count: {
            select: {
              strategies: true,
            },
          },
        },
      }),
    ]);

    res.json({
      totalStudents,
      gradeDistribution,
      conditionDistribution,
      supportLevelDistribution,
      studentsWithMostIncidents,
      studentsWithMostStrategies,
    });
  } catch (error) {
    next(error);
  }
});

export { router as analyticsRouter };