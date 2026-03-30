import { Router } from 'express'
import { toolController } from '../controllers/toolController.js'

const router = Router()

router.get('/', toolController.getAllTools.bind(toolController))
router.get('/active', toolController.getActiveTools.bind(toolController))
router.get('/logs', toolController.getUsageLogs.bind(toolController))
router.get('/:id', toolController.getToolById.bind(toolController))
router.post('/', toolController.createTool.bind(toolController))
router.put('/:id', toolController.updateTool.bind(toolController))
router.delete('/:id', toolController.deleteTool.bind(toolController))
router.post('/:id/test', toolController.testToolConnection.bind(toolController))

export default router
