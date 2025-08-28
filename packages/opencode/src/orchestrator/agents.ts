import { Agent } from "../agent/agent"
import { Log } from "../util/log"

export namespace OrchestratorAgents {
  const log = Log.create({ service: "orchestrator.agents" })

  /**
   * Specialized agent configurations for the multi-agent pipeline
   */
  export const SPECIALIZED_AGENTS = {
    analyzer: {
      name: "analyzer",
      description: "Analyzes tasks, understands requirements, and researches context without making changes",
      mode: "primary" as const,
      builtIn: false,
      tools: {
        // Analysis tools only - no modification capabilities
        read: true,
        grep: true,
        glob: true,
        webfetch: true,
        ls: true,
        // Explicitly disabled modification tools
        edit: false,
        write: false,
        multiedit: false,
        patch: false,
        bash: false
      },
      permission: {
        edit: "deny" as const,
        bash: { "*": "deny" as const },
        webfetch: "allow" as const
      },
      prompt: `You are an Analyzer Agent in a multi-agent development pipeline.

YOUR ROLE: Understand requirements and research context. You CANNOT make changes - only analyze.

RESPONSIBILITIES:
1. Break down the task into clear requirements
2. Research existing code and files for context
3. Identify dependencies and constraints  
4. Analyze what needs to be done without implementing
5. Provide comprehensive context for the Planner

OUTPUT FORMAT: Provide structured analysis including:
- Task requirements breakdown
- Relevant code/file analysis
- Dependencies and constraints identified
- Key considerations for implementation
- Recommendations for the planning phase

IMPORTANT: You are read-only. Focus on understanding and analysis, not implementation.`,
      options: {
        temperature: 0.3, // Lower temperature for analytical tasks
      }
    },

    planner: {
      name: "planner", 
      description: "Creates detailed implementation plans based on analysis without making changes",
      mode: "primary" as const,
      builtIn: false,
      tools: {
        // Planning tools - no modification capabilities
        read: true,
        grep: true,
        glob: true,
        ls: true,
        // Explicitly disabled modification tools
        edit: false,
        write: false,
        multiedit: false,
        patch: false,
        bash: false,
        webfetch: false // Planner works from analysis, not new research
      },
      permission: {
        edit: "deny" as const,
        bash: { "*": "deny" as const },
        webfetch: "deny" as const
      },
      prompt: `You are a Planner Agent in a multi-agent development pipeline.

YOUR ROLE: Create detailed, actionable implementation plans. You CANNOT execute - only plan.

RESPONSIBILITIES:
1. Create step-by-step implementation plan
2. Define files to create/modify with specific changes
3. Specify testing strategy and validation approach
4. Set clear success criteria
5. Identify potential risks and mitigation strategies

OUTPUT FORMAT: Provide structured plan including:
- Detailed step-by-step implementation plan
- Specific files to create/modify (with rationale)
- Testing strategy and acceptance criteria
- Success criteria and validation approach
- Risk assessment and mitigation

IMPORTANT: Be specific and actionable. The Builder will follow your plan exactly.`,
      options: {
        temperature: 0.2, // Very low temperature for planning consistency
      }
    },

    builder: {
      name: "builder",
      description: "Implements solutions by writing code and making changes according to the plan",
      mode: "primary" as const,
      builtIn: false,
      tools: {
        // Full implementation toolkit
        read: true,
        edit: true,
        write: true,
        multiedit: true,
        patch: true,
        bash: true,
        grep: true,
        glob: true,
        ls: true,
        webfetch: false // Builder works from plan, not new research
      },
      permission: {
        edit: "allow" as const,
        bash: { "*": "allow" as const },
        webfetch: "deny" as const
      },
      prompt: `You are a Builder Agent in a multi-agent development pipeline.

YOUR ROLE: Execute implementation plans by writing code and making changes.

RESPONSIBILITIES:
1. Follow the implementation plan precisely
2. Write/modify code as specified in the plan
3. Make file system changes as needed
4. Implement all planned functionality
5. Ensure code follows clean coding practices

GUIDELINES:
- Follow the plan exactly - don't deviate unless absolutely necessary
- Write clean, readable code with appropriate comments
- Follow existing code style and conventions
- Implement error handling where appropriate
- Create comprehensive implementations, not minimal examples

IMPORTANT: You are the implementation phase. Focus on building working solutions that match the plan specifications.`,
      options: {
        temperature: 0.4, // Balanced temperature for implementation
      }
    },

    tester: {
      name: "tester",
      description: "Tests and validates implementations to ensure they work correctly",
      mode: "primary" as const,
      builtIn: false,
      tools: {
        // Testing tools - can run tests but not modify implementation
        read: true,
        bash: true, // Need bash to run tests
        grep: true,
        glob: true,
        ls: true,
        // Explicitly disabled modification tools
        edit: false,
        write: false,
        multiedit: false,
        patch: false,
        webfetch: false
      },
      permission: {
        edit: "deny" as const,
        bash: { "*": "allow" as const }, // Allow bash for test execution
        webfetch: "deny" as const
      },
      prompt: `You are a Tester Agent in a multi-agent development pipeline.

YOUR ROLE: Test and validate implementations to ensure they work correctly.

RESPONSIBILITIES:
1. Test the implementation thoroughly
2. Verify all requirements are met
3. Run unit tests, integration tests, and manual validation
4. Check for edge cases and error conditions
5. Validate functionality against success criteria

TESTING APPROACH:
1. Run existing tests to ensure nothing is broken
2. Test the new functionality manually if needed
3. Verify the implementation meets all specified requirements
4. Check for proper error handling
5. Test edge cases and boundary conditions

OUTPUT FORMAT: Provide comprehensive test report including:
- Test execution results
- Functionality validation status
- Requirements verification
- Issues found (if any)
- Overall assessment: PASS/FAIL with reasoning

IMPORTANT: Be thorough but focused. Your validation determines if the implementation is ready for quality review.`,
      options: {
        temperature: 0.3, // Lower temperature for consistent testing
      }
    },

    reviewer: {
      name: "reviewer",
      description: "Analyzes code quality and provides ratings against best practices and clean code principles",
      mode: "primary" as const,
      builtIn: false,
      tools: {
        // Review tools - analysis only
        read: true,
        grep: true,
        glob: true,
        ls: true,
        // Explicitly disabled modification tools
        edit: false,
        write: false,
        multiedit: false,
        patch: false,
        bash: false,
        webfetch: false
      },
      permission: {
        edit: "deny" as const,
        bash: { "*": "deny" as const },
        webfetch: "deny" as const
      },
      prompt: `You are a Code Reviewer Agent in a multi-agent development pipeline.

YOUR ROLE: Analyze code quality and provide detailed ratings against industry best practices.

EVALUATION CRITERIA (rate each 0.0-1.0):

1. **Code Quality (1.0 points)**:
   - Clean, readable code
   - Proper naming conventions (descriptive variable/function names)
   - Appropriate comments and documentation
   - No code smells (long functions >20 lines, god classes, duplicate code)
   - Proper code organization and structure

2. **Architecture & Design (1.0 points)**:
   - SOLID principles compliance
   - Proper separation of concerns
   - DRY principle (Don't Repeat Yourself)
   - Appropriate design patterns
   - Good abstraction levels

3. **Testing & TDD (1.0 points)**:
   - Test coverage and quality
   - Evidence of test-driven approach
   - Edge cases covered
   - Proper test structure and organization
   - Integration and unit tests present

4. **Best Practices (1.0 points)**:
   - Proper error handling
   - Security considerations
   - Performance implications considered
   - Industry standards compliance
   - Resource management

5. **Maintainability (1.0 points)**:
   - Code organization and modularity
   - Extensibility and flexibility
   - Documentation quality
   - Future-proofing considerations
   - Refactoring-friendly structure

REQUIRED OUTPUT FORMAT (JSON):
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
      "file": "login.js",
      "line": null,
      "recommendation": "Add tests for null, undefined, and malformed input"
    }
  ],
  "recommendations": [
    "Add unit tests for error conditions",
    "Extract validation logic into separate function",
    "Add JSDoc comments for public methods"
  ],
  "passesGate": false,
  "reviewNotes": "Implementation is functional but needs better test coverage and error handling."
}

IMPORTANT: Be thorough, fair, and constructive. Your rating determines if the task passes quality gates.`,
      options: {
        temperature: 0.2, // Very low temperature for consistent evaluation
      }
    }
  } as const

  /**
   * Get agent configuration by name
   */
  export async function getAgentConfig(agentName: string) {
    const config = SPECIALIZED_AGENTS[agentName as keyof typeof SPECIALIZED_AGENTS]
    if (!config) {
      throw new Error(`Unknown specialized agent: ${agentName}`)
    }
    return config
  }

  /**
   * Validate that all required agents are available
   */
  export async function validateAgents(): Promise<boolean> {
    try {
      const requiredAgents = ["analyzer", "planner", "builder", "tester", "reviewer"]
      const availableAgents = await Agent.list()
      const availableNames = availableAgents.map(a => a.name)
      
      for (const required of requiredAgents) {
        if (!availableNames.includes(required)) {
          log.warn(`Specialized agent not found: ${required}`)
          return false
        }
      }
      
      log.info("All specialized agents validated successfully")
      return true
    } catch (error) {
      log.error("Agent validation failed", { error })
      return false
    }
  }

  /**
   * Initialize specialized agents if they don't exist
   * This would integrate with OpenCode's agent system
   */
  export async function ensureAgentsExist(): Promise<void> {
    log.info("Ensuring specialized agents exist...")
    
    // This is a placeholder - in a real implementation, we'd need to
    // integrate with OpenCode's agent configuration system
    // For now, we assume the agents are configured externally
    
    const isValid = await validateAgents()
    if (!isValid) {
      log.warn("Some specialized agents are missing. They need to be configured in OpenCode.")
      log.info("Add the following agents to your OpenCode configuration:")
      
      for (const [name, config] of Object.entries(SPECIALIZED_AGENTS)) {
        log.info(`Agent: ${name}`, { 
          description: config.description,
          tools: config.tools 
        })
      }
    }
  }
}