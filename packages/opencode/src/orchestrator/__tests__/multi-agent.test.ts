import { describe, it, expect, beforeAll, afterEach } from "bun:test"
import { Orchestrator } from "../index"
import { Bus } from "../../bus"
import { Session } from "../../session"
import { OrchestratorTypes } from "../types"

describe("Multi-Agent Orchestrator Pipeline", () => {
  let createdSessions: string[] = []

  beforeAll(async () => {
    // Initialize orchestrator
    Orchestrator.init()
  })

  afterEach(async () => {
    // Clean up any sessions created during tests
    for (const sessionID of createdSessions) {
      try {
        await Orchestrator.cleanupSession(sessionID)
      } catch (error) {
        console.warn(`Failed to cleanup test session ${sessionID}:`, error)
      }
    }
    createdSessions = []
  })

  describe("Multi-Agent Task Execution", () => {
    it("should execute task using multi-agent pipeline by default", async () => {
      // Mock all agent interactions
      const originalChat = (Session as any).chat
      const agentCalls: Array<{ agent: string, prompt: string }> = []
      
      ;(Session as any).chat = async (params: any) => {
        const agent = params.agent || "unknown"
        agentCalls.push({ agent, prompt: params.parts[0].text })
        
        // Simulate appropriate responses for each agent
        let response = ""
        switch (agent) {
          case "analyzer":
            response = "Analysis complete: Task requires creating a simple function."
            break
          case "planner":
            response = "Plan: 1. Create function file 2. Write function 3. Add tests"
            break
          case "builder":
            response = "Implementation complete: Created add function in math.js"
            break
          case "tester":
            response = "Testing complete: All tests pass, function works correctly"
            break
          case "reviewer":
            response = `{
              "overallScore": 4.6,
              "percentage": 92,
              "criteria": {
                "codeQuality": 0.9,
                "architecture": 0.9,
                "testing": 1.0,
                "bestPractices": 0.9,
                "maintainability": 0.9
              },
              "issues": [],
              "recommendations": ["Great implementation!"],
              "passesGate": true,
              "reviewNotes": "Excellent quality implementation"
            }`
            break
          default:
            response = "Task completed"
        }
        
        return {
          info: { id: `${agent}-message-id`, role: "assistant" },
          parts: [{ type: "text", text: response }]
        }
      }

      try {
        // Mock session completion events
        let sessionCount = 0
        const mockCompletion = async () => {
          setTimeout(async () => {
            sessionCount++
            await Bus.publish(Session.Event.Idle, { 
              sessionID: `mock-session-${sessionCount}` 
            })
          }, 100)
        }

        // Mock multiple completions for the pipeline
        for (let i = 0; i < 5; i++) {
          mockCompletion()
        }

        const result = await Orchestrator.executeTask("Create a function that adds two numbers", {
          timeoutMs: 2000,
          useMultiAgent: true
        })

        // Verify multi-agent execution
        expect(result.success).toBe(true)
        expect(result.iterations).toBeDefined()
        expect(result.qualityScore).toBeDefined()
        expect(result.qualityScore).toBeGreaterThanOrEqual(4.5)
        
        // Verify all agents were called
        expect(agentCalls).toHaveLength(5)
        expect(agentCalls.map(call => call.agent)).toEqual([
          "analyzer", "planner", "builder", "tester", "reviewer"
        ])

      } finally {
        ;(Session as any).chat = originalChat
      }
    })

    it("should iterate pipeline when quality gate fails", async () => {
      const originalChat = (Session as any).chat
      let iteration = 1
      const agentCalls: Array<{ iteration: number, agent: string }> = []
      
      ;(Session as any).chat = async (params: any) => {
        const agent = params.agent || "unknown"
        agentCalls.push({ iteration, agent })
        
        // Simulate responses
        if (agent === "reviewer") {
          // First iteration fails quality gate, second passes
          const passesGate = iteration >= 2
          const score = passesGate ? 4.7 : 3.2
          
          return {
            info: { id: `${agent}-${iteration}-id` },
            parts: [{
              type: "text",
              text: `{
                "overallScore": ${score},
                "percentage": ${Math.round(score * 20)},
                "criteria": {
                  "codeQuality": ${score / 5},
                  "architecture": ${score / 5},
                  "testing": ${score / 5},
                  "bestPractices": ${score / 5},
                  "maintainability": ${score / 5}
                },
                "issues": ${passesGate ? '[]' : '[{"category": "testing", "severity": "medium", "description": "Missing tests"}]'},
                "recommendations": ["Improve implementation"],
                "passesGate": ${passesGate},
                "reviewNotes": "Iteration ${iteration}"
              }`
            }]
          }
        }
        
        return {
          info: { id: `${agent}-${iteration}-id` },
          parts: [{ type: "text", text: `${agent} response iteration ${iteration}` }]
        }
      }

      try {
        // Mock session completions for multiple iterations
        let completionCount = 0
        const mockCompletions = setInterval(async () => {
          completionCount++
          if (completionCount === 5) {
            // End of first iteration
            iteration = 2
          }
          await Bus.publish(Session.Event.Idle, { 
            sessionID: `iter-session-${completionCount}` 
          })
          
          if (completionCount >= 10) {
            clearInterval(mockCompletions)
          }
        }, 100)

        const result = await Orchestrator.executeMultiAgentTask("Improve code quality", {
          timeoutMs: 3000,
          maxIterations: 2
        })

        clearInterval(mockCompletions)

        // Verify iterations occurred
        expect(result.success).toBe(true)
        expect(result.iterations).toBe(2)
        expect(result.qualityProgression).toHaveLength(2)
        expect(result.qualityProgression[0].passesGate).toBe(false)
        expect(result.qualityProgression[1].passesGate).toBe(true)

        // Verify agents were called in both iterations  
        const analyzerCalls = agentCalls.filter(call => call.agent === "analyzer")
        expect(analyzerCalls).toHaveLength(2)

      } finally {
        ;(Session as any).chat = originalChat
      }
    })
  })

  describe("Quality Rating System", () => {
    it("should parse quality ratings correctly", async () => {
      const { QualitySystem } = await import("../quality")
      
      const validRating = `{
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
            "description": "Missing edge case tests",
            "recommendation": "Add more test cases"
          }
        ],
        "recommendations": ["Improve test coverage"],
        "passesGate": false,
        "reviewNotes": "Good implementation but needs better testing"
      }`

      const rating = QualitySystem.parseQualityRating(validRating)
      
      expect(rating.overallScore).toBe(4.2)
      expect(rating.percentage).toBe(84)
      expect(rating.passesGate).toBe(false)
      expect(rating.criteria.codeQuality).toBe(0.9)
      expect(rating.issues).toHaveLength(1)
      expect(rating.recommendations).toContain("Improve test coverage")
    })

    it("should handle malformed quality ratings gracefully", async () => {
      const { QualitySystem } = await import("../quality")
      
      const malformedRating = "This is not valid JSON"
      const rating = QualitySystem.parseQualityRating(malformedRating)
      
      expect(rating.overallScore).toBe(0)
      expect(rating.passesGate).toBe(false)
      expect(rating.issues).toHaveLength(1)
      expect(rating.issues[0].severity).toBe("critical")
    })

    it("should generate improvement feedback", async () => {
      const { QualitySystem } = await import("../quality")
      
      const lowRating: OrchestratorTypes.QualityRating = {
        overallScore: 3.2,
        percentage: 64,
        criteria: {
          codeQuality: 0.8,
          architecture: 0.6,
          testing: 0.4, // Lowest
          bestPractices: 0.7,
          maintainability: 0.7
        },
        issues: [
          {
            category: "testing",
            severity: "high",
            description: "No unit tests found",
            recommendation: "Add comprehensive unit tests"
          }
        ],
        recommendations: ["Add unit tests", "Improve code organization"],
        passesGate: false
      }

      const feedback = QualitySystem.generateImprovementFeedback(lowRating)
      
      expect(feedback).toContain("3.2⭐ (64%)")
      expect(feedback).toContain("Target: 4.5⭐ (90%)")
      expect(feedback).toContain("testing") // Should mention lowest scoring criterion
      expect(feedback).toContain("No unit tests found")
      expect(feedback).toContain("Add comprehensive unit tests")
    })
  })

  describe("Analytics System", () => {
    it("should record and retrieve task analytics", async () => {
      const { QualityAnalytics } = await import("../analytics")
      
      // Clear existing analytics
      QualityAnalytics.clearAnalytics()
      
      // Record mock task
      const mockResult: OrchestratorTypes.MultiAgentResult = {
        success: true,
        iterations: 2,
        qualityProgression: [
          {
            overallScore: 3.8,
            percentage: 76,
            criteria: { codeQuality: 0.8, architecture: 0.7, testing: 0.6, bestPractices: 0.8, maintainability: 0.9 },
            issues: [],
            recommendations: [],
            passesGate: false
          },
          {
            overallScore: 4.6,
            percentage: 92,
            criteria: { codeQuality: 0.9, architecture: 0.9, testing: 0.9, bestPractices: 0.9, maintainability: 1.0 },
            issues: [],
            recommendations: [],
            passesGate: true
          }
        ],
        finalScore: 4.6,
        timeSpent: 120000,
        phases: {
          analysis: [],
          planning: [],
          implementation: [],
          testing: [],
          review: []
        },
        context: {
          originalTask: "Test task",
          iteration: 2,
          results: []
        }
      }

      QualityAnalytics.recordTask("Test task for analytics", mockResult)
      
      const analytics = QualityAnalytics.getAnalytics()
      
      expect(analytics.tasksCompleted).toBe(1)
      expect(analytics.averageIterations).toBe(2)
      expect(analytics.averageQualityScore).toBe(4.6)
      expect(analytics.qualityDistribution.fiveStars).toBe(1)
    })

    it("should generate analytics reports", async () => {
      const report = await Orchestrator.generateAnalyticsReport()
      
      expect(report).toContain("ORCHESTRATOR QUALITY ANALYTICS REPORT")
      expect(report).toContain("OVERALL STATISTICS")
      expect(report).toContain("QUALITY DISTRIBUTION")
    })
  })

  describe("Legacy Compatibility", () => {
    it("should support legacy single-agent mode", async () => {
      const originalChat = (Session as any).chat
      let legacyModeCalled = false
      
      ;(Session as any).chat = async () => {
        legacyModeCalled = true
        return {
          info: { id: "legacy-message-id", role: "assistant" },
          parts: [{ type: "text", text: "Legacy mode response" }]
        }
      }

      try {
        setTimeout(async () => {
          await Bus.publish(Session.Event.Idle, { sessionID: "legacy-session" })
        }, 100)

        const result = await Orchestrator.executeTask("Legacy test task", {
          useMultiAgent: false, // Explicitly disable multi-agent
          timeoutMs: 1000
        })

        expect(result.success).toBe(true)
        expect(legacyModeCalled).toBe(true)
        expect(result.iterations).toBeUndefined() // Legacy mode doesn't have iterations
        expect(result.qualityScore).toBeUndefined() // Legacy mode doesn't have quality scores

      } finally {
        ;(Session as any).chat = originalChat
      }
    })
  })

  describe("Error Handling", () => {
    it("should handle agent step failures gracefully", async () => {
      const originalChat = (Session as any).chat
      
      ;(Session as any).chat = async (params: any) => {
        const agent = params.agent
        if (agent === "planner") {
          throw new Error("Mock planner failure")
        }
        
        return {
          info: { id: `${agent}-id` },
          parts: [{ type: "text", text: `${agent} response` }]
        }
      }

      try {
        setTimeout(async () => {
          await Bus.publish(Session.Event.Idle, { sessionID: "error-session" })
        }, 100)

        const result = await Orchestrator.executeMultiAgentTask("Task that will fail", {
          timeoutMs: 1000
        })

        expect(result.success).toBe(false)
        expect(result.failedAt).toBe("planning")
        expect(result.iterations).toBe(1)

      } finally {
        ;(Session as any).chat = originalChat
      }
    })

    it("should respect max iterations limit", async () => {
      const originalChat = (Session as any).chat
      let iterationCount = 0
      
      ;(Session as any).chat = async (params: any) => {
        const agent = params.agent
        
        if (agent === "reviewer") {
          iterationCount++
          // Always fail quality gate to test max iterations
          return {
            info: { id: `reviewer-${iterationCount}-id` },
            parts: [{
              type: "text",
              text: `{
                "overallScore": 2.0,
                "percentage": 40,
                "criteria": {
                  "codeQuality": 0.4,
                  "architecture": 0.4,
                  "testing": 0.4,
                  "bestPractices": 0.4,
                  "maintainability": 0.4
                },
                "issues": [{"category": "testing", "severity": "high", "description": "Poor quality"}],
                "recommendations": ["Improve everything"],
                "passesGate": false,
                "reviewNotes": "Iteration ${iterationCount} - still needs work"
              }`
            }]
          }
        }
        
        return {
          info: { id: `${agent}-id` },
          parts: [{ type: "text", text: `${agent} response` }]
        }
      }

      try {
        // Mock continuous session completions
        const mockCompletions = setInterval(async () => {
          await Bus.publish(Session.Event.Idle, { 
            sessionID: `max-iter-session-${Date.now()}` 
          })
        }, 50)

        const result = await Orchestrator.executeMultiAgentTask("Task that never passes", {
          maxIterations: 2,
          timeoutMs: 2000
        })

        clearInterval(mockCompletions)

        expect(result.success).toBe(false)
        expect(result.failedAt).toBe("max_iterations")
        expect(result.iterations).toBe(2)
        expect(result.qualityProgression).toHaveLength(2)

      } finally {
        ;(Session as any).chat = originalChat
      }
    })
  })
})