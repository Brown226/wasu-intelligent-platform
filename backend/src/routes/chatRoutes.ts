import express from 'express'
import { authenticate as authenticateToken } from '../middleware/authMiddleware.js'
import { listConversations, listMessages, sendMessage, updateConversation, deleteConversation, uploadFile, convertFile, reverseConvert } from '../controllers/chatController.js'
import multer from 'multer'

const storage = multer.memoryStorage()

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024
  }
})

const router = express.Router()

router.get('/conversations', authenticateToken, listConversations)
router.get('/messages', authenticateToken, listMessages)
router.post('/send', authenticateToken, sendMessage)
router.post('/conversation/update', authenticateToken, updateConversation)
router.delete('/conversation', authenticateToken, deleteConversation)
router.post('/upload', authenticateToken, upload.single('file'), uploadFile)
router.post('/convert-file', authenticateToken, upload.single('file'), convertFile)
router.post('/reverse-convert', authenticateToken, upload.single('file'), reverseConvert)

export default router
