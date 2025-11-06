import { Router } from 'express';
import { PrismaClient, UserRole } from '@sis/database';
import { body, query, validationResult } from 'express-validator';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import express from 'express';

const router = Router();
const prisma = new PrismaClient();

// Get strategies (with filtering and pagination)
router.get('/', [
  authenticate,
  query('studentId').optional().isString(),
  query('incidentId').optional().isString(),
  query('effectiveness').optional().isIn(['NOT_EFFECTIVE', 'SOMEWHAT_EFFECTIVE', 'EFFECTIVE', 'HIGHLY_EFFECTIVE']),
  query('isAiGenerated').optional().isBoolean(),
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

    const { studentId, incidentId, effectiveness, isAiGenerated } = req.query;

    // Build where clause based on user role
    let where: any = {};

    // Non-admin users can only see strategies for students they're assigned to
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
    if (incidentId) where.incidentId = incidentId;
    if (effectiveness) where.effectiveness = effectiveness;
    if (isAiGenerated !== undefined) where.isAiGenerated = isAiGenerated === 'true';

    const [strategies, total] = await Promise.all([
      prisma.strategy.findMany({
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
          incident: {
            select: {
              id: true,
              date: true,
              severity: true,
              description: true,
            },
          },
          creator: {
            select: {
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
      }),
      prisma.strategy.count({ where }),
    ]);

    res.json({
      strategies,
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

// Get strategy by ID
router.get('/:strategyId', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { strategyId } = req.params;

    const strategy = await prisma.strategy.findUnique({
      where: { id: strategyId },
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
        incident: {
          select: {
            id: true,
            date: true,
            time: true,
            location: true,
            severity: true,
            description: true,
            triggers: true,
            context: true,
            response: true,
            outcome: true,
          },
        },
        creator: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!strategy) {
      throw new AppError('Strategy not found', 404);
    }

    // Check if user has access to this student
    if (req.user!.role !== UserRole.ADMIN) {
      const hasAccess = await prisma.studentAssignment.findFirst({
        where: {
          studentId: strategy.studentId,
          userId: req.user!.id,
          isActive: true,
        },
      });

      if (!hasAccess) {
        throw new AppError('Not authorized to access this strategy', 403);
      }
    }

    res.json({ strategy });
  } catch (error) {
    next(error);
  }
});

// Create new strategy
router.post('/', [
  authenticate,
  body('studentId').notEmpty(),
  body('title').notEmpty().trim(),
  body('description').notEmpty().trim(),
  body('implementation').notEmpty().trim(),
  body('incidentId').optional().isString(),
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
        throw new AppError('Not authorized to create strategies for this student', 403);
      }
    }

    const strategyData = {
      ...req.body,
      createdBy: req.user!.id,
      dateUsed: req.body.dateUsed ? new Date(req.body.dateUsed) : null,
    };

    const strategy = await prisma.strategy.create({
      data: strategyData,
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            grade: true,
          },
        },
        creator: {
          select: {
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    logger.info(`New strategy created for ${strategy.student.firstName} ${strategy.student.lastName} by ${req.user!.email}`);

    res.status(201).json({ strategy });
  } catch (error) {
    next(error);
  }
});

// Update strategy
router.put('/:strategyId', [
  authenticate,
  body('title').optional().notEmpty().trim(),
  body('description').optional().notEmpty().trim(),
  body('implementation').optional().notEmpty().trim(),
  body('effectiveness').optional().isIn(['NOT_EFFECTIVE', 'SOMEWHAT_EFFECTIVE', 'EFFECTIVE', 'HIGHLY_EFFECTIVE']),
  body('notes').optional().trim(),
  body('dateUsed').optional().isISO8601(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { strategyId } = req.params;

    // Get the strategy to check ownership and student access
    const existingStrategy = await prisma.strategy.findUnique({
      where: { id: strategyId },
      select: { createdBy: true, studentId: true },
    });

    if (!existingStrategy) {
      throw new AppError('Strategy not found', 404);
    }

    // Check if user can modify this strategy
    const canModify = req.user!.role === UserRole.ADMIN || 
                     req.user!.id === existingStrategy.createdBy;

    if (!canModify) {
      // Check if user has access to the student
      const hasStudentAccess = await prisma.studentAssignment.findFirst({
        where: {
          studentId: existingStrategy.studentId,
          userId: req.user!.id,
          isActive: true,
        },
      });

      if (!hasStudentAccess) {
        throw new AppError('Not authorized to modify this strategy', 403);
      }
    }

    const updateData: any = { ...req.body };
    if (updateData.dateUsed) {
      updateData.dateUsed = new Date(updateData.dateUsed);
    }

    const strategy = await prisma.strategy.update({
      where: { id: strategyId },
      data: updateData,
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            grade: true,
          },
        },
        creator: {
          select: {
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });

    logger.info(`Strategy updated by ${req.user!.email}: ${strategyId}`);

    res.json({ strategy });
  } catch (error) {
    next(error);
  }
});

// Update strategy effectiveness
router.put('/:strategyId/effectiveness', [
  authenticate,
  body('effectiveness').isIn(['NOT_EFFECTIVE', 'SOMEWHAT_EFFECTIVE', 'EFFECTIVE', 'HIGHLY_EFFECTIVE']),
  body('notes').optional().trim(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { strategyId } = req.params;

    const strategy = await prisma.strategy.update({
      where: { id: strategyId },
      data: {
        effectiveness: req.body.effectiveness,
        notes: req.body.notes,
      },
    });

    logger.info(`Strategy effectiveness updated by ${req.user!.email}: ${strategyId}`);

    res.json({ strategy });
  } catch (error) {
    next(error);
  }
});

// Delete strategy
router.delete('/:strategyId', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { strategyId } = req.params;

    // Get the strategy to check ownership
    const existingStrategy = await prisma.strategy.findUnique({
      where: { id: strategyId },
      select: { 
        createdBy: true, 
        studentId: true,
        student: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!existingStrategy) {
      throw new AppError('Strategy not found', 404);
    }

    // Only admins or the creator can delete
    const canDelete = req.user!.role === UserRole.ADMIN || 
                     req.user!.id === existingStrategy.createdBy;

    if (!canDelete) {
      throw new AppError('Not authorized to delete this strategy', 403);
    }

    await prisma.strategy.delete({
      where: { id: strategyId },
    });

    logger.info(`Strategy deleted by ${req.user!.email}: ${strategyId} for ${existingStrategy.student.firstName} ${existingStrategy.student.lastName}`);

    res.json({ message: 'Strategy deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Get effective strategies for a student
router.get('/student/:studentId/effective', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { studentId } = req.params;

    // Check student access
    if (req.user!.role !== UserRole.ADMIN) {
      const hasAccess = await prisma.studentAssignment.findFirst({
        where: {
          studentId,
          userId: req.user!.id,
          isActive: true,
        },
      });

      if (!hasAccess) {
        throw new AppError('Not authorized to access strategies for this student', 403);
      }
    }

    const effectiveStrategies = await prisma.strategy.findMany({
      where: {
        studentId,
        effectiveness: {
          in: ['EFFECTIVE', 'HIGHLY_EFFECTIVE'],
        },
      },
      orderBy: [
        { effectiveness: 'desc' },
        { createdAt: 'desc' },
      ],
      include: {
        creator: {
          select: {
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        incident: {
          select: {
            date: true,
            triggers: true,
            severity: true,
          },
        },
      },
    });

    res.json({ strategies: effectiveStrategies });
  } catch (error) {
    next(error);
  }
});

// Get strategy effectiveness statistics
router.get('/stats/effectiveness', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { studentId, createdBy } = req.query;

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
    if (createdBy) where.createdBy = createdBy;

    const [
      effectivenessBreakdown,
      aiVsManualEffectiveness,
      totalStrategies,
    ] = await Promise.all([
      prisma.strategy.groupBy({
        by: ['effectiveness'],
        where,
        _count: true,
      }),
      prisma.strategy.groupBy({
        by: ['isAiGenerated', 'effectiveness'],
        where,
        _count: true,
      }),
      prisma.strategy.count({ where }),
    ]);

    res.json({
      totalStrategies,
      effectivenessBreakdown,
      aiVsManualEffectiveness,
    });
  } catch (error) {
    next(error);
  }
});

export { router as strategiesRouter };