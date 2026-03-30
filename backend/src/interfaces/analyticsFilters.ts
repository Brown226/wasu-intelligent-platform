export interface AnalyticsFilters {
  startDate?: string
  endDate?: string
  period?: 'day' | 'week' | 'month'
  assistantIds?: string[]
  departments?: string[]
  limit?: number
  offset?: number
}