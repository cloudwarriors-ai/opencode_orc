import { describe, it, expect, beforeAll, afterEach } from "bun:test"
import { Orchestrator } from "../index"
import { Bus } from "../../bus"
import { Session } from "../../session"

describe("Orchestrator Task Execution", () => {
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
        // Ignore cleanup errors in tests
        console.warn(`Failed to cleanup test session ${sessionID}:`, error)
      }
    }
    createdSessions = []
  })

  it("should execute a task successfully", async () => {
    // Mock Session.chat to simulate successful task execution
    const originalChat = (Session as any).chat
    let taskReceived = ""
    
    ;(Session as any).chat = async (params: any) => {
      taskReceived = params.parts[0].text
      return {
        info: { id: "mock-message-id", role: "assistant" },
        parts: [{ type: "text", text: `Completed task: ${taskReceived}` }]
      }
    }

    try {
      const testTask = "Test task for execution"
      
      // Mock session completion event
      setTimeout(async () => {
        // We need to find the session ID that was created
        // For this test, we'll listen for the session creation
        const sessions = await Promise.all([...createdSessions].map(id => Orchestrator.getSession(id)))
        const lastSession = sessions[sessions.length - 1]
        if (lastSession) {
          await Bus.publish(Session.Event.Idle, { sessionID: lastSession.id })
        }
      }, 100)

      const result = await Orchestrator.executeTask(testTask, {
        timeoutMs: 1000,
        sessionTitle: "Test Task Execution"
      })

      createdSessions.push(result.sessionID)

      expect(result.success).toBe(true)
      expect(result.sessionID).toBeDefined()
      expect(result.result.info.id).toBe("mock-message-id")
      expect(taskReceived).toBe(testTask)
    } finally {
      ;(Session as any).chat = originalChat
    }
  })

  it("should handle task execution errors", async () => {
    // Mock Session.chat to throw an error
    const originalChat = (Session as any).chat
    
    ;(Session as any).chat = async () => {
      throw new Error("Mock execution error")
    }

    try {
      const result = await Orchestrator.executeTask("Failing task", {
        timeoutMs: 1000
      })

      if (result.sessionID !== "unknown") {
        createdSessions.push(result.sessionID)
      }

      expect(result.success).toBe(false)
      expect(result.error).toContain("Mock execution error")
    } finally {
      ;(Session as any).chat = originalChat
    }
  })

  it("should execute task with cleanup", async () => {
    // Mock Session.chat
    const originalChat = (Session as any).chat
    let sessionCreated = false
    let sessionCleaned = false
    
    ;(Session as any).chat = async () => {
      sessionCreated = true
      return {
        info: { id: "mock-message-id", role: "assistant" },
        parts: [{ type: "text", text: "Mock response" }]
      }
    }

    // Mock session cleanup by overriding our own cleanup function
    const originalCleanup = Orchestrator.cleanupSession
    ;(Orchestrator as any).cleanupSession = async (sessionID: string) => {
      sessionCleaned = true
      return originalCleanup(sessionID)
    }

    try {
      // Mock session completion
      setTimeout(async () => {
        // Since we're using executeTaskAndCleanup, we need to simulate completion
        // We'll publish to all possible session IDs
        const allSessions = await Session.list()
        for await (const session of allSessions) {
          if (session.title.includes("Cleanup Test")) {
            await Bus.publish(Session.Event.Idle, { sessionID: session.id })
          }
        }
      }, 100)

      const result = await Orchestrator.executeTaskAndCleanup("Cleanup test task", {
        timeoutMs: 1000,
        sessionTitle: "Cleanup Test Task"
      })

      expect(result.success).toBe(true)
      expect(sessionCreated).toBe(true)
      expect(sessionCleaned).toBe(true)
    } finally {
      ;(Session as any).chat = originalChat
      ;(Orchestrator as any).cleanupSession = originalCleanup
    }
  })

  it("should generate appropriate session titles", async () => {
    const originalChat = (Session as any).chat
    const originalCreateSession = Orchestrator.createAutonomousSession
    let createdTitle = ""

    ;(Session as any).chat = async () => ({
      info: { id: "mock-id" },
      parts: []
    })

    ;(Orchestrator as any).createAutonomousSession = async (title?: string) => {
      createdTitle = title || ""
      return originalCreateSession(title)
    }

    try {
      // Test default title generation
      const longTask = "This is a very long task description that should be truncated when used as a session title because it exceeds fifty characters"
      
      setTimeout(async () => {
        await Bus.publish(Session.Event.Idle, { sessionID: "mock-session" })
      }, 50)

      await Orchestrator.executeTask(longTask, { timeoutMs: 500 })

      expect(createdTitle).toContain("Autonomous Task:")
      expect(createdTitle).toContain("This is a very long task description that should be")
      expect(createdTitle.length).toBeLessThan(100) // Should be truncated

      // Test custom title
      createdTitle = ""
      
      setTimeout(async () => {
        await Bus.publish(Session.Event.Idle, { sessionID: "mock-session-2" })
      }, 50)

      await Orchestrator.executeTask("Short task", {
        timeoutMs: 500,
        sessionTitle: "Custom Session Title"
      })

      expect(createdTitle).toBe("Custom Session Title")
    } finally {
      ;(Session as any).chat = originalChat
      ;(Orchestrator as any).createAutonomousSession = originalCreateSession
    }
  })

  it("should test autonomous loop functionality", async () => {
    const originalChat = (Session as any).chat
    let loopTested = false

    ;(Session as any).chat = async () => {
      loopTested = true
      return {
        info: { id: "loop-test-id" },
        parts: [{ type: "text", text: "Loop test response" }]
      }
    }

    try {
      // Mock session completion for the test
      setTimeout(async () => {
        const allSessions = await Session.list()
        for await (const session of allSessions) {
          if (session.title.includes("Autonomous Loop Test")) {
            await Bus.publish(Session.Event.Idle, { sessionID: session.id })
          }
        }
      }, 100)

      const testPassed = await Orchestrator.testAutonomousLoop()

      expect(testPassed).toBe(true)
      expect(loopTested).toBe(true)
    } finally {
      ;(Session as any).chat = originalChat
    }
  })
})