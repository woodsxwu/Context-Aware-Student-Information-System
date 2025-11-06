import { Router } from 'express';
import { PrismaClient, UserRole } from '@sis/database';
import { body, query, validationResult, param } from 'express-validator';
import bcrypt from 'bcrypt';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import express from 'express';

const router = Router();
const prisma = new PrismaClient();

// Get all users (admin only)
router.get('/', [
  authenticate,
  authorize(UserRole.ADMIN),
  query('role').optional().isIn(['ADMIN', 'PRINCIPAL', 'TEACHER', 'COUNSELOR', 'AIDE']),
  query('isActive').optional().isBoolean(),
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

    const { role, isActive } = req.query;

    let where: any = {};
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: offset,
        take: limit,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              studentAssignments: true,
              incidents: true,
              strategies: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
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

// Get user by ID
router.get('/:userId', [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.PRINCIPAL),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        studentAssignments: {
          where: { isActive: true },
          include: {
            student: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                grade: true,
                condition: true,
                supportLevel: true,
              },
            },
          },
        },
        incidents: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            date: true,
            severity: true,
            description: true,
            student: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        strategies: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            title: true,
            effectiveness: true,
            createdAt: true,
            student: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

// Create user
router.post('/', [
  authenticate,
  authorize(UserRole.ADMIN),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').isString().notEmpty(),
  body('lastName').isString().notEmpty(),
  body('role').isIn(Object.values(UserRole)),
  body('username').isString().notEmpty(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { email, password, firstName, lastName, role, username } = req.body;

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { username }
        ]
      }
    });

    if (existingUser) {
      res.status(400).json({ 
        error: existingUser.email === email ? 'Email already exists' : 'Username already exists' 
      });
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        firstName,
        lastName,
        role,
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
    });

    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
});

// Update user
router.put('/:id', [
  authenticate,
  authorize(UserRole.ADMIN),
  param('id').isString(),
  body('email').optional().isEmail().normalizeEmail(),
  body('firstName').optional().isString().notEmpty(),
  body('lastName').optional().isString().notEmpty(),
  body('role').optional().isIn(Object.values(UserRole)),
  body('isActive').optional().isBoolean(),
  body('username').optional().isString().notEmpty(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { id } = req.params;
    const updateData = req.body;

    // Remove password from update data if provided (use separate endpoint)
    delete updateData.password;

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    res.json(user);
  } catch (error) {
    next(error);
  }
});

// Change password
router.put('/:id/password', [
  authenticate,
  param('id').isString(),
  body('currentPassword').isString().notEmpty(),
  body('newPassword').isLength({ min: 6 }),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;

    // Only allow users to change their own password or admins to change any password
    if (req.user!.id !== id && req.user!.role !== UserRole.ADMIN) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    // Get current user
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Verify current password (skip for admin changing other user's password)
    if (req.user!.id === id) {
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        res.status(400).json({ error: 'Current password is incorrect' });
        return;
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
});

// Delete user
router.delete('/:id', [
  authenticate,
  authorize(UserRole.ADMIN),
  param('id').isString(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { id } = req.params;

    // Prevent deleting self
    if (req.user!.id === id) {
      res.status(400).json({ error: 'Cannot delete your own account' });
      return;
    }

    // Soft delete by setting isActive to false
    await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Reset user password (admin only)
router.put('/:userId/reset-password', [
  authenticate,
  authorize(UserRole.ADMIN),
  body('newPassword').isLength({ min: 8 }),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { userId } = req.params;
    const { newPassword } = req.body;

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const user = await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });

    logger.info(`Password reset for user: ${user.email} by ${req.user!.email}`);

    res.json({ message: 'Password reset successfully', user });
  } catch (error) {
    next(error);
  }
});

// Deactivate user (admin only)
router.delete('/:userId', [
  authenticate,
  authorize(UserRole.ADMIN),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { userId } = req.params;

    // Prevent admin from deactivating themselves
    if (userId === req.user!.id) {
      throw new AppError('Cannot deactivate your own account', 400);
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });

    logger.info(`User deactivated: ${user.email} by ${req.user!.email}`);

    res.json({ message: 'User deactivated successfully', user });
  } catch (error) {
    next(error);
  }
});

// Get user statistics
router.get('/:userId/stats', [
  authenticate,
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const { userId } = req.params;

    // Users can only view their own stats, unless admin
    if (req.user!.role !== UserRole.ADMIN && req.user!.id !== userId) {
      throw new AppError('Not authorized to view these statistics', 403);
    }

    const [
      totalStudents,
      totalIncidents,
      totalStrategies,
      recentActivity,
      effectivenessStats,
    ] = await Promise.all([
      prisma.studentAssignment.count({
        where: { userId, isActive: true },
      }),
      prisma.incident.count({
        where: { reportedBy: userId },
      }),
      prisma.strategy.count({
        where: { createdBy: userId },
      }),
      prisma.incident.findMany({
        where: {
          reportedBy: userId,
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
        select: {
          createdAt: true,
          severity: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.strategy.groupBy({
        by: ['effectiveness'],
        where: { createdBy: userId },
        _count: true,
      }),
    ]);

    res.json({
      userId,
      totalStudents,
      totalIncidents,
      totalStrategies,
      recentActivity,
      effectivenessStats,
    });
  } catch (error) {
    next(error);
  }
});

export { router as usersRouter };