import { z } from "zod"
import { Identifier } from "../id/id"

export namespace OrchestratorTypes {
  /**
   * Basic task definition
   */
  export const Task = z.object({
    id: z.string(),
    description: z.string(),
    status: z.enum(["pending", "running", "completed", "failed"]),
    sessionID: Identifier.schema("session").optional(),
    created: z.number(),
    started: z.number().optional(),
    completed: z.number().optional(),
    error: z.string().optional()
  })
  export type Task = z.infer<typeof Task>

  /**
   * Quality issue definition
   */
  export const QualityIssue = z.object({
    category: z.enum(["codeQuality", "architecture", "testing", "bestPractices", "maintainability"]),
    severity: z.enum(["low", "medium", "high", "critical"]),
    description: z.string(),
    file: z.string().optional(),
    line: z.number().optional(),
    recommendation: z.string().optional()
  })
  export type QualityIssue = z.infer<typeof QualityIssue>

  /**
   * Quality rating with 5-star system
   */
  export const QualityRating = z.object({
    overallScore: z.number().min(0).max(5), // 0-5 stars
    percentage: z.number().min(0).max(100), // 0-100%
    criteria: z.object({
      codeQuality: z.number().min(0).max(1), // Each criterion worth 1 star
      architecture: z.number().min(0).max(1),
      testing: z.number().min(0).max(1),
      bestPractices: z.number().min(0).max(1),
      maintainability: z.number().min(0).max(1)
    }),
    issues: z.array(QualityIssue),
    recommendations: z.array(z.string()),
    passesGate: z.boolean(), // true if >= 4.5 stars / 90%
    reviewNotes: z.string().optional()
  })
  export type QualityRating = z.infer<typeof QualityRating>

  /**
   * Agent execution result
   */
  export const AgentResult = z.object({
    agent: z.string(),
    phase: z.string(),
    sessionID: z.string(),
    success: z.boolean(),
    output: z.string(),
    executionTime: z.number(),
    error: z.string().optional(),
    metadata: z.record(z.any()).optional()
  })
  export type AgentResult = z.infer<typeof AgentResult>

  /**
   * Pipeline context passed between agents
   */
  export const PipelineContext = z.object({
    originalTask: z.string(),
    iteration: z.number(),
    results: z.array(AgentResult),
    previousRating: QualityRating.optional(),
    modifiedFiles: z.array(z.string()).optional(),
    testResults: z.string().optional()
  })
  export type PipelineContext = z.infer<typeof PipelineContext>

  /**
   * Multi-agent execution result
   */
  export const MultiAgentResult = z.object({
    success: z.boolean(),
    iterations: z.number(),
    qualityProgression: z.array(QualityRating),
    finalScore: z.number(),
    timeSpent: z.number(),
    phases: z.object({
      analysis: z.array(AgentResult),
      planning: z.array(AgentResult),
      implementation: z.array(AgentResult),
      testing: z.array(AgentResult),
      review: z.array(AgentResult)
    }),
    failedAt: z.string().optional(),
    context: PipelineContext
  })
  export type MultiAgentResult = z.infer<typeof MultiAgentResult>

  /**
   * Orchestrator configuration
   */
  export const Config = z.object({
    enabled: z.boolean().default(false),
    defaultProvider: z.string().default("anthropic"),
    defaultModel: z.string().default("claude-3-sonnet-20240229"),
    taskTimeout: z.number().default(300000), // 5 minutes
    maxRetries: z.number().default(3),
    maxIterations: z.number().default(3), // Max quality improvement iterations
    qualityThreshold: z.number().default(4.5), // Minimum stars to pass gate
    logLevel: z.enum(["debug", "info", "warn", "error"]).default("info")
  })
  export type Config = z.infer<typeof Config>

  /**
   * Orchestrator status
   */
  export const Status = z.object({
    initialized: z.boolean(),
    eventListeners: z.array(z.string()),
    activeTasks: z.number().default(0),
    completedTasks: z.number().default(0),
    failedTasks: z.number().default(0),
    averageQualityScore: z.number().default(0),
    averageIterations: z.number().default(0),
    timestamp: z.string()
  })
  export type Status = z.infer<typeof Status>

  /**
   * Quality analytics for tracking performance
   */
  export const QualityAnalytics = z.object({
    tasksCompleted: z.number(),
    averageIterations: z.number(),
    averageQualityScore: z.number(),
    qualityDistribution: z.object({
      fiveStars: z.number(), // 90%+
      fourStars: z.number(),  // 80-89%
      threeStars: z.number(), // 70-79%
      twoStars: z.number(),   // 60-69%
      oneStar: z.number()     // <60%
    }),
    commonIssues: z.array(z.string()),
    improvementTrends: z.array(z.number())
  })
  export type QualityAnalytics = z.infer<typeof QualityAnalytics>

  /**
   * Multi-agent pipeline progress events
   */
  export const PipelinePhase = z.enum(["analysis", "planning", "implementation", "testing", "review"])
  export type PipelinePhase = z.infer<typeof PipelinePhase>

  export const PipelineProgressEvent = z.object({
    taskId: z.string(),
    iteration: z.number(),
    phase: PipelinePhase,
    agentName: z.string(),
    status: z.enum(["started", "completed", "failed"]),
    qualityScore: z.number().optional(),
    message: z.string().optional(),
    timestamp: z.string()
  })
  export type PipelineProgressEvent = z.infer<typeof PipelineProgressEvent>

  export const PipelineCompletedEvent = z.object({
    taskId: z.string(),
    success: z.boolean(),
    iterations: z.number(),
    finalQualityScore: z.number().optional(),
    timeSpent: z.number(),
    error: z.string().optional(),
    timestamp: z.string()
  })
  export type PipelineCompletedEvent = z.infer<typeof PipelineCompletedEvent>
}