#!/usr/bin/env node

// Simple test script to verify orchestrator implementation
console.log("🧪 Testing Orchestrator Implementation...\n");

// Test 1: Check if orchestrator files exist
console.log("1. Checking orchestrator files...");
const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'packages/opencode/src/orchestrator/index.ts',
  'packages/opencode/src/orchestrator/types.ts', 
  'agents/analyzer.md',
  'agents/planner.md',
  'agents/builder.md',
  'agents/tester.md',
  'agents/reviewer.md',
  'modes/orchestrator.md',
  'packages/orchestrator-plugin/dist/index.js',
  'opencode.json'
];

let allFilesExist = true;
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} (missing)`);
    allFilesExist = false;
  }
});

// Test 2: Check orchestrator configuration
console.log("\n2. Checking orchestrator configuration...");
try {
  const config = JSON.parse(fs.readFileSync('opencode.json', 'utf8'));
  
  if (config.mode?.orchestrator) {
    console.log("   ✅ Orchestrator mode configured");
    console.log(`   • Enabled: ${!config.mode.orchestrator.disable}`);
    console.log(`   • Max Iterations: ${config.mode.orchestrator.maxIterations}`);
    console.log(`   • Quality Threshold: ${config.mode.orchestrator.qualityThreshold}⭐`);
  } else {
    console.log("   ❌ Orchestrator mode not configured");
    allFilesExist = false;
  }

  if (config.agent) {
    const agents = Object.keys(config.agent);
    const requiredAgents = ['analyzer', 'planner', 'builder', 'tester', 'reviewer'];
    
    console.log(`   ✅ Agents configured: ${agents.join(', ')}`);
    
    requiredAgents.forEach(agent => {
      if (config.agent[agent]) {
        console.log(`   ✅ ${agent} agent configured`);
      } else {
        console.log(`   ❌ ${agent} agent missing`);
        allFilesExist = false;
      }
    });
  }

  if (config.plugin?.includes("file://./packages/orchestrator-plugin/dist/index.js")) {
    console.log("   ✅ Orchestrator plugin configured");
  } else {
    console.log("   ❌ Orchestrator plugin not configured");
    allFilesExist = false;
  }

} catch (error) {
  console.log(`   ❌ Error reading configuration: ${error.message}`);
  allFilesExist = false;
}

// Test 3: Check agent markdown files
console.log("\n3. Checking agent definitions...");
const agentFiles = ['analyzer', 'planner', 'builder', 'tester', 'reviewer'];
agentFiles.forEach(agent => {
  const agentFile = `agents/${agent}.md`;
  if (fs.existsSync(agentFile)) {
    const content = fs.readFileSync(agentFile, 'utf8');
    if (content.includes('---') && content.includes(agent)) {
      console.log(`   ✅ ${agent} agent definition valid`);
    } else {
      console.log(`   ❌ ${agent} agent definition invalid`);
      allFilesExist = false;
    }
  }
});

// Test 4: Check orchestrator code structure
console.log("\n4. Checking orchestrator code structure...");
try {
  const indexTs = fs.readFileSync('packages/opencode/src/orchestrator/index.ts', 'utf8');
  const typesTs = fs.readFileSync('packages/opencode/src/orchestrator/types.ts', 'utf8');
  
  if (indexTs.includes('export namespace Orchestrator')) {
    console.log("   ✅ Orchestrator namespace exported");
  } else {
    console.log("   ❌ Orchestrator namespace not found");
    allFilesExist = false;
  }
  
  if (indexTs.includes('executeMultiAgentTask')) {
    console.log("   ✅ Multi-agent task execution function found");
  } else {
    console.log("   ❌ Multi-agent task execution function not found");
    allFilesExist = false;
  }
  
  if (typesTs.includes('QualityRating')) {
    console.log("   ✅ Quality rating types defined");
  } else {
    console.log("   ❌ Quality rating types not found");
    allFilesExist = false;
  }
  
} catch (error) {
  console.log(`   ❌ Error checking orchestrator code: ${error.message}`);
  allFilesExist = false;
}

// Final result
console.log("\n" + "=".repeat(50));
if (allFilesExist) {
  console.log("🎉 All orchestrator components are properly configured!");
  console.log("\nNext steps:");
  console.log("1. Build the opencode project");
  console.log("2. Test with: opencode run --agent orchestrator 'create a simple function'");
  console.log("3. Check orchestrator status with the plugin commands");
  process.exit(0);
} else {
  console.log("❌ Some orchestrator components are missing or misconfigured");
  console.log("\nPlease review the failed items above");
  process.exit(1);
}