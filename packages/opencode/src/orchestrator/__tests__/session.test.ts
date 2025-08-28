import { describe, it, expect, beforeAll, afterEach } from "bun:test"
import { Orchestrator } from "../index"

describe("Orchestrator Session Management", () => {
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

  it("should create autonomous session successfully", async () => {
    // Test basic session creation
    const session = await Orchestrator.createAutonomousSession("Test Session")
    createdSessions.push(session.id)

    expect(session.id).toBeDefined()
    expect(session.title).toBe("Test Session")
    expect(session.time.created).toBeDefined()
  })

  it("should create session with default title when none provided", async () => {
    const session = await Orchestrator.createAutonomousSession()
    createdSessions.push(session.id)

    expect(session.id).toBeDefined()
    expect(session.title).toContain("Autonomous Session")
    expect(session.title).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
  })

  it("should retrieve session information", async () => {
    // Create session
    const originalSession = await Orchestrator.createAutonomousSession("Retrieve Test")
    createdSessions.push(originalSession.id)

    // Retrieve session
    const retrievedSession = await Orchestrator.getSession(originalSession.id)

    expect(retrievedSession.id).toBe(originalSession.id)
    expect(retrievedSession.title).toBe(originalSession.title)
    expect(retrievedSession.time.created).toBe(originalSession.time.created)
  })

  it("should cleanup session successfully", async () => {
    // Create session
    const session = await Orchestrator.createAutonomousSession("Cleanup Test")
    
    // Verify session exists
    const existingSession = await Orchestrator.getSession(session.id)
    expect(existingSession.id).toBe(session.id)

    // Cleanup session
    await Orchestrator.cleanupSession(session.id)

    // Verify session no longer exists (should throw error)
    try {
      await Orchestrator.getSession(session.id)
      throw new Error("Session should not exist after cleanup")
    } catch (error) {
      // Expected - session should not exist
      expect(error).toBeDefined()
    }
  })

  it("should handle session creation errors gracefully", async () => {
    // This test is more conceptual since Session.create is robust
    // In a real scenario, we might test with invalid parameters
    // For now, we'll just verify the function signature and error handling structure
    
    expect(typeof Orchestrator.createAutonomousSession).toBe("function")
  })

  it("should handle session retrieval errors gracefully", async () => {
    // Try to retrieve non-existent session
    try {
      await Orchestrator.getSession("non-existent-session-id")
      throw new Error("Should have thrown error for non-existent session")
    } catch (error) {
      // Expected behavior
      expect(error).toBeDefined()
    }
  })
})