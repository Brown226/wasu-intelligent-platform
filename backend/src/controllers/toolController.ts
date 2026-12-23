import { Request, Response } from 'express'
import { toolService } from '../services/toolService.js'
import { MarkItDownService } from '../services/markitdownService.js'

export class ToolController {
  async getAllTools(req: Request, res: Response) {
    try {
      const tools = await toolService.getAllTools()
      res.json({ success: true, data: tools })
    } catch (error) {
      console.error('Get all tools error:', error)
      res.status(500).json({ success: false, message: '获取工具列表失败' })
    }
  }

  async getActiveTools(req: Request, res: Response) {
    try {
      const tools = await toolService.getActiveTools()
      res.json({ success: true, data: tools })
    } catch (error) {
      console.error('Get active tools error:', error)
      res.status(500).json({ success: false, message: '获取活跃工具列表失败' })
    }
  }

  async getToolById(req: Request, res: Response) {
    try {
      const { id } = req.params
      const tool = await toolService.getToolById(id)

      if (!tool) {
        return res.status(404).json({ success: false, message: '工具不存在' })
      }

      res.json({ success: true, data: tool })
    } catch (error) {
      console.error('Get tool by id error:', error)
      res.status(500).json({ success: false, message: '获取工具详情失败' })
    }
  }

  async createTool(req: Request, res: Response) {
    try {
      const { name, display_name, api_url, description, is_active } = req.body

      if (!name || !display_name || !api_url) {
        return res.status(400).json({ success: false, message: '缺少必填字段' })
      }

      const existingTool = await toolService.getToolByName(name)
      if (existingTool) {
        return res.status(400).json({ success: false, message: '工具名称已存在' })
      }

      const tool = await toolService.createTool({
        name,
        display_name,
        api_url,
        description,
        is_active
      })

      res.json({ success: true, data: tool, message: '工具创建成功' })
    } catch (error) {
      console.error('Create tool error:', error)
      res.status(500).json({ success: false, message: '创建工具失败' })
    }
  }

  async updateTool(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { display_name, api_url, description, is_active } = req.body

      const tool = await toolService.updateTool(id, {
        display_name,
        api_url,
        description,
        is_active
      })

      res.json({ success: true, data: tool, message: '工具更新成功' })
    } catch (error) {
      console.error('Update tool error:', error)
      if (error instanceof Error && error.message === 'Tool not found') {
        return res.status(404).json({ success: false, message: '工具不存在' })
      }
      res.status(500).json({ success: false, message: '更新工具失败' })
    }
  }

  async deleteTool(req: Request, res: Response) {
    try {
      const { id } = req.params
      await toolService.deleteTool(id)
      res.json({ success: true, message: '工具删除成功' })
    } catch (error) {
      console.error('Delete tool error:', error)
      if (error instanceof Error && error.message === 'Tool not found') {
        return res.status(404).json({ success: false, message: '工具不存在' })
      }
      res.status(500).json({ success: false, message: '删除工具失败' })
    }
  }

  async testToolConnection(req: Request, res: Response) {
    try {
      const { id } = req.params
      const tool = await toolService.getToolById(id)

      if (!tool) {
        return res.status(404).json({ success: false, message: '工具不存在' })
      }

      const markItDownService = new MarkItDownService(tool.api_url)
      const isConnected = await markItDownService.testConnection()

      if (isConnected) {
        res.json({ success: true, message: '连接成功' })
      } else {
        res.json({ success: false, message: '连接失败，请检查API地址是否正确' })
      }
    } catch (error) {
      console.error('Test tool connection error:', error)
      res.status(500).json({ success: false, message: '测试连接失败' })
    }
  }

  async getUsageLogs(req: Request, res: Response) {
    try {
      const { tool_id, user_id, status, limit, offset } = req.query

      const logs = await toolService.getUsageLogs({
        tool_id: tool_id as string,
        user_id: user_id as string,
        status: status as string,
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined
      })

      res.json({ success: true, data: logs })
    } catch (error) {
      console.error('Get usage logs error:', error)
      res.status(500).json({ success: false, message: '获取使用日志失败' })
    }
  }
}

export const toolController = new ToolController()
