#!/usr/bin/env bun

/**
 * CLI interface for testing the autonomous orchestrator
 * This provides a simple way to test autonomous task execution
 */

import { Log } from "../util/log"
import { Orchestrator } from "./index"
import { bootstrap } from "../cli/bootstrap"

const log = Log.create({ service: "orchestrator.cli" })

export namespace OrchestratorCLI {
  /**
   * Execute a single autonomous task from command line
   */
  export async function executeTask(args: string[]) {
    if (args.length === 0) {
      console.log("Usage: orchestrator-cli <task>")
      console.log("Example: orchestrator-cli 'List files in current directory'")
      process.exit(1)
    }

    const task = args.join(" ")
    
    await bootstrap({ cwd: process.cwd() }, async () => {
      log.info("=== Autonomous Orchestrator CLI ===")
      log.info("Task:", { task })
      
      try {
        const result = await Orchestrator.executeTaskAndCleanup(task, {
          timeoutMs: 300000, // 5 minutes for multi-agent pipeline
          useMultiAgent: true // Use multi-agent pipeline by default
        })
        
        if (result.success) {
          log.info("✅ Task completed successfully")
          console.log("\n=== MULTI-AGENT TASK RESULT ===")
          console.log(`Task: ${task}`)
          console.log(`Success: ${result.success}`)
          console.log(`Quality Score: ${result.qualityScore}⭐`)
          console.log(`Iterations: ${result.iterations}`)
          
          if (result.qualityProgression && result.qualityProgression.length > 0) {
            console.log("\n--- Quality Progression ---")
            result.qualityProgression.forEach((rating, i) => {
              console.log(`Iteration ${i + 1}: ${rating.overallScore}⭐ (${rating.percentage}%) - ${rating.passesGate ? 'PASS' : 'FAIL'}`)
            })
          }
          
          // Print response parts
          for (const part of result.result.parts) {
            if (part.type === "text") {
              console.log("\n--- Final Result ---")
              console.log(part.text)
            }
          }
          
        } else {
          log.error("❌ Task failed")
          console.log("\n=== TASK FAILED ===")
          console.log(`Task: ${task}`)
          console.log(`Error: ${result.error}`)
          process.exit(1)
        }
        
      } catch (error) {
        log.error("❌ Orchestrator CLI error", { error })
        console.log(`\nFatal error: ${error}`)
        process.exit(1)
      }
    })
  }

  /**
   * Run verification tests
   */
  export async function verify() {
    await bootstrap({ cwd: process.cwd() }, async () => {
      log.info("=== Running Orchestrator Verification ===")
      
      try {
        // Import verification module dynamically to avoid import issues
        const { OrchestratorVerification } = await import("./__tests__/verification")
        const allPassed = await OrchestratorVerification.runAll()
        
        if (allPassed) {
          console.log("\n✅ All verification tests passed!")
          console.log("🚀 Autonomous orchestrator is ready for use")
        } else {
          console.log("\n❌ Some verification tests failed")
          console.log("🔧 Check the logs for details and fix issues")
          process.exit(1)
        }
        
      } catch (error) {
        log.error("Verification failed", { error })
        console.log(`\nVerification error: ${error}`)
        process.exit(1)
      }
    })
  }

  /**
   * Show orchestrator status including quality analytics
   */
  export async function status() {
    await bootstrap({ cwd: process.cwd() }, async () => {
      log.info("=== Orchestrator Status ===")
      
      const status = await Orchestrator.getStatus()
      
      console.log("\n=== ORCHESTRATOR STATUS ===")
      console.log(`Initialized: ${status.initialized}`)
      console.log(`Event Listeners: ${status.eventListeners.join(", ")}`)
      console.log(`Active Tasks: ${status.activeTasks}`)
      console.log(`Completed Tasks: ${status.completedTasks}`)
      console.log(`Failed Tasks: ${status.failedTasks}`)
      console.log(`Average Quality Score: ${status.averageQualityScore}⭐`)
      console.log(`Average Iterations: ${status.averageIterations}`)
      console.log(`Timestamp: ${status.timestamp}`)
      
      if (Orchestrator.isReady()) {
        console.log("\n✅ Multi-Agent Orchestrator is ready")
      } else {
        console.log("\n❌ Orchestrator is not ready")
      }
    })
  }

  /**
   * Show quality analytics report
   */
  export async function analytics() {
    await bootstrap({ cwd: process.cwd() }, async () => {
      log.info("=== Generating Analytics Report ===")
      
      try {
        const report = await Orchestrator.generateAnalyticsReport()
        console.log(report)
      } catch (error) {
        log.error("Failed to generate analytics report", { error })
        console.log("❌ Failed to generate analytics report")
        process.exit(1)
      }
    })
  }

  /**
   * Test multi-agent pipeline
   */
  export async function testPipeline() {
    await bootstrap({ cwd: process.cwd() }, async () => {
      log.info("=== Testing Multi-Agent Pipeline ===")
      
      try {
        const success = await Orchestrator.testMultiAgentPipeline()
        
        if (success) {
          console.log("\n✅ Multi-agent pipeline test passed!")
          console.log("🚀 All agents working correctly")
        } else {
          console.log("\n❌ Multi-agent pipeline test failed!")
          console.log("🔧 Check the logs for details and fix issues")
          process.exit(1)
        }
        
      } catch (error) {
        log.error("Pipeline test failed", { error })
        console.log(`\nPipeline test error: ${error}`)
        process.exit(1)
      }
    })
  }
}

// Handle command line execution
if (import.meta.main) {
  const args = process.argv.slice(2)
  const command = args[0]
  
  switch (command) {
    case "verify":
      await OrchestratorCLI.verify()
      break
      
    case "status":
      await OrchestratorCLI.status()
      break

    case "analytics":
      await OrchestratorCLI.analytics()
      break

    case "test-pipeline":
      await OrchestratorCLI.testPipeline()
      break
      
    case "help":
    case "--help":
    case "-h":
      console.log("Multi-Agent Autonomous Orchestrator CLI")
      console.log("")
      console.log("Commands:")
      console.log("  verify                 - Run verification tests")
      console.log("  status                 - Show orchestrator status with quality metrics")
      console.log("  analytics              - Show detailed quality analytics report")
      console.log("  test-pipeline          - Test the multi-agent pipeline")
      console.log("  <task>                 - Execute a task with multi-agent pipeline")
      console.log("")
      console.log("Examples:")
      console.log("  orchestrator-cli verify")
      console.log("  orchestrator-cli status")
      console.log("  orchestrator-cli analytics")
      console.log("  orchestrator-cli test-pipeline")
      console.log("  orchestrator-cli 'Create a user login component with React'")
      console.log("  orchestrator-cli 'Fix the bug in the authentication module'")
      console.log("")
      console.log("The orchestrator uses a 5-agent pipeline:")
      console.log("  1. Analyzer  - Understands requirements and researches context")
      console.log("  2. Planner   - Creates detailed implementation plan")
      console.log("  3. Builder   - Implements the solution")
      console.log("  4. Tester    - Tests and validates the implementation")
      console.log("  5. Reviewer  - Reviews code quality and rates it (0-5 stars)")
      console.log("")
      console.log("Quality Gate: Tasks iterate until achieving 4.5+ stars (90%+ quality)")
      break
      
    default:
      if (args.length === 0) {
        console.log("Usage: orchestrator-cli <command|task>")
        console.log("Run 'orchestrator-cli help' for more information")
        process.exit(1)
      }
      
      await OrchestratorCLI.executeTask(args)
      break
  }
}