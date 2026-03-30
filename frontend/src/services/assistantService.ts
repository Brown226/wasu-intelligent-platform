import api from './api'
import { ApiResponse, PrimaryAssistant, SecondaryAssistant } from '../types'
import * as assistantCache from './assistantCache'

const assistantService = {
  async getPrimaryAssistants() {
    const res = await api.get<ApiResponse<PrimaryAssistant[]>>('/assistants/primary')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取一级助手失败')
    }
    return res.data.data || []
  },

  /**
   * 获取二级助手（带缓存）
   * @param primaryId - 一级助手 ID，不传则获取所有
   * @param forceRefresh - 是否强制刷新缓存
   */
  async getSecondaryAssistants(primaryId?: string, forceRefresh = false) {
    if (primaryId) {
      return assistantCache.getSecondaryAssistantsByPrimaryId(
        primaryId,
        (id) => this._fetchSecondaryAssistants(id),
        forceRefresh
      )
    } else {
      return assistantCache.getAllSecondaryAssistants(
        () => this._fetchSecondaryAssistants(),
        forceRefresh
      )
    }
  },

  /**
   * 内部方法：实际执行 API 请求
   */
  async _fetchSecondaryAssistants(primaryId?: string) {
    const res = await api.get<ApiResponse<SecondaryAssistant[]>>('/assistants/secondary', {
      params: primaryId ? { primary_id: primaryId } : undefined
    })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取二级助手失败')
    }
    return res.data.data || []
  },

  async getSecondaryAssistantById(id: string) {
    const res = await api.get<ApiResponse<SecondaryAssistant>>(`/assistants/secondary/${id}`)
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.error || '助手不存在')
    }
    return res.data.data
  },

  /**
   * 清除缓存
   * @param primaryId - 指定清除某个一级助手的缓存，不传则清除所有
   */
  clearCache(primaryId?: string) {
    assistantCache.clearCache(primaryId)
  },

  /**
   * 检查缓存是否有效
   * @param primaryId - 检查某个一级助手的缓存，不传则检查总缓存
   */
  isCacheValid(primaryId?: string) {
    return assistantCache.isCacheValid(primaryId)
  }
}

export default assistantService
