import { Router } from 'express';
import { PrismaClient, UserRole } from '@sis/database';
import { body, query, validationResult } from 'express-validator';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import express from 'express';

const router = Router();
const prisma = new PrismaClient();

// Get all incidents (with filtering)
router.get('/', [
  authenticate,
  query('studentId').optional().isString(),
  query('severity').optional().isIn(['LOW', 'MODERATE', 'HIGH', 'CRITICAL']),
  query('location').optional().isString(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const { studentId, severity, startDate, endDate } = req.query;

    // Build where clause based on user role
    let where: any = {};

    // Non-admin users can only see incidents for students they're assigned to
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

    // Apply filters
    if (studentId) where.studentId = studentId;
    if (severity) where.severity = severity;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const [incidents, total] = await Promise.all([
      prisma.incident.findMany({
        where,
        skip: offset,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              grade: true,
              condition: true,
            },
          },
          reporter: {
            select: {
              firstName: true,
              lastName: true,
              role: true,
            },
          },
          strategies: {
            select: {
              id: true,
              title: true,
              effectiveness: true,
            },
          },
        },
      }),
      prisma.incident.count({ where }),
    ]);

    res.json({
      incidents,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get incident by ID
router.get('/:incidentId', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { incidentId } = req.params;

    const incident = await prisma.incident.findUnique({
      where: { id: incidentId },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            grade: true,
            condition: true,
            supportLevel: true,
            accommodations: true,
          },
        },
        reporter: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
        strategies: {
          include: {
            creator: {
              select: {
                firstName: true,
                lastName: true,
                role: true,
              },
            },
          },
        },
      },
    });

    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    // Check if user has access to this student
    if (req.user!.role !== UserRole.ADMIN) {
      const hasAccess = await prisma.studentAssignment.findFirst({
        where: {
          studentId: incident.studentId,
          userId: req.user!.id,
          isActive: true,
        },
      });

      if (!hasAccess) {
        throw new AppError('Not authorized to access this incident', 403);
      }
    }

    res.json({ incident });
  } catch (error) {
    next(error);
  }
});

// Create new incident
router.post('/', [
  authenticate,
  body('studentId').notEmpty(),
  body('date').isISO8601(),
  body('time').matches(/^(0?[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/),
  body('location').notEmpty().trim(),
  body('description').notEmpty().trim(),
  body('triggers').isArray(),
  body('severity').isIn(['LOW', 'MODERATE', 'HIGH', 'CRITICAL']),
  body('response').notEmpty().trim(),
  body('outcome').optional().trim(),
  body('followUpRequired').optional().isBoolean(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    // Check if user has access to this student
    if (req.user!.role !== UserRole.ADMIN) {
      const hasAccess = await prisma.studentAssignment.findFirst({
        where: {
          studentId: req.body.studentId,
          userId: req.user!.id,
          isActive: true,
        },
      });

      if (!hasAccess) {
        throw new AppError('Not authorized to create incidents for this student', 403);
      }
    }

    const incidentData = {
      ...req.body,
      reportedBy: req.user!.id,
      date: new Date(req.body.date),
    };

    const incident = await prisma.incident.create({
      data: incidentData,
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            grade: true,
          },
        },
        reporter: {
          select: {
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    logger.info(`New incident created for ${incident.student.firstName} ${incident.student.lastName} by ${req.user!.email}`);

    res.status(201).json({ incident });
  } catch (error) {
    next(error);
  }
});

// Update incident
router.put('/:incidentId', [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.PRINCIPAL),
  body('date').optional().isISO8601(),
  body('time').optional().matches(/^(0?[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/),
  body('location').optional().notEmpty().trim(),
  body('description').optional().notEmpty().trim(),
  body('triggers').optional().isArray(),
  body('severity').optional().isIn(['LOW', 'MODERATE', 'HIGH', 'CRITICAL']),
  body('response').optional().notEmpty().trim(),
  body('outcome').optional().trim(),
  body('followUpRequired').optional().isBoolean(),
  body('isResolved').optional().isBoolean(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { incidentId } = req.params;

    // Get the incident to check ownership and student access
    const existingIncident = await prisma.incident.findUnique({
      where: { id: incidentId },
      select: { reportedBy: true, studentId: true },
    });

    if (!existingIncident) {
      throw new AppError('Incident not found', 404);
    }

    // Check if user can modify this incident
    const canModify = req.user!.role === UserRole.ADMIN || 
                     req.user!.id === existingIncident.reportedBy;

    if (!canModify) {
      // Check if user has access to the student
      const hasStudentAccess = await prisma.studentAssignment.findFirst({
        where: {
          studentId: existingIncident.studentId,
          userId: req.user!.id,
          isActive: true,
        },
      });

      if (!hasStudentAccess) {
        throw new AppError('Not authorized to modify this incident', 403);
      }
    }

    const updateData: any = { ...req.body };
    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }

    const incident = await prisma.incident.update({
      where: { id: incidentId },
      data: updateData,
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            grade: true,
          },
        },
        reporter: {
          select: {
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        strategies: {
          select: {
            id: true,
            title: true,
            effectiveness: true,
          },
        },
      },
    });

    logger.info(`Incident updated by ${req.user!.email}: ${incidentId}`);

    res.json({ incident });
  } catch (error) {
    next(error);
  }
});

// Delete incident
router.delete('/:incidentId', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { incidentId } = req.params;

    const incident = await prisma.incident.delete({
      where: { id: incidentId },
      select: {
        id: true,
        student: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    logger.info(`Incident deleted by ${req.user!.email}: ${incidentId} for ${incident.student.firstName} ${incident.student.lastName}`);

    res.json({ message: 'Incident deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Get incident statistics for a student
router.get('/student/:studentId/stats', [
  authenticate,
  query('timeframe').optional().isIn(['week', 'month', 'quarter', 'year']),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { studentId, startDate, endDate } = req.query;

    let where: any = {};

    // Apply role-based filtering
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

    if (studentId) where.studentId = studentId;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const [
      totalIncidents,
      severityBreakdown,
      monthlyTrends,
      topTriggers,
    ] = await Promise.all([
      prisma.incident.count({ where }),
      prisma.incident.groupBy({
        by: ['severity'],
        where,
        _count: true,
      }),
      prisma.$queryRaw`
        SELECT 
          DATE_TRUNC('month', date) as month,
          COUNT(*) as count
        FROM incidents 
        WHERE ${studentId ? 'student_id = ' + studentId : '1=1'}
        GROUP BY DATE_TRUNC('month', date)
        ORDER BY month DESC
        LIMIT 12
      `,
      prisma.$queryRaw`
        SELECT 
          UNNEST(triggers) as trigger,
          COUNT(*) as count
        FROM incidents 
        WHERE ${studentId ? 'student_id = ' + studentId : '1=1'}
        GROUP BY trigger
        ORDER BY count DESC
        LIMIT 10
      `,
    ]);

    res.json({
      totalIncidents,
      severityBreakdown,
      monthlyTrends,
      topTriggers,
    });
  } catch (error) {
    next(error);
  }
});

export { router as incidentsRouter };