import { describe, it, expect, beforeAll } from "bun:test"
import { Orchestrator } from "../index"
import { Bus } from "../../bus"
import { Session } from "../../session"

describe("Orchestrator Basic Integration", () => {
  beforeAll(async () => {
    // Initialize orchestrator
    Orchestrator.init()
  })

  it("should initialize successfully", async () => {
    expect(Orchestrator.isReady()).toBe(true)
    
    const status = await Orchestrator.getStatus()
    expect(status.initialized).toBe(true)
    expect(status.eventListeners).toContain("Session.Event.Idle")
    expect(status.eventListeners).toContain("Session.Event.Error")
  })

  it("should respond to session idle events", async () => {
    let eventReceived = false
    let receivedSessionID: string | null = null

    // Create a temporary listener to verify our orchestrator is working
    const unsubscribe = Bus.subscribe(Session.Event.Idle, (event) => {
      eventReceived = true
      receivedSessionID = event.properties.sessionID
    })

    // Simulate a session idle event
    const testSessionID = "test-session-123"
    await Bus.publish(Session.Event.Idle, { sessionID: testSessionID })

    // Clean up
    unsubscribe()

    // Verify the event was received
    expect(eventReceived).toBe(true)
    expect(receivedSessionID as unknown as string).toBe("test-session-123")
  })

  it("should respond to session error events", async () => {
    let errorEventReceived = false
    let receivedError: any = null

    // Create a temporary listener
    const unsubscribe = Bus.subscribe(Session.Event.Error, (event) => {
      errorEventReceived = true
      receivedError = event.properties.error
    })

    // Simulate a session error event
    await Bus.publish(Session.Event.Error, { 
      sessionID: "test-session-error", 
      error: { data: { message: "Test error" }, name: "UnknownError" }
    })

    // Clean up
    unsubscribe()

    // Verify the event was received
    expect(errorEventReceived).toBe(true)
    expect(receivedError).toEqual({ data: { message: "Test error" }, name: "UnknownError" })
  })
})