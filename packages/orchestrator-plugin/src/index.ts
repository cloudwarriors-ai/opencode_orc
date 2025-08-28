import type { Plugin } from "@opencode-ai/plugin"
import { Orchestrator } from "../../opencode/src/orchestrator"

export const orchestratorPlugin: Plugin = async (_input) => {

  return {
    // Initialize the orchestrator when the plugin loads
    config: async (config: any) => {
      // Check if orchestrator mode is enabled
      if (config.mode?.orchestrator && !config.mode.orchestrator.disable) {
        console.log("🎯 Orchestrator plugin initializing...")
        
        // Initialize the orchestrator core
        Orchestrator.init()
        
        console.log("✅ Orchestrator plugin ready!")
      }
    },

    // Add CLI commands for orchestrator
    command: {
      // Test orchestrator functionality
      "orc-test": async (_input: any, output: any) => {
        console.log("🧪 Testing orchestrator...")
        
        const success = await Orchestrator.testAutonomousLoop()
        
        if (success) {
          output.result = "✅ Orchestrator test passed!"
        } else {
          output.result = "❌ Orchestrator test failed!"
          output.error = true
        }
      },

      // Test multi-agent pipeline
      "orc-test-pipeline": async (_input: any, output: any) => {
        console.log("🧪 Testing multi-agent pipeline...")
        
        const success = await Orchestrator.testMultiAgentPipeline()
        
        if (success) {
          output.result = "✅ Multi-agent pipeline test passed!"
        } else {
          output.result = "❌ Multi-agent pipeline test failed!"
          output.error = true
        }
      },

      // Get orchestrator status
      "orc-status": async (_input: any, output: any) => {
        const status = await Orchestrator.getStatus()
        const analytics = await Orchestrator.getQualityAnalytics()
        
        output.result = `
🎯 Orchestrator Status:
• Initialized: ${status.initialized ? '✅' : '❌'}
• Active Tasks: ${status.activeTasks}
• Completed: ${status.completedTasks}
• Failed: ${status.failedTasks}
• Average Quality: ${status.averageQualityScore.toFixed(1)}⭐
• Average Iterations: ${status.averageIterations.toFixed(1)}

📊 Quality Analytics:
• Tasks Completed: ${analytics.tasksCompleted}
• 5-Star Tasks: ${analytics.qualityDistribution.fiveStars}
• 4-Star Tasks: ${analytics.qualityDistribution.fourStars}
• Improvement Trend: ${analytics.improvementTrends.slice(-3).join(' → ')}`
      },

      // Execute autonomous task
      "orc-task": async (input: any, output: any) => {
        const task = input.args?.join(' ') || input.message
        
        if (!task) {
          output.result = "❌ Please provide a task description"
          output.error = true
          return
        }

        console.log(`🎯 Executing autonomous task: ${task.substring(0, 100)}...`)
        
        try {
          const result = await Orchestrator.executeTaskAndCleanup(task, {
            timeoutMs: 300000, // 5 minutes
            useMultiAgent: true
          })
          
          if (result.success) {
            output.result = `✅ Task completed successfully!
            
Quality Score: ${result.qualityScore || 'N/A'}⭐
Iterations: ${result.iterations || 1}
            
Result: ${result.result.parts.map(p => p.text).join('\n\n')}`
          } else {
            output.result = `❌ Task failed: ${result.error}`
            output.error = true
          }
          
        } catch (error) {
          output.result = `❌ Task execution error: ${error}`
          output.error = true
        }
      },

      // Generate analytics report
      "orc-report": async (_input: any, output: any) => {
        const report = await Orchestrator.generateAnalyticsReport()
        output.result = report
      },

      // Clear analytics
      "orc-clear": async (_input: any, output: any) => {
        await Orchestrator.clearAnalytics()
        output.result = "🗑️ Analytics cleared"
      }
    },

    // Listen to events and enhance them with orchestrator functionality
    event: async ({ event: _event }: { event: any }) => {
      // We can enhance sessions with orchestrator capabilities here
      // For example, detect when a session completes and offer autonomous follow-up
    }
  }
}

// Export as default for easy importing
export default orchestratorPlugin