import { Router } from 'express';
import { PrismaClient, UserRole } from '@sis/database';
import { body, query, validationResult } from 'express-validator';
import { authenticate, authorize, authorizeStudentAccess, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import express from 'express';

const router = Router();
const prisma = new PrismaClient();

// Get all students (with pagination and filtering)
router.get('/', [
  authenticate,
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('grade').optional().isString(),
  query('supportLevel').optional().isIn(['LOW', 'MODERATE', 'HIGH', 'INTENSIVE']),
  query('search').optional().isString(),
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
    
    const { grade, supportLevel, search } = req.query;

    // Build where clause based on user role
    let where: any = { isActive: true };

    // Non-admin users can only see students they're assigned to
    if (req.user!.role !== UserRole.ADMIN) {
      where.assignments = {
        some: {
          userId: req.user!.id,
          isActive: true,
        },
      };
    }

    // Apply filters
    if (grade) where.grade = grade;
    if (supportLevel) where.supportLevel = supportLevel;
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { studentId: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        skip: offset,
        take: limit,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        include: {
          assignments: {
            where: { isActive: true },
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  role: true,
                },
              },
            },
          },
          incidents: {
            where: {
              createdAt: {
                gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
              },
            },
            select: { id: true, severity: true, createdAt: true },
          },
          _count: {
            select: {
              incidents: true,
              strategies: true,
            },
          },
        },
      }),
      prisma.student.count({ where }),
    ]);

    res.json({
      students,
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

// Get student by ID
router.get('/:studentId', [
  authenticate,
  authorizeStudentAccess,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { studentId } = req.params;

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        assignments: {
          where: { isActive: true },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                role: true,
              },
            },
          },
        },
        incidents: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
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
        },
        strategies: {
          orderBy: { createdAt: 'desc' },
          take: 10,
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
        progressReports: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!student) {
      throw new AppError('Student not found', 404);
    }

    res.json({ student });
  } catch (error) {
    next(error);
  }
});

// Create new student (admin only)
router.post('/', [
  authenticate,
  authorize(UserRole.ADMIN),
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('dateOfBirth').isISO8601(),
  body('grade').notEmpty().trim(),
  body('studentId').notEmpty().trim(),
  body('supportLevel').isIn(['LOW', 'MODERATE', 'HIGH', 'INTENSIVE']),
  body('emergencyContact').notEmpty().trim(),
  body('emergencyPhone').notEmpty().trim(),
  body('condition').optional().trim(),
  body('conditionDetails').optional().trim(),
  body('medicalInfo').optional().trim(),
  body('accommodations').optional().isArray(),
  body('iepGoals').optional().trim(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const studentData = {
      ...req.body,
      dateOfBirth: new Date(req.body.dateOfBirth),
      accommodations: req.body.accommodations || [],
    };

    const student = await prisma.student.create({
      data: studentData,
      include: {
        assignments: {
          include: {
            user: {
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

    logger.info(`New student created: ${student.firstName} ${student.lastName} by ${req.user!.email}`);

    res.status(201).json({ student });
  } catch (error) {
    next(error);
  }
});

// Update student
router.put('/:studentId', [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.PRINCIPAL),
  authorizeStudentAccess,
  body('firstName').optional().notEmpty().trim(),
  body('lastName').optional().notEmpty().trim(),
  body('dateOfBirth').optional().isISO8601(),
  body('grade').optional().notEmpty().trim(),
  body('supportLevel').optional().isIn(['LOW', 'MODERATE', 'HIGH', 'INTENSIVE']),
  body('emergencyContact').optional().notEmpty().trim(),
  body('emergencyPhone').optional().notEmpty().trim(),
  body('condition').optional().trim(),
  body('conditionDetails').optional().trim(),
  body('medicalInfo').optional().trim(),
  body('accommodations').optional().isArray(),
  body('iepGoals').optional().trim(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { studentId } = req.params;
    const updateData: any = { ...req.body };

    if (updateData.dateOfBirth) {
      updateData.dateOfBirth = new Date(updateData.dateOfBirth);
    }

    const student = await prisma.student.update({
      where: { id: studentId },
      data: updateData,
      include: {
        assignments: {
          where: { isActive: true },
          include: {
            user: {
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

    logger.info(`Student updated: ${student.firstName} ${student.lastName} by ${req.user!.email}`);

    res.json({ student });
  } catch (error) {
    next(error);
  }
});

// Assign staff to student
router.post('/:studentId/assignments', [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.PRINCIPAL),
  body('userId').notEmpty(),
  body('role').notEmpty().trim(),
  body('startDate').optional().isISO8601(),
  body('notes').optional().trim(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { studentId } = req.params;
    const { userId, role, startDate, notes } = req.body;

    // Check if assignment already exists
    const existingAssignment = await prisma.studentAssignment.findUnique({
      where: {
        studentId_userId_role: {
          studentId,
          userId,
          role,
        },
      },
    });

    if (existingAssignment && existingAssignment.isActive) {
      res.status(400).json({ error: 'Assignment already exists and is active' });
      return;
    }

    const assignment = await prisma.studentAssignment.create({
      data: {
        studentId,
        userId,
        role,
        startDate: startDate ? new Date(startDate) : new Date(),
        notes,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
        student: {
          select: {
            firstName: true,
            lastName: true,
            studentId: true,
          },
        },
      },
    });

    logger.info(`Staff assignment created: ${assignment.user.firstName} ${assignment.user.lastName} assigned to ${assignment.student.firstName} ${assignment.student.lastName}`);

    res.status(201).json({ assignment });
  } catch (error) {
    next(error);
  }
});

// Deactivate student (soft delete)
router.delete('/:studentId', [
  authenticate,
  authorize(UserRole.ADMIN),
  authorizeStudentAccess,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { studentId } = req.params;

    const student = await prisma.student.update({
      where: { id: studentId },
      data: { isActive: false },
      select: {
        firstName: true,
        lastName: true,
        studentId: true,
      },
    });

    logger.info(`Student deactivated: ${student.firstName} ${student.lastName} by ${req.user!.email}`);

    res.json({ message: 'Student deactivated successfully', student });
  } catch (error) {
    next(error);
  }
});

export { router as studentsRouter };