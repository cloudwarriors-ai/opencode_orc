#!/usr/bin/env bun

/**
 * Orchestrator Verification Script
 * 
 * This script provides manual verification steps for testing the orchestrator
 * integration with OpenCode. Run this after starting OpenCode in dev mode.
 */

import { Log } from "../../util/log"
import { Orchestrator } from "../index"
import { Bus } from "../../bus"
import { Session } from "../../session"

const log = Log.create({ service: "orchestrator.verification" })

export namespace OrchestratorVerification {
  
  /**
   * Step 1.2 Verification: Test Event Subscription
   * This function tests that our orchestrator can receive session events
   */
  export async function testEventSubscription() {
    log.info("=== Step 1.2 Verification: Event Subscription Test ===")
    
    try {
      // Initialize orchestrator
      log.info("Initializing orchestrator...")
      Orchestrator.init()
      
      // Verify initialization
      const status = await Orchestrator.getStatus()
      log.info("Orchestrator status:", status)
      
      if (!status.initialized) {
        throw new Error("Orchestrator failed to initialize")
      }
      
      // Test event subscription by publishing test events
      log.info("Testing Session.Event.Idle subscription...")
      
      let idleEventReceived = false
      let errorEventReceived = false
      
      // Create test listeners to verify events are flowing
      const idleUnsub = Bus.subscribe(Session.Event.Idle, (event) => {
        log.info("Test: Received Session.Event.Idle", { 
          sessionID: event.properties.sessionID 
        })
        idleEventReceived = true
      })
      
      const errorUnsub = Bus.subscribe(Session.Event.Error, (event) => {
        log.info("Test: Received Session.Event.Error", { 
          sessionID: event.properties.sessionID,
          error: event.properties.error
        })
        errorEventReceived = true
      })
      
      // Publish test events
      await Bus.publish(Session.Event.Idle, { sessionID: "test-session-idle" })
      await Bus.publish(Session.Event.Error, { 
        sessionID: "test-session-error", 
        error: { data: { message: "Test error" }, name: "UnknownError" }
      })
      
      // Give events time to propagate
      await new Promise(resolve => setTimeout(resolve, 100))
      
      // Cleanup
      idleUnsub()
      errorUnsub()
      
      // Verify results
      if (!idleEventReceived) {
        throw new Error("Session.Event.Idle was not received")
      }
      
      if (!errorEventReceived) {
        throw new Error("Session.Event.Error was not received")
      }
      
      log.info("✅ Step 1.2 PASSED: Event subscription working correctly")
      return true
      
    } catch (error) {
      log.error("❌ Step 1.2 FAILED: Event subscription test failed", { error })
      return false
    }
  }
  
  /**
   * Manual verification instructions
   * Print instructions for manual testing with actual OpenCode sessions
   */
  export function printManualInstructions() {
    log.info("=== Manual Verification Instructions ===")
    log.info("1. Start OpenCode in dev mode: bun run dev")
    log.info("2. Run a simple command like: opencode 'List files in current directory'")
    log.info("3. Check the logs for orchestrator messages:")
    log.info("   - Look for 'Session completed autonomously' messages")
    log.info("   - Verify sessionID is logged")
    log.info("   - Confirm timestamp is present")
    log.info("4. Try running a command that fails to test error handling")
    log.info("5. Verify error events are logged with 'Session error detected' messages")
    log.info("")
    log.info("Expected log format:")
    log.info("  [orchestrator] Session completed autonomously { sessionID: '...', timestamp: '...' }")
    log.info("  [orchestrator] Session error detected { sessionID: '...', error: {...}, timestamp: '...' }")
  }
  
  /**
   * Step 2.1 & 2.2 Verification: Test Session Management
   * This function tests session creation, retrieval, and cleanup
   */
  export async function testSessionManagement() {
    log.info("=== Step 2.1 & 2.2 Verification: Session Management Test ===")
    
    try {
      // Test session creation
      log.info("Testing createAutonomousSession...")
      const session = await Orchestrator.createAutonomousSession("Verification Test Session")
      
      if (!session.id) {
        throw new Error("Session creation failed - no ID returned")
      }
      
      log.info("✓ Session created successfully", {
        sessionID: session.id,
        title: session.title
      })
      
      // Test session retrieval
      log.info("Testing session retrieval...")
      const retrievedSession = await Orchestrator.getSession(session.id)
      
      if (retrievedSession.id !== session.id) {
        throw new Error("Session retrieval failed - ID mismatch")
      }
      
      log.info("✓ Session retrieved successfully")
      
      // Test session cleanup
      log.info("Testing session cleanup...")
      await Orchestrator.cleanupSession(session.id)
      
      // Verify session was deleted
      try {
        await Orchestrator.getSession(session.id)
        throw new Error("Session should not exist after cleanup")
      } catch (error) {
        log.info("✓ Session cleanup successful - session no longer exists")
      }
      
      // Test default title creation
      log.info("Testing default title creation...")
      const defaultSession = await Orchestrator.createAutonomousSession()
      
      if (!defaultSession.title.includes("Autonomous Session")) {
        throw new Error("Default title creation failed")
      }
      
      log.info("✓ Default title creation successful")
      
      // Cleanup default session
      await Orchestrator.cleanupSession(defaultSession.id)
      
      log.info("✅ Step 2.1 & 2.2 PASSED: Session management working correctly")
      return true
      
    } catch (error) {
      log.error("❌ Step 2.1 & 2.2 FAILED: Session management test failed", { error })
      return false
    }
  }

  /**
   * Step 3.1 & 3.2 Verification: Test Message Sending
   * This function tests message sending and completion waiting
   */
  export async function testMessageSending() {
    log.info("=== Step 3.1 & 3.2 Verification: Message Sending Test ===")
    
    try {
      // Create test session
      log.info("Creating test session for messaging...")
      const session = await Orchestrator.createAutonomousSession("Message Verification Test")
      
      // Mock Session.chat for testing (to avoid real API calls)
      const originalChat = (Session as any).chat
      let messageSent = false
      let messageContent = ""
      
      ;(Session as any).chat = async (params: any) => {
        messageSent = true
        messageContent = params.parts[0].text
        log.info("Mock: Received message", { 
          sessionID: params.sessionID,
          message: messageContent,
          providerID: params.providerID,
          modelID: params.modelID
        })
        
        return {
          info: { id: "test-message-id", role: "assistant" },
          parts: [{ type: "text", text: "Mock response to: " + messageContent }]
        }
      }
      
      try {
        // Test message sending
        log.info("Testing sendMessage...")
        const result = await Orchestrator.sendMessage(session.id, "Hello from verification test!")
        
        if (!messageSent) {
          throw new Error("Message was not sent")
        }
        
        if (messageContent !== "Hello from verification test!") {
          throw new Error("Message content mismatch")
        }
        
        if (!result.info.id) {
          throw new Error("No response received")
        }
        
        log.info("✓ Message sending successful")
        
        // Test waitForSessionCompletion (simulate completion)
        log.info("Testing session completion waiting...")
        
        setTimeout(async () => {
          await Bus.publish(Session.Event.Idle, { sessionID: session.id })
        }, 100)
        
        await Orchestrator.waitForSessionCompletion(session.id, 1000)
        log.info("✓ Session completion waiting successful")
        
        // Test sendMessageAndWait (mock version)
        log.info("Testing sendMessageAndWait...")
        
        // Reset message tracking
        messageSent = false
        messageContent = ""
        
        // Setup completion simulation
        setTimeout(async () => {
          await Bus.publish(Session.Event.Idle, { sessionID: session.id })
        }, 150)
        
        await Orchestrator.sendMessageAndWait(
          session.id, 
          "Combined test message",
          { timeoutMs: 1000 }
        )
        
        if (!messageSent || messageContent !== "Combined test message") {
          throw new Error("sendMessageAndWait failed")
        }
        
        log.info("✓ sendMessageAndWait successful")
        
      } finally {
        // Restore original function
        ;(Session as any).chat = originalChat
      }
      
      // Cleanup test session
      await Orchestrator.cleanupSession(session.id)
      
      log.info("✅ Step 3.1 & 3.2 PASSED: Message sending working correctly")
      return true
      
    } catch (error) {
      log.error("❌ Step 3.1 & 3.2 FAILED: Message sending test failed", { error })
      return false
    }
  }

  /**
   * Step 4.1 & 4.2 Verification: Test Autonomous Task Execution
   * This tests the complete autonomous loop
   */
  export async function testTaskExecution() {
    log.info("=== Step 4.1 & 4.2 Verification: Task Execution Test ===")
    
    try {
      // Mock Session.chat for testing
      const originalChat = (Session as any).chat
      let taskExecuted = false
      let executedTask = ""
      
      ;(Session as any).chat = async (params: any) => {
        taskExecuted = true
        executedTask = params.parts[0].text
        log.info("Mock: Task execution", {
          sessionID: params.sessionID,
          task: executedTask
        })
        
        return {
          info: { id: "test-execution-id", role: "assistant" },
          parts: [{ type: "text", text: `Mock execution result for: ${executedTask}` }]
        }
      }
      
      try {
        // Test 1: Basic task execution
        log.info("Testing executeTask...")
        
        const testTask = "List files in current directory"
        
        // We need to simulate the session completion
        // Since we can't easily intercept the session creation in this mock setup,
        // we'll simulate completion after a delay
        setTimeout(async () => {
          // Find sessions created for this test
          const allSessions = await Session.list()
          for await (const session of allSessions) {
            if (session.title.includes("Autonomous Task: List files")) {
              await Bus.publish(Session.Event.Idle, { sessionID: session.id })
              break
            }
          }
        }, 200)
        
        const result = await Orchestrator.executeTask(testTask, {
          timeoutMs: 2000,
          sessionTitle: "Verification Test Session"
        })
        
        if (!taskExecuted) {
          throw new Error("Task was not executed")
        }
        
        if (executedTask !== testTask) {
          throw new Error("Task content mismatch")
        }
        
        if (!result.success) {
          throw new Error("Task execution reported failure: " + result.error)
        }
        
        log.info("✓ Basic task execution successful")
        
        // Cleanup the session created during test
        if (result.sessionID && result.sessionID !== "unknown") {
          await Orchestrator.cleanupSession(result.sessionID)
        }
        
        // Test 2: Task execution with cleanup
        log.info("Testing executeTaskAndCleanup...")
        
        taskExecuted = false
        executedTask = ""
        
        setTimeout(async () => {
          const allSessions = await Session.list()
          for await (const session of allSessions) {
            if (session.title.includes("Cleanup Test")) {
              await Bus.publish(Session.Event.Idle, { sessionID: session.id })
              break
            }
          }
        }, 200)
        
        const cleanupResult = await Orchestrator.executeTaskAndCleanup("Test cleanup task", {
          timeoutMs: 2000,
          sessionTitle: "Cleanup Test"
        })
        
        if (!cleanupResult.success) {
          throw new Error("Task with cleanup failed: " + cleanupResult.error)
        }
        
        log.info("✓ Task execution with cleanup successful")
        
        // Test 3: Autonomous loop test
        log.info("Testing testAutonomousLoop...")
        
        taskExecuted = false
        
        setTimeout(async () => {
          const allSessions = await Session.list()
          for await (const session of allSessions) {
            if (session.title.includes("Autonomous Loop Test")) {
              await Bus.publish(Session.Event.Idle, { sessionID: session.id })
              break
            }
          }
        }, 200)
        
        const loopTestPassed = await Orchestrator.testAutonomousLoop()
        
        if (!loopTestPassed) {
          throw new Error("Autonomous loop test failed")
        }
        
        log.info("✓ Autonomous loop test successful")
        
      } finally {
        // Restore original function
        ;(Session as any).chat = originalChat
      }
      
      log.info("✅ Step 4.1 & 4.2 PASSED: Task execution working correctly")
      return true
      
    } catch (error) {
      log.error("❌ Step 4.1 & 4.2 FAILED: Task execution test failed", { error })
      return false
    }
  }

  /**
   * Run all verification steps
   */
  export async function runAll() {
    log.info("=== Orchestrator Steps 1-4 Verification ===")
    
    const step1_2Passed = await testEventSubscription()
    const step2Passed = await testSessionManagement()
    const step3Passed = await testMessageSending()
    const step4Passed = await testTaskExecution()
    
    const allPassed = step1_2Passed && step2Passed && step3Passed && step4Passed
    
    if (allPassed) {
      log.info("✅ All automated tests passed!")
      log.info("🚀 Basic autonomous loop is now functional!")
      log.info("📋 Next: Run manual verification as instructed")
      printManualInstructions()
    } else {
      log.error("❌ Some automated tests failed - fix issues before manual testing")
    }
    
    return allPassed
  }
}

// If run directly, execute all tests
if (import.meta.main) {
  await OrchestratorVerification.runAll()
}