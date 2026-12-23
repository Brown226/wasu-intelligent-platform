import express from 'express'
import { Response } from 'express'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest, authenticate, requireAdmin } from '../middleware/authMiddleware.js'
import { 
  getAccessibleAssistants, 
  getPrimaryAssistants, 
  getPrimaryAssistantById,
  getSecondaryAssistants,
  getSecondaryAssistantById,
  createPrimaryAssistant,
  updatePrimaryAssistant,
  deletePrimaryAssistant
} from '../controllers/assistantController.js'
import { listSecondaryAssistants, updateSecondaryAssistantApiConfig, triggerTestConnection, getSecondaryAssistantSyncStatus, createSecondaryAssistant, deleteSecondaryAssistant } from '../controllers/secondaryAssistantController.js'

const router = express.Router()

// 需要认证的路由
router.get('/accessible', authenticate, getAccessibleAssistants)
router.get('/primary', authenticate, getPrimaryAssistants)
router.get('/primary/:id', authenticate, getPrimaryAssistantById)
router.post('/primary', authenticate, requireAdmin, createPrimaryAssistant)
router.put('/primary/:id', authenticate, requireAdmin, updatePrimaryAssistant)
router.delete('/primary/:id', authenticate, requireAdmin, deletePrimaryAssistant)
router.get('/secondary', authenticate, getSecondaryAssistants)
router.post('/secondary', authenticate, requireAdmin, createSecondaryAssistant)
router.delete('/secondary/:id', authenticate, requireAdmin, deleteSecondaryAssistant)
router.get('/secondary/admin', authenticate, requireAdmin, listSecondaryAssistants)
router.get('/secondary/:id', authenticate, getSecondaryAssistantById)
router.post('/secondary/:id/test', authenticate, requireAdmin, triggerTestConnection)
router.get('/secondary/:id/sync-status', authenticate, requireAdmin, getSecondaryAssistantSyncStatus)
router.put('/secondary/:id/config', authenticate, requireAdmin, updateSecondaryAssistantApiConfig)

export default router