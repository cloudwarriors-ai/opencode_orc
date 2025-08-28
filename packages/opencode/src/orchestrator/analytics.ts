import { App } from "../app/app"
import { Log } from "../util/log"
import { OrchestratorTypes } from "./types"

export namespace QualityAnalytics {
  const log = Log.create({ service: "orchestrator.analytics" })

  // In-memory storage for quality metrics (in production, this could be persisted)
  const state = App.state("orchestrator.analytics", () => {
    return {
      taskHistory: [] as Array<{
        task: string
        timestamp: number
        iterations: number
        finalScore: number
        qualityProgression: OrchestratorTypes.QualityRating[]
        success: boolean
        timeSpent: number
      }>,
      sessionMetrics: {
        totalTasks: 0,
        successfulTasks: 0,
        failedTasks: 0,
        averageIterations: 0,
        averageQualityScore: 0,
        averageTimeSpent: 0,
        qualityDistribution: {
          fiveStars: 0,
          fourStars: 0,
          threeStars: 0,
          twoStars: 0,
          oneStar: 0
        },
        commonIssues: [] as string[]
      }
    }
  })

  /**
   * Record a completed task for analytics
   */
  export function recordTask(
    task: string,
    result: OrchestratorTypes.MultiAgentResult
  ): void {
    try {
      const analytics = state()
      const timestamp = Date.now()

      // Add to task history
      analytics.taskHistory.push({
        task: task.substring(0, 200), // Truncate for storage
        timestamp,
        iterations: result.iterations,
        finalScore: result.finalScore,
        qualityProgression: result.qualityProgression,
        success: result.success,
        timeSpent: result.timeSpent
      })

      // Keep only last 1000 tasks to prevent memory issues
      if (analytics.taskHistory.length > 1000) {
        analytics.taskHistory = analytics.taskHistory.slice(-1000)
      }

      // Update session metrics
      updateSessionMetrics(analytics)

      log.debug("Task recorded for analytics", {
        task: task.substring(0, 100),
        finalScore: result.finalScore,
        iterations: result.iterations,
        success: result.success
      })

    } catch (error) {
      log.error("Failed to record task analytics", { error })
    }
  }

  /**
   * Update aggregated session metrics
   */
  function updateSessionMetrics(analytics: ReturnType<typeof state>): void {
    const history = analytics.taskHistory
    const metrics = analytics.sessionMetrics

    metrics.totalTasks = history.length
    metrics.successfulTasks = history.filter(t => t.success).length
    metrics.failedTasks = history.filter(t => !t.success).length

    if (history.length === 0) return

    // Calculate averages
    metrics.averageIterations = history.reduce((sum, t) => sum + t.iterations, 0) / history.length
    metrics.averageQualityScore = history.reduce((sum, t) => sum + t.finalScore, 0) / history.length
    metrics.averageTimeSpent = history.reduce((sum, t) => sum + t.timeSpent, 0) / history.length

    // Calculate quality distribution
    const distribution = {
      fiveStars: 0,
      fourStars: 0,
      threeStars: 0,
      twoStars: 0,
      oneStar: 0
    }

    history.forEach(task => {
      const score = task.finalScore
      if (score >= 4.5) distribution.fiveStars++
      else if (score >= 3.5) distribution.fourStars++
      else if (score >= 2.5) distribution.threeStars++
      else if (score >= 1.5) distribution.twoStars++
      else distribution.oneStar++
    })

    metrics.qualityDistribution = distribution

    // Extract common issues from recent tasks
    const recentTasks = history.slice(-50) // Last 50 tasks
    const allIssues = recentTasks.flatMap(task => 
      task.qualityProgression.flatMap(rating => 
        rating.issues.map(issue => issue.description)
      )
    )

    const issueFreq = new Map<string, number>()
    allIssues.forEach(issue => {
      issueFreq.set(issue, (issueFreq.get(issue) || 0) + 1)
    })

    metrics.commonIssues = Array.from(issueFreq.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([issue]) => issue)
  }

  /**
   * Get current analytics data
   */
  export function getAnalytics(): OrchestratorTypes.QualityAnalytics {
    const analytics = state()
    const metrics = analytics.sessionMetrics

    return {
      tasksCompleted: metrics.totalTasks,
      averageIterations: Math.round(metrics.averageIterations * 100) / 100,
      averageQualityScore: Math.round(metrics.averageQualityScore * 100) / 100,
      qualityDistribution: metrics.qualityDistribution,
      commonIssues: metrics.commonIssues,
      improvementTrends: analytics.taskHistory
        .slice(-20) // Last 20 tasks for trend
        .map(t => t.finalScore)
    }
  }

  /**
   * Get detailed task history
   */
  export function getTaskHistory(limit: number = 50) {
    const analytics = state()
    return analytics.taskHistory
      .slice(-limit)
      .map(task => ({
        ...task,
        timestamp: new Date(task.timestamp).toISOString()
      }))
  }

  /**
   * Get quality trends over time
   */
  export function getQualityTrends(days: number = 7) {
    const analytics = state()
    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000)
    
    const recentTasks = analytics.taskHistory
      .filter(task => task.timestamp >= cutoff)
      .sort((a, b) => a.timestamp - b.timestamp)

    // Group by day
    const dailyStats = new Map<string, { scores: number[], count: number }>()
    
    recentTasks.forEach(task => {
      const day = new Date(task.timestamp).toISOString().split('T')[0]
      if (!dailyStats.has(day)) {
        dailyStats.set(day, { scores: [], count: 0 })
      }
      const stats = dailyStats.get(day)!
      stats.scores.push(task.finalScore)
      stats.count++
    })

    return Array.from(dailyStats.entries()).map(([day, stats]) => ({
      date: day,
      averageScore: stats.scores.reduce((sum, score) => sum + score, 0) / stats.count,
      taskCount: stats.count,
      scores: stats.scores
    }))
  }

  /**
   * Generate analytics report
   */
  export function generateReport(): string {
    const analytics = getAnalytics()
    const trends = getQualityTrends(7)
    
    const report = [
      "=".repeat(60),
      "ORCHESTRATOR QUALITY ANALYTICS REPORT",
      "=".repeat(60),
      "",
      "📊 OVERALL STATISTICS",
      `Tasks Completed: ${analytics.tasksCompleted}`,
      `Average Quality Score: ${analytics.averageQualityScore}⭐`,
      `Average Iterations: ${analytics.averageIterations}`,
      "",
      "🎯 QUALITY DISTRIBUTION",
      `5 Stars (90%+): ${analytics.qualityDistribution.fiveStars} tasks`,
      `4 Stars (80-89%): ${analytics.qualityDistribution.fourStars} tasks`,
      `3 Stars (70-79%): ${analytics.qualityDistribution.threeStars} tasks`,
      `2 Stars (60-69%): ${analytics.qualityDistribution.twoStars} tasks`,
      `1 Star (<60%): ${analytics.qualityDistribution.oneStar} tasks`,
      "",
      "📈 QUALITY TRENDS (Last 20 Tasks)",
      analytics.improvementTrends.map((score, i) => 
        `Task ${i + 1}: ${score}⭐`
      ).join(" | "),
      ""
    ]

    if (analytics.commonIssues.length > 0) {
      report.push("⚠️  COMMON ISSUES")
      analytics.commonIssues.slice(0, 5).forEach((issue, i) => {
        report.push(`${i + 1}. ${issue}`)
      })
      report.push("")
    }

    if (trends.length > 0) {
      report.push("📅 WEEKLY TRENDS")
      trends.forEach(trend => {
        report.push(`${trend.date}: ${trend.averageScore.toFixed(2)}⭐ (${trend.taskCount} tasks)`)
      })
      report.push("")
    }

    report.push("=".repeat(60))
    
    return report.join("\n")
  }

  /**
   * Clear analytics data (for testing or reset)
   */
  export function clearAnalytics(): void {
    const analytics = state()
    analytics.taskHistory = []
    analytics.sessionMetrics = {
      totalTasks: 0,
      successfulTasks: 0,
      failedTasks: 0,
      averageIterations: 0,
      averageQualityScore: 0,
      averageTimeSpent: 0,
      qualityDistribution: {
        fiveStars: 0,
        fourStars: 0,
        threeStars: 0,
        twoStars: 0,
        oneStar: 0
      },
      commonIssues: []
    }
    
    log.info("Analytics data cleared")
  }
}