import { Bus } from "../bus"
import { Session } from "../session"
import { Log } from "../util/log"
import { OrchestratorTypes } from "./types"
import { Config } from "../config/config"

export namespace Orchestrator {
  const log = Log.create({ service: "orchestrator" })

  /**
   * Events published by the orchestrator
   */
  export const Event = {
    PipelineProgress: Bus.event("orchestrator.pipeline.progress", OrchestratorTypes.PipelineProgressEvent),
    PipelineCompleted: Bus.event("orchestrator.pipeline.completed", OrchestratorTypes.PipelineCompletedEvent)
  }

  /**
   * Initialize the orchestrator service
   * Sets up event listeners and basic infrastructure
   */
  export function init() {
    log.info("Initializing autonomous orchestrator")

    // Subscribe to session completion events
    Bus.subscribe(Session.Event.Idle, async (event) => {
      const sessionID = event.properties.sessionID
      log.info("Session completed autonomously", { 
        sessionID,
        timestamp: new Date().toISOString()
      })
      
      // TODO: In future steps, this is where we'll handle:
      // - Checking if this was an autonomous session
      // - Queuing next tasks
      // - Updating task status
    })

    // Subscribe to session error events for monitoring
    Bus.subscribe(Session.Event.Error, async (event) => {
      const sessionID = event.properties.sessionID
      const error = event.properties.error
      log.error("Session error detected", { 
        sessionID,
        error,
        timestamp: new Date().toISOString()
      })
      
      // TODO: In future steps, this is where we'll handle:
      // - Error recovery logic
      // - Retry mechanisms
      // - Autonomous error handling
    })

    log.info("Orchestrator event listeners initialized")
  }

  /**
   * Check if orchestrator is ready
   * Useful for testing and verification
   */
  export function isReady(): boolean {
    return true // For now, always ready since we only have event listeners
  }

  /**
   * Get orchestrator status
   * Returns current state information including quality analytics
   */
  export async function getStatus(): Promise<OrchestratorTypes.Status> {
    let analytics: OrchestratorTypes.QualityAnalytics | null = null
    
    try {
      const { QualityAnalytics } = await import("./analytics")
      analytics = QualityAnalytics.getAnalytics()
    } catch (error) {
      log.warn("Failed to load analytics", { error })
    }

    return {
      initialized: true,
      eventListeners: [
        "Session.Event.Idle",
        "Session.Event.Error"
      ],
      activeTasks: 0, // TODO: Track active pipeline executions
      completedTasks: analytics?.tasksCompleted || 0,
      failedTasks: analytics?.tasksCompleted 
        ? (analytics.tasksCompleted - (analytics.qualityDistribution.fiveStars + analytics.qualityDistribution.fourStars))
        : 0,
      averageQualityScore: analytics?.averageQualityScore || 0,
      averageIterations: analytics?.averageIterations || 0,
      timestamp: new Date().toISOString()
    }
  }

  // ===== SESSION MANAGEMENT =====

  /**
   * Create a new autonomous session
   * This is the foundation for all autonomous operations
   */
  export async function createAutonomousSession(title?: string): Promise<Session.Info> {
    const sessionTitle = title || `Autonomous Session - ${new Date().toISOString()}`
    log.info("Creating autonomous session", { title: sessionTitle })
    
    try {
      const session = await Session.create(undefined, sessionTitle)
      log.info("Autonomous session created successfully", { 
        sessionID: session.id,
        title: session.title
      })
      return session
    } catch (error) {
      log.error("Failed to create autonomous session", { error, title: sessionTitle })
      throw error
    }
  }

  /**
   * Clean up an autonomous session
   * Properly removes session and all associated data
   */
  export async function cleanupSession(sessionID: string): Promise<void> {
    log.info("Cleaning up autonomous session", { sessionID })
    
    try {
      await Session.remove(sessionID)
      log.info("Autonomous session cleaned up successfully", { sessionID })
    } catch (error) {
      log.error("Failed to cleanup autonomous session", { error, sessionID })
      throw error
    }
  }

  /**
   * Get session information
   * Wrapper around Session.get with additional logging
   */
  export async function getSession(sessionID: string): Promise<Session.Info> {
    log.debug("Retrieving session info", { sessionID })
    
    try {
      const session = await Session.get(sessionID)
      return session
    } catch (error) {
      log.error("Failed to retrieve session info", { error, sessionID })
      throw error
    }
  }

  // ===== MESSAGE MANAGEMENT =====

  /**
   * Send a message to an autonomous session
   * This is the core functionality for autonomous interaction
   */
  export async function sendMessage(
    sessionID: string, 
    message: string,
    options?: {
      providerID?: string
      modelID?: string
      agent?: string
    }
  ): Promise<{ info: any; parts: any[] }> {
    const providerID = options?.providerID || "anthropic"
    const modelID = options?.modelID || "claude-3-sonnet-20240229"
    const agent = options?.agent || "build"
    
    log.info("Sending message to autonomous session", { 
      sessionID, 
      messageLength: message.length,
      providerID,
      modelID,
      agent
    })
    
    try {
      const result = await Session.chat({
        sessionID,
        providerID,
        modelID,
        agent,
        parts: [{
          type: "text",
          text: message
        }]
      })
      
      log.info("Message sent successfully", { 
        sessionID,
        messageID: result.info.id,
        responseLength: result.parts.length
      })
      
      return result
    } catch (error) {
      log.error("Failed to send message to autonomous session", { 
        error, 
        sessionID, 
        messageLength: message.length 
      })
      throw error
    }
  }

  /**
   * Wait for session to complete
   * Returns a promise that resolves when the session becomes idle
   */
  export async function waitForSessionCompletion(
    sessionID: string,
    timeoutMs: number = 300000 // 5 minutes default
  ): Promise<void> {
    log.info("Waiting for session completion", { sessionID, timeoutMs })
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        unsubscribe()
        reject(new Error(`Session completion timeout after ${timeoutMs}ms`))
      }, timeoutMs)

      const unsubscribe = Bus.subscribe(Session.Event.Idle, (event) => {
        if (event.properties.sessionID === sessionID) {
          clearTimeout(timeout)
          unsubscribe()
          log.info("Session completion detected", { sessionID })
          resolve()
        }
      })

      // Also listen for errors
      const errorUnsubscribe = Bus.subscribe(Session.Event.Error, (event) => {
        if (event.properties.sessionID === sessionID) {
          clearTimeout(timeout)
          unsubscribe()
          errorUnsubscribe()
          log.error("Session error detected while waiting", { 
            sessionID, 
            error: event.properties.error 
          })
          reject(new Error(`Session failed: ${JSON.stringify(event.properties.error)}`))
        }
      })
    })
  }

  /**
   * Send message and wait for completion
   * Combines message sending with completion waiting for convenience
   */
  export async function sendMessageAndWait(
    sessionID: string,
    message: string,
    options?: {
      providerID?: string
      modelID?: string
      agent?: string
      timeoutMs?: number
    }
  ): Promise<{ info: any; parts: any[] }> {
    log.info("Sending message and waiting for completion", { sessionID, messageLength: message.length })
    
    // Send message
    const result = await sendMessage(sessionID, message, options)
    
    // Wait for completion
    await waitForSessionCompletion(sessionID, options?.timeoutMs)
    
    return result
  }

  // ===== TASK EXECUTION =====

  /**
   * Execute a single task autonomously using multi-agent pipeline
   * Analyzer → Planner → Builder → Tester → Reviewer → (iterate until quality gate passes)
   */
  export async function executeTask(
    task: string,
    options?: {
      providerID?: string
      modelID?: string
      agent?: string // Ignored - multi-agent pipeline uses specialized agents
      timeoutMs?: number
      sessionTitle?: string
      maxIterations?: number
      qualityThreshold?: number
      useMultiAgent?: boolean // Default true, set false for legacy single-agent mode
    }
  ): Promise<{
    sessionID: string
    result: { info: any; parts: any[] }
    success: boolean
    error?: string
    // Additional multi-agent fields
    iterations?: number
    qualityScore?: number
    qualityProgression?: OrchestratorTypes.QualityRating[]
  }> {
    // Check if orchestrator mode is enabled in config
    const config = await Config.get()
    const orchestratorModeEnabled = config.mode?.['orchestrator'] && !config.mode['orchestrator'].disable
    
    // Use multi-agent pipeline if orchestrator mode is enabled OR explicitly requested
    const shouldUseMultiAgent = orchestratorModeEnabled || (options?.useMultiAgent === true)
    
    if (shouldUseMultiAgent && options?.useMultiAgent !== false) {
      log.info("Executing task with multi-agent pipeline", {
        task: task.substring(0, 100)
      })
      
      try {
        const multiAgentResult = await executeMultiAgentTask(task, {
          providerID: options?.providerID,
          modelID: options?.modelID,
          timeoutMs: options?.timeoutMs,
          maxIterations: options?.maxIterations,
          qualityThreshold: options?.qualityThreshold
        })
        
        // Record analytics for completed task
        try {
          const { QualityAnalytics } = await import("./analytics")
          QualityAnalytics.recordTask(task, multiAgentResult)
        } catch (error) {
          log.warn("Failed to record analytics", { error })
        }
        
        // Convert multi-agent result to single-task result format for backwards compatibility
        const lastImplementationResult = multiAgentResult.phases.implementation[
          multiAgentResult.phases.implementation.length - 1
        ]
        
        return {
          sessionID: lastImplementationResult?.sessionID || "multi-agent-pipeline",
          result: {
            info: { 
              id: "multi-agent-result",
              quality: multiAgentResult.finalScore,
              iterations: multiAgentResult.iterations
            },
            parts: [{ 
              type: "text", 
              text: `Multi-agent task completed.\n\nFinal Quality Score: ${multiAgentResult.finalScore}⭐\nIterations: ${multiAgentResult.iterations}\nTime: ${multiAgentResult.timeSpent}ms`
            }]
          },
          success: multiAgentResult.success,
          error: multiAgentResult.failedAt ? `Failed at ${multiAgentResult.failedAt}` : undefined,
          iterations: multiAgentResult.iterations,
          qualityScore: multiAgentResult.finalScore,
          qualityProgression: multiAgentResult.qualityProgression
        }
        
      } catch (error) {
        log.error("Multi-agent pipeline failed", { error })
        
        return {
          sessionID: "pipeline-failed",
          result: { info: {}, parts: [] },
          success: false,
          error: error instanceof Error ? error.message : String(error)
        }
      }
    }
    
    // Legacy single-agent mode (fallback)
    log.info("Using legacy single-agent execution", {
      task: task.substring(0, 100)
    })
    
    return await executeLegacySingleAgentTask(task, options)
  }

  /**
   * Legacy single-agent task execution (original implementation)
   * Kept for backwards compatibility and fallback scenarios
   */
  export async function executeLegacySingleAgentTask(
    task: string,
    options?: {
      providerID?: string
      modelID?: string
      agent?: string
      timeoutMs?: number
      sessionTitle?: string
    }
  ): Promise<{
    sessionID: string
    result: { info: any; parts: any[] }
    success: boolean
    error?: string
  }> {
    const sessionTitle = options?.sessionTitle || `Legacy Task: ${task.substring(0, 50)}${task.length > 50 ? '...' : ''}`
    
    log.info("Starting legacy single-agent task execution", { 
      task: task.substring(0, 100),
      taskLength: task.length,
      sessionTitle
    })
    
    let sessionID: string | undefined
    
    try {
      // Step 1: Create autonomous session
      log.info("Step 1: Creating autonomous session...")
      const session = await createAutonomousSession(sessionTitle)
      sessionID = session.id
      
      log.info("✓ Session created", { sessionID })
      
      // Step 2: Send task message and wait for completion
      log.info("Step 2: Sending task message...")
      const result = await sendMessageAndWait(sessionID, task, {
        providerID: options?.providerID,
        modelID: options?.modelID,
        agent: options?.agent,
        timeoutMs: options?.timeoutMs
      })
      
      log.info("✓ Task completed successfully", { 
        sessionID,
        messageID: result.info.id,
        responsePartsCount: result.parts.length
      })
      
      return {
        sessionID,
        result,
        success: true
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      log.error("Legacy task execution failed", { 
        sessionID,
        task: task.substring(0, 100),
        error: errorMessage
      })
      
      return {
        sessionID: sessionID || "unknown",
        result: { info: {}, parts: [] },
        success: false,
        error: errorMessage
      }
    }
  }

  /**
   * Execute a task and automatically cleanup sessions
   * Handles cleanup for both single-agent and multi-agent pipelines
   */
  export async function executeTaskAndCleanup(
    task: string,
    options?: {
      providerID?: string
      modelID?: string
      agent?: string
      timeoutMs?: number
      sessionTitle?: string
      maxIterations?: number
      qualityThreshold?: number
      useMultiAgent?: boolean
    }
  ): Promise<{
    result: { info: any; parts: any[] }
    success: boolean
    error?: string
    iterations?: number
    qualityScore?: number
    qualityProgression?: OrchestratorTypes.QualityRating[]
  }> {
    log.info("Executing task with automatic cleanup", { 
      task: task.substring(0, 100),
      useMultiAgent: options?.useMultiAgent !== false
    })
    
    const execution = await executeTask(task, options)
    
    // Multi-agent pipeline creates multiple sessions - no specific cleanup needed
    // as each agent step handles its own session cleanup
    if (options?.useMultiAgent !== false) {
      log.info("Multi-agent pipeline completed, sessions auto-cleaned", {
        iterations: execution.iterations,
        qualityScore: execution.qualityScore
      })
    } else {
      // Legacy single-agent cleanup
      if (execution.sessionID && execution.sessionID !== "unknown") {
        try {
          await cleanupSession(execution.sessionID)
          log.info("✓ Legacy session cleanup completed", { sessionID: execution.sessionID })
        } catch (cleanupError) {
          log.warn("Legacy session cleanup failed (non-critical)", { 
            sessionID: execution.sessionID,
            cleanupError
          })
        }
      }
    }
    
    return {
      result: execution.result,
      success: execution.success,
      error: execution.error,
      iterations: execution.iterations,
      qualityScore: execution.qualityScore,
      qualityProgression: execution.qualityProgression
    }
  }

  /**
   * Test the autonomous loop with a simple task
   * Useful for verification and debugging
   */
  export async function testAutonomousLoop(): Promise<boolean> {
    log.info("Testing autonomous loop with simple task")
    
    try {
      const testTask = "List the files in the current directory"
      const result = await executeTaskAndCleanup(testTask, {
        timeoutMs: 30000, // 30 seconds for test
        sessionTitle: "Autonomous Loop Test"
      })
      
      if (result.success) {
        log.info("✅ Autonomous loop test PASSED", {
          responsePartsCount: result.result.parts.length
        })
        return true
      } else {
        log.error("❌ Autonomous loop test FAILED", {
          error: result.error
        })
        return false
      }
      
    } catch (error) {
      log.error("❌ Autonomous loop test FAILED with exception", { error })
      return false
    }
  }

  // ===== MULTI-AGENT PIPELINE =====

  /**
   * Execute task using multi-agent pipeline with quality gates
   * Analyzer → Planner → Builder → Tester → Reviewer → (iterate if needed)
   */
  export async function executeMultiAgentTask(
    task: string,
    options?: {
      providerID?: string
      modelID?: string
      timeoutMs?: number
      maxIterations?: number
      qualityThreshold?: number
    }
  ): Promise<OrchestratorTypes.MultiAgentResult> {
    const startTime = Date.now()
    const maxIterations = options?.maxIterations || 3
    const qualityThreshold = options?.qualityThreshold || 4.5
    
    log.info("Starting multi-agent task execution", {
      task: task.substring(0, 100),
      maxIterations,
      qualityThreshold
    })

    let iteration = 1
    const qualityProgression: OrchestratorTypes.QualityRating[] = []
    const allPhases = {
      analysis: [] as OrchestratorTypes.AgentResult[],
      planning: [] as OrchestratorTypes.AgentResult[],
      implementation: [] as OrchestratorTypes.AgentResult[],
      testing: [] as OrchestratorTypes.AgentResult[],
      review: [] as OrchestratorTypes.AgentResult[]
    }

    while (iteration <= maxIterations) {
      log.info(`🔄 Pipeline Iteration ${iteration}/${maxIterations}`)
      
      try {
        const iterationResult = await executePipelineIteration(task, iteration, qualityProgression, options)
        
        // Add results to phase collections
        iterationResult.phases.analysis.forEach(r => allPhases.analysis.push(r))
        iterationResult.phases.planning.forEach(r => allPhases.planning.push(r))
        iterationResult.phases.implementation.forEach(r => allPhases.implementation.push(r))
        iterationResult.phases.testing.forEach(r => allPhases.testing.push(r))
        iterationResult.phases.review.forEach(r => allPhases.review.push(r))

        if (!iterationResult.success) {
          log.error(`Pipeline iteration ${iteration} failed`, {
            failedAt: iterationResult.failedAt
          })
          
          return {
            success: false,
            iterations: iteration,
            qualityProgression,
            finalScore: 0,
            timeSpent: Date.now() - startTime,
            phases: allPhases,
            failedAt: iterationResult.failedAt,
            context: iterationResult.context
          }
        }

        // Check quality gate
        if (iterationResult.qualityRating && iterationResult.qualityRating.passesGate) {
          log.info(`✅ Quality gate passed! Score: ${iterationResult.qualityRating.overallScore}⭐`, {
            iteration,
            percentage: iterationResult.qualityRating.percentage
          })
          
          qualityProgression.push(iterationResult.qualityRating)
          
          return {
            success: true,
            iterations: iteration,
            qualityProgression,
            finalScore: iterationResult.qualityRating.overallScore,
            timeSpent: Date.now() - startTime,
            phases: allPhases,
            context: iterationResult.context
          }
        }

        // Quality gate failed
        log.warn(`❌ Quality gate failed - Score: ${iterationResult.qualityRating?.overallScore}⭐`, {
          iteration,
          percentage: iterationResult.qualityRating?.percentage,
          issues: iterationResult.qualityRating?.issues.length
        })

        if (iterationResult.qualityRating) {
          qualityProgression.push(iterationResult.qualityRating)
        }

        iteration++

      } catch (error) {
        log.error(`Pipeline iteration ${iteration} failed with exception`, { error })
        
        return {
          success: false,
          iterations: iteration,
          qualityProgression,
          finalScore: 0,
          timeSpent: Date.now() - startTime,
          phases: allPhases,
          failedAt: "exception",
          context: {
            originalTask: task,
            iteration,
            results: [],
            previousRating: qualityProgression[qualityProgression.length - 1]
          }
        }
      }
    }

    // Max iterations reached
    const finalRating = qualityProgression[qualityProgression.length - 1]
    log.warn(`⚠️ Max iterations (${maxIterations}) reached`, {
      finalScore: finalRating?.overallScore || 0
    })

    return {
      success: false,
      iterations: maxIterations,
      qualityProgression,
      finalScore: finalRating?.overallScore || 0,
      timeSpent: Date.now() - startTime,
      phases: allPhases,
      failedAt: "max_iterations",
      context: {
        originalTask: task,
        iteration: maxIterations,
        results: [],
        previousRating: finalRating
      }
    }
  }

  /**
   * Execute a single iteration of the 5-agent pipeline
   */
  async function executePipelineIteration(
    task: string,
    iteration: number,
    previousRatings: OrchestratorTypes.QualityRating[],
    options?: {
      providerID?: string
      modelID?: string  
      timeoutMs?: number
    }
  ): Promise<{
    success: boolean
    qualityRating?: OrchestratorTypes.QualityRating
    failedAt?: string
    context: OrchestratorTypes.PipelineContext
    phases: {
      analysis: OrchestratorTypes.AgentResult[]
      planning: OrchestratorTypes.AgentResult[]
      implementation: OrchestratorTypes.AgentResult[]
      testing: OrchestratorTypes.AgentResult[]
      review: OrchestratorTypes.AgentResult[]
    }
  }> {

    const pipeline = [
      { agent: "analyzer", phase: "analysis" },
      { agent: "planner", phase: "planning" },
      { agent: "builder", phase: "implementation" },
      { agent: "tester", phase: "testing" },
      { agent: "reviewer", phase: "review" }
    ]

    const context: OrchestratorTypes.PipelineContext = {
      originalTask: task,
      iteration,
      results: [],
      previousRating: previousRatings[previousRatings.length - 1]
    }

    const phases = {
      analysis: [] as OrchestratorTypes.AgentResult[],
      planning: [] as OrchestratorTypes.AgentResult[],
      implementation: [] as OrchestratorTypes.AgentResult[],
      testing: [] as OrchestratorTypes.AgentResult[],
      review: [] as OrchestratorTypes.AgentResult[]
    }

    for (const step of pipeline) {
      log.info(`⚙️ Executing ${step.phase} phase (${step.agent})...`)
      
      try {
        const result = await executeAgentStep(step.agent, context, options)
        context.results.push(result)
        
        // Add to appropriate phase collection
        phases[step.phase as keyof typeof phases].push(result)
        
        if (!result.success) {
          log.error(`${step.phase} phase failed`, {
            agent: step.agent,
            error: result.error
          })
          
          return {
            success: false,
            failedAt: step.phase,
            context,
            phases
          }
        }

        log.info(`✅ ${step.phase} phase completed`, {
          agent: step.agent,
          executionTime: result.executionTime
        })

        // Parse quality rating from reviewer
        if (step.agent === "reviewer") {
          const { QualitySystem } = await import("./quality")
          const qualityRating = QualitySystem.parseQualityRating(result.output)
          
          return {
            success: true,
            qualityRating,
            context,
            phases
          }
        }

      } catch (error) {
        log.error(`${step.phase} phase failed with exception`, {
          agent: step.agent,
          error
        })
        
        return {
          success: false,
          failedAt: step.phase,
          context,
          phases
        }
      }
    }

    // Should not reach here
    return {
      success: false,
      failedAt: "unknown",
      context,
      phases
    }
  }

  /**
   * Execute a single agent step with proper context and prompt generation
   */
  async function executeAgentStep(
    agentName: string,
    context: OrchestratorTypes.PipelineContext,
    options?: {
      providerID?: string
      modelID?: string
      timeoutMs?: number
    }
  ): Promise<OrchestratorTypes.AgentResult> {
    const startTime = Date.now()
    const sessionTitle = `${agentName.toUpperCase()}: ${context.originalTask.substring(0, 50)}`
    
    log.debug(`Creating session for ${agentName}`, { sessionTitle })
    
    try {
      // Create session for this agent
      const session = await createAutonomousSession(sessionTitle)
      
      // Generate agent-specific prompt
      const prompt = await generateAgentPrompt(agentName, context)
      
      log.debug(`Generated prompt for ${agentName}`, {
        promptLength: prompt.length,
        iteration: context.iteration
      })
      
      // Execute with the specific agent
      const result = await sendMessageAndWait(session.id, prompt, {
        agent: agentName,
        providerID: options?.providerID,
        modelID: options?.modelID,
        timeoutMs: options?.timeoutMs
      })
      
      // Extract output from result parts
      const output = result.parts
        .filter(part => part.type === "text")
        .map(part => part.text)
        .join("\n\n")
      
      // Clean up session
      await cleanupSession(session.id)
      
      const executionTime = Date.now() - startTime
      
      return {
        agent: agentName,
        phase: agentName, // Will be mapped to proper phase name by caller
        sessionID: session.id,
        success: true,
        output,
        executionTime,
        metadata: {
          iteration: context.iteration,
          resultParts: result.parts.length
        }
      }
      
    } catch (error) {
      const executionTime = Date.now() - startTime
      const errorMessage = error instanceof Error ? error.message : String(error)
      
      return {
        agent: agentName,
        phase: agentName,
        sessionID: "failed",
        success: false,
        output: "",
        executionTime,
        error: errorMessage
      }
    }
  }

  /**
   * Generate agent-specific prompts with context and feedback
   */
  async function generateAgentPrompt(
    agentName: string,
    context: OrchestratorTypes.PipelineContext
  ): Promise<string> {
    const baseTask = context.originalTask
    const previousResults = context.results
    const previousRating = context.previousRating

    let prompt = ""

    switch (agentName) {
      case "analyzer":
        prompt = `ANALYSIS PHASE - Understand and research the task

TASK: ${baseTask}

YOUR RESPONSIBILITIES:
1. Break down the task into clear, specific requirements
2. Research existing code/files that are relevant  
3. Identify dependencies, constraints, and considerations
4. Analyze what needs to be done (but don't implement anything)
5. Provide comprehensive context for planning

Please provide a thorough analysis including:
- Detailed requirements breakdown
- Relevant existing code analysis
- Dependencies and constraints
- Key technical considerations
- Recommendations for implementation approach`
        break

      case "planner":
        const analysisResult = previousResults.find(r => r.agent === "analyzer")
        prompt = `PLANNING PHASE - Create detailed implementation plan

ORIGINAL TASK: ${baseTask}

ANALYSIS RESULTS:
${analysisResult?.output || "No analysis available"}

YOUR RESPONSIBILITIES:
1. Create a detailed, step-by-step implementation plan
2. Specify exactly which files need to be created/modified
3. Define the testing strategy and validation approach  
4. Set clear success criteria and acceptance criteria
5. Identify potential risks and mitigation strategies

Please provide:
- Detailed implementation plan with specific steps
- List of files to create/modify with rationale
- Testing strategy and validation approach
- Success criteria and acceptance criteria
- Risk assessment and mitigation strategies`
        break

      case "builder":
        const analysisForBuilder = previousResults.find(r => r.agent === "analyzer")
        const planResult = previousResults.find(r => r.agent === "planner")
        
        prompt = `IMPLEMENTATION PHASE - Execute the plan and build the solution

ORIGINAL TASK: ${baseTask}

ANALYSIS:
${analysisForBuilder?.output || "No analysis available"}

IMPLEMENTATION PLAN:
${planResult?.output || "No plan available"}

YOUR RESPONSIBILITIES:
1. Follow the implementation plan precisely
2. Write/modify code as specified in the plan
3. Ensure code follows clean coding principles
4. Implement comprehensive solutions, not minimal examples
5. Add appropriate error handling and validation

GUIDELINES:
- Follow existing code style and conventions
- Write clean, readable code with appropriate comments
- Implement all planned functionality completely
- Use proper error handling and validation
- Follow the plan exactly unless you find critical issues

Execute the implementation plan now.`
        break

      case "tester":
        const implementationResult = previousResults.find(r => r.agent === "builder")
        
        prompt = `TESTING PHASE - Validate the implementation works correctly

ORIGINAL TASK: ${baseTask}

IMPLEMENTATION RESULTS:
${implementationResult?.output || "No implementation available"}

YOUR RESPONSIBILITIES:
1. Test the implementation thoroughly
2. Verify all original requirements are met
3. Run unit tests, integration tests, and manual validation
4. Check for edge cases and error conditions
5. Validate functionality against success criteria

TESTING APPROACH:
1. Run existing tests to ensure no regressions
2. Test the new functionality manually if needed
3. Verify implementation meets all specified requirements
4. Test error handling and edge cases
5. Validate against the original task requirements

Please provide:
- Comprehensive test execution results
- Functionality validation status  
- Requirements verification
- Any issues found
- Overall assessment: PASS/FAIL with detailed reasoning`
        break

      case "reviewer":
        const allPreviousContext = previousResults.map(r => 
          `${r.agent.toUpperCase()} PHASE OUTPUT:\n${r.output}`
        ).join("\n\n" + "=".repeat(50) + "\n\n")
        
        prompt = `CODE QUALITY REVIEW PHASE - Analyze implementation quality

ORIGINAL TASK: ${baseTask}

COMPLETE PIPELINE CONTEXT:
${allPreviousContext}

Analyze the implementation against these criteria (rate each 0.0-1.0):

1. **Code Quality (1.0 points)**: Clean, readable code with proper naming, comments, no code smells
2. **Architecture & Design (1.0 points)**: SOLID principles, separation of concerns, DRY, proper patterns  
3. **Testing & TDD (1.0 points)**: Test coverage, TDD evidence, edge cases, proper structure
4. **Best Practices (1.0 points)**: Error handling, security, performance, standards compliance
5. **Maintainability (1.0 points)**: Organization, extensibility, documentation, future-proofing

PROVIDE EXACT JSON FORMAT:
{
  "overallScore": 4.2,
  "percentage": 84,
  "criteria": {
    "codeQuality": 0.9,
    "architecture": 0.8,
    "testing": 0.7,
    "bestPractices": 0.9,
    "maintainability": 0.8
  },
  "issues": [
    {
      "category": "testing",
      "severity": "medium",
      "description": "Missing edge case tests for invalid input",
      "file": "example.js",
      "line": null,
      "recommendation": "Add tests for null, undefined, and malformed input"
    }
  ],
  "recommendations": [
    "Add unit tests for error conditions",
    "Extract validation logic into separate function"
  ],
  "passesGate": false,
  "reviewNotes": "Implementation is functional but needs better test coverage."
}`
        break

      default:
        throw new Error(`Unknown agent: ${agentName}`)
    }

    // Add feedback from previous iteration if this is not the first iteration
    if (context.iteration > 1 && previousRating) {
      const { QualitySystem } = await import("./quality")
      const feedback = QualitySystem.generateImprovementFeedback(previousRating)
      
      prompt += `\n\n${"=".repeat(60)}
PREVIOUS ITERATION FEEDBACK (Iteration ${context.iteration - 1}):

${feedback}

FOCUS AREAS FOR THIS ITERATION:
Please specifically address the issues and recommendations above in your ${agentName} work.
${"=".repeat(60)}`
    }

    return prompt
  }

  // ===== ANALYTICS AND REPORTING =====

  /**
   * Get quality analytics
   */
  export async function getQualityAnalytics(): Promise<OrchestratorTypes.QualityAnalytics> {
    const { QualityAnalytics } = await import("./analytics")
    return QualityAnalytics.getAnalytics()
  }

  /**
   * Generate analytics report
   */
  export async function generateAnalyticsReport(): Promise<string> {
    const { QualityAnalytics } = await import("./analytics")
    return QualityAnalytics.generateReport()
  }

  /**
   * Get recent task history
   */
  export async function getTaskHistory(limit: number = 50) {
    const { QualityAnalytics } = await import("./analytics")
    return QualityAnalytics.getTaskHistory(limit)
  }

  /**
   * Clear analytics data
   */
  export async function clearAnalytics(): Promise<void> {
    const { QualityAnalytics } = await import("./analytics")
    QualityAnalytics.clearAnalytics()
  }

  // ===== UTILITY METHODS =====

  /**
   * Format quality rating for display
   */
  export async function formatQualityRating(rating: OrchestratorTypes.QualityRating): Promise<string> {
    const { QualitySystem } = await import("./quality")
    return QualitySystem.formatQualityRating(rating)
  }

  /**
   * Test multi-agent pipeline with simple task
   */
  export async function testMultiAgentPipeline(): Promise<boolean> {
    log.info("Testing multi-agent pipeline with simple task")
    
    try {
      const testTask = "Create a simple function that adds two numbers and returns the result"
      const result = await executeTaskAndCleanup(testTask, {
        timeoutMs: 60000, // 1 minute for test
        maxIterations: 2, // Limit iterations for test
        useMultiAgent: true
      })
      
      if (result.success && result.qualityScore && result.qualityScore >= 4.0) {
        log.info("✅ Multi-agent pipeline test PASSED", {
          qualityScore: result.qualityScore,
          iterations: result.iterations
        })
        return true
      } else {
        log.error("❌ Multi-agent pipeline test FAILED", {
          success: result.success,
          qualityScore: result.qualityScore,
          error: result.error
        })
        return false
      }
      
    } catch (error) {
      log.error("❌ Multi-agent pipeline test FAILED with exception", { error })
      return false
    }
  }
}