import { describe, it, expect, beforeAll, afterEach } from "bun:test"
import { Orchestrator } from "../index"
import { Bus } from "../../bus"
import { Session } from "../../session"

describe("Orchestrator Message Management", () => {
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

  it("should send message with default options", async () => {
    // Create test session
    const session = await Orchestrator.createAutonomousSession("Message Test")
    createdSessions.push(session.id)

    // Mock the Session.chat function to avoid real API calls in tests
    const originalChat = Session.chat
    let chatCalled = false
    let chatParams: any = null

    // Replace with mock
    ;(Session as any).chat = async (params: any) => {
      chatCalled = true
      chatParams = params
      return {
        info: { id: "test-message-id", role: "assistant" },
        parts: [{ type: "text", text: "Mock response" }]
      }
    }

    try {
      // Test message sending
      const result = await Orchestrator.sendMessage(session.id, "Hello, test message!")

      // Verify chat was called with correct parameters
      expect(chatCalled).toBe(true)
      expect(chatParams.sessionID).toBe(session.id)
      expect(chatParams.providerID).toBe("anthropic")
      expect(chatParams.modelID).toBe("claude-3-sonnet-20240229")
      expect(chatParams.agent).toBe("build")
      expect(chatParams.parts[0].type).toBe("text")
      expect(chatParams.parts[0].text).toBe("Hello, test message!")

      // Verify result
      expect(result.info.id).toBe("test-message-id")
      expect(result.parts).toHaveLength(1)
    } finally {
      // Restore original function
      ;(Session as any).chat = originalChat
    }
  })

  it("should send message with custom options", async () => {
    // Create test session
    const session = await Orchestrator.createAutonomousSession("Custom Options Test")
    createdSessions.push(session.id)

    // Mock the Session.chat function
    let chatParams: any = null

    ;(Session as any).chat = async (params: any) => {
      chatParams = params
      return {
        info: { id: "test-message-id", role: "assistant" },
        parts: [{ type: "text", text: "Mock response" }]
      }
    }

    try {
      // Test with custom options
      await Orchestrator.sendMessage(session.id, "Custom test", {
        providerID: "openai",
        modelID: "gpt-4",
        agent: "plan"
      })

      // Verify custom options were used
      expect(chatParams.providerID).toBe("openai")
      expect(chatParams.modelID).toBe("gpt-4")
      expect(chatParams.agent).toBe("plan")
    } finally {
      // Restore original function
      ;(Session as any).chat = (globalThis as any).originalSessionChat
    }
  })

  it("should handle message sending errors", async () => {
    // Create test session
    const session = await Orchestrator.createAutonomousSession("Error Test")
    createdSessions.push(session.id)

    // Mock Session.chat to throw error
    ;(Session as any).chat = async () => {
      throw new Error("Mock chat error")
    }

    try {
      // This should throw an error
      await Orchestrator.sendMessage(session.id, "This will fail")
      throw new Error("Should have thrown error")
    } catch (error: any) {
      expect(error.message).toBe("Mock chat error")
    } finally {
      // Restore original function
      ;(Session as any).chat = (globalThis as any).originalSessionChat
    }
  })

  it("should wait for session completion", async () => {
    const testSessionID = "test-completion-session"
    let completed = false

    // Start waiting (this should resolve when we publish the event)
    const waitPromise = Orchestrator.waitForSessionCompletion(testSessionID, 1000)
    
    // Publish completion event after a short delay
    setTimeout(async () => {
      await Bus.publish(Session.Event.Idle, { sessionID: testSessionID })
      completed = true
    }, 100)

    // Wait for completion
    await waitPromise
    expect(completed).toBe(true)
  })

  it("should timeout when waiting for session completion", async () => {
    const testSessionID = "test-timeout-session"

    try {
      // Wait with very short timeout (should timeout)
      await Orchestrator.waitForSessionCompletion(testSessionID, 50)
      throw new Error("Should have timed out")
    } catch (error: any) {
      expect(error.message).toContain("timeout")
    }
  })

  it("should handle session errors while waiting", async () => {
    const testSessionID = "test-error-session"

    // Start waiting
    const waitPromise = Orchestrator.waitForSessionCompletion(testSessionID, 1000)
    
    // Publish error event after a short delay
    setTimeout(async () => {
      await Bus.publish(Session.Event.Error, { 
        sessionID: testSessionID,
        error: { data: { message: "Test error" }, name: "UnknownError" }
      })
    }, 100)

    try {
      await waitPromise
      throw new Error("Should have thrown error")
    } catch (error: any) {
      expect(error.message).toContain("Session failed")
    }
  })
})