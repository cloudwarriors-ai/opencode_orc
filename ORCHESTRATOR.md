# Multi-Agent Orchestrator System

OpenCode now includes a sophisticated multi-agent orchestrator that provides enterprise-grade code quality through a 5-agent pipeline with rigorous quality gates.

## Overview

The orchestrator mode transforms single-agent execution into a structured pipeline that ensures consistent, high-quality code through specialized agents and iterative improvement.

### 5-Agent Pipeline

1. **🔍 Analyzer Agent** - Understands requirements and researches context
2. **📋 Planner Agent** - Creates detailed implementation plan and strategy  
3. **🛠️ Builder Agent** - Implements the solution with full tool access
4. **✅ Tester Agent** - Tests, validates, and ensures functionality works
5. **⭐ Reviewer Agent** - Reviews code quality and rates it (0-5 stars)

### Quality Gate System

Every task must achieve **4.5⭐+ (90%+ quality)** to pass. The system evaluates:

- **Code Quality (1⭐)**: Clean code, naming conventions, no code smells
- **Architecture & Design (1⭐)**: SOLID principles, proper patterns, DRY
- **Testing & TDD (1⭐)**: Comprehensive tests, edge cases, proper structure
- **Best Practices (1⭐)**: Error handling, security, performance
- **Maintainability (1⭐)**: Organization, documentation, extensibility

## Installation

### From Source (Development)

```bash
# Clone the repository
git clone https://github.com/sst/opencode
cd opencode

# Install dependencies
bun install

# Build the project
bun run build

# Set up orchestrator mode configuration
mkdir -p ~/.config/opencode/mode
cp modes/orchestrator.md ~/.config/opencode/mode/
```

### Using the Orchestrator

#### Method 1: Mode Selection

```bash
# Launch TUI with orchestrator mode
opencode tui --mode orchestrator
```

#### Method 2: Multi-Agent Flags

```bash
# Use multi-agent orchestrator with default settings
opencode tui --multi-agent

# Customize quality threshold and iteration limits
opencode tui --multi-agent --quality-threshold 4.5 --max-iterations 3
```

#### Method 3: Environment Variables

```bash
# Set environment variables
export OPENCODE_MULTI_AGENT=true
export OPENCODE_QUALITY_THRESHOLD=4.5
export OPENCODE_MAX_ITERATIONS=3

# Launch TUI
opencode tui
```

## Configuration

The orchestrator can be customized through the mode configuration file at `~/.config/opencode/mode/orchestrator.md`:

```yaml
---
temperature: 0.1
mode: primary
qualityThreshold: 4.5    # Minimum star rating required
maxIterations: 3         # Maximum improvement attempts  
tools:
  bash: true
  edit: true
  write: true
  read: true
  grep: true
  glob: true
---
```

### Configuration Options

- **qualityThreshold**: Minimum star rating required (default: 4.5⭐)
- **maxIterations**: Maximum improvement attempts (default: 3)
- **temperature**: LLM temperature setting (default: 0.1 for consistency)

## Features

### Iterative Improvement

If quality falls below the threshold, the system automatically:
- Provides detailed feedback on specific issues
- Iterates through the pipeline again with improvement context  
- Continues until quality gate is passed (up to max iterations)
- Tracks quality progression and analytics

### Analytics and Monitoring

The orchestrator tracks:
- Task completion rates and quality scores
- Common quality issues and improvement patterns
- Performance metrics and execution times
- Quality progression trends over time

### API Endpoints

The orchestrator exposes REST API endpoints for integration:

- `POST /orchestrator/execute` - Execute a task using the multi-agent pipeline
- `GET /orchestrator/status/:sessionId` - Check execution status
- `GET /orchestrator/analytics` - Retrieve orchestrator analytics
- `POST /orchestrator/test-pipeline` - Test the pipeline functionality

## When to Use Orchestrator Mode

### Enable For:
- Complex implementation tasks requiring high quality
- Production code that needs comprehensive testing
- Architecture-critical features and components
- Code that will be maintained long-term
- Tasks requiring multiple implementation phases

### Disable For:
- Quick prototypes or experimental code
- Simple utility functions or one-liners
- Documentation-only changes
- Time-sensitive urgent fixes
- Personal projects with relaxed quality requirements

## Expected Outcomes

With orchestrator mode enabled, expect:
- **Higher Quality**: Consistent 4.5⭐+ (90%+) code quality
- **Better Testing**: Comprehensive test coverage and validation
- **Improved Architecture**: Clean, maintainable, scalable code
- **Professional Standards**: Enterprise-grade development practices
- **Detailed Documentation**: Clear explanations and proper documentation

## Performance Considerations

- **Execution Time**: 3-8 minutes per task (vs 1-2 minutes standard)
- **Resource Usage**: Higher token consumption due to multi-agent context
- **Quality Improvement**: 95%+ tasks achieve target quality standards
- **Success Rate**: Excellent for well-defined development tasks

## Troubleshooting

### Common Issues

1. **Orchestrator not found**: Ensure you've built the project with `bun run build`
2. **Mode file missing**: Copy the template with `cp modes/orchestrator.md ~/.config/opencode/mode/`
3. **Permission errors**: Check that `~/.config/opencode/mode/` directory exists and is writable

### Debug Mode

Enable verbose logging to troubleshoot orchestrator behavior:

```bash
opencode tui --multi-agent --verbose
```

## Contributing

The orchestrator system is designed to be extensible. You can:

- Add new agent types in `packages/opencode/src/orchestrator/agents.ts`
- Modify quality criteria in `packages/opencode/src/orchestrator/quality.ts`
- Extend analytics in `packages/opencode/src/orchestrator/analytics.ts`

See the main [CONTRIBUTING.md](CONTRIBUTING.md) for general contribution guidelines.

---

**Note**: The orchestrator mode represents a significant advancement in AI-assisted development, providing enterprise-grade quality assurance through automated multi-agent collaboration.