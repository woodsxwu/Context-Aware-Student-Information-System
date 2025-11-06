import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { AIService } from '../services/aiService';
import express from 'express';

const router = Router();

// Delay AIService instantiation until it's actually needed
let aiService: AIService | null = null;

const getAIService = (): AIService => {
  if (!aiService) {
    aiService = new AIService();
  }
  return aiService;
};

// Generate engagement strategy
router.post('/strategy/generate', [
  authenticate,
  body('studentId').isString().notEmpty(),
  body('context').optional().isString(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { studentId, context } = req.body;

    const strategy = await getAIService().generateEngagementStrategy(studentId, context);

    res.json({
      success: true,
      strategy,
    });
  } catch (error) {
    next(error);
  }
});

// Analyze incident patterns
router.post('/incidents/analyze', [
  authenticate,
  body('studentId').isString().notEmpty(),
], async (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { studentId } = req.body;

    const analysis = await getAIService().analyzeIncidentPatterns(studentId);

    res.json({
      success: true,
      analysis,
    });
  } catch (error) {
    next(error);
  }
});

export { router as aiRouter };