import express from 'express'
import { authenticate as authenticateToken } from '../middleware/authMiddleware'
import { listConversations, listMessages, sendMessage, updateConversation } from '../controllers/chatController'

const router = express.Router()

router.get('/conversations', authenticateToken, listConversations)
router.get('/messages', authenticateToken, listMessages)
router.post('/send', authenticateToken, sendMessage)
router.post('/conversation/update', authenticateToken, updateConversation)

export default router
