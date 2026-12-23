import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/authMiddleware.js';
import { getHeatmapData, getKeywordsAnalysis, getTopQuestions, getDatabaseTables } from '../controllers/analyticsController.js';

const router = Router();

// 数据分析相关路由
router.get('/analysis/heatmap', authenticate, requireAdmin, getHeatmapData);
router.get('/analysis/keywords', authenticate, requireAdmin, getKeywordsAnalysis);
router.get('/analysis/top-questions', authenticate, requireAdmin, getTopQuestions);
router.get('/analysis/tables', authenticate, requireAdmin, getDatabaseTables);

export default router;