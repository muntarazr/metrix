#!/usr/bin/env node
// tests/e2e/runner.mjs
import process from 'node:process';
import { colors } from './helpers/test-utils.mjs';
import { runM1Tests } from './m1-legacy-cleanup-speckit.test.mjs';
import { runM2Tests } from './m2-rn-foundation-auth.test.mjs';
import { runM3Tests } from './m3-app-shell-tracking.test.mjs';
import { runM4Tests } from './m4-goals-wizards-dashboard.test.mjs';
import { runM5Tests } from './m5-settings-build-quality.test.mjs';
import { runAcceptanceCriteriaTests } from './acceptance-criteria.test.mjs';
import { runScenarioTests } from './scenarios.test.mjs';

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    milestone: null,
    acceptance: false,
    scenarios: false,
    all: false,
    json: false,
    help: false,
  };

  for (const arg of args) {
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('--milestone=')) {
      options.milestone = arg.split('=')[1].toUpperCase();
    } else if (arg === '-m') {
      const idx = args.indexOf(arg);
      if (args[idx + 1]) options.milestone = args[idx + 1].toUpperCase();
    } else if (arg === '--acceptance') {
      options.acceptance = true;
    } else if (arg === '--scenarios') {
      options.scenarios = true;
    } else if (arg === '--all') {
      options.all = true;
    } else if (arg === '--json') {
      options.json = true;
    } else {
      console.error(`${colors.red}Unknown argument: ${arg}${colors.reset}`);
      options.help = true;
      options.invalid = true;
    }
  }

  return options;
}

function printHelp() {
  console.log(`
${colors.bold}METRIX Mobile E2E Test Runner${colors.reset}

${colors.cyan}Usage:${colors.reset}
  node tests/e2e/runner.mjs [options]
  ./tests/e2e/run-all.sh [options]

${colors.cyan}Options:${colors.reset}
  --milestone=MX, -m MX    Run tests for specific milestone (M1, M2, M3, M4, M5, M6)
  --acceptance             Run Acceptance Criteria test suite
  --scenarios              Run Tier 4 Real-World Application Scenarios
  --all                    Run all test suites across all milestones and criteria
  --json                   Format output as JSON
  --help, -h               Show this help message

${colors.cyan}Exit Codes:${colors.reset}
  0  All targeted tests passed
  1  One or more tests failed
  2  Invalid command-line options
`);
}

async function main() {
  const options = parseArgs();

  if (options.invalid) {
    printHelp();
    process.exit(2);
  }

  if (options.help) {
    printHelp();
    process.exit(0);
  }

  const startTime = Date.now();
  const suitesToRun = [];

  // Determine which suites to run
  if (options.milestone) {
    switch (options.milestone) {
      case 'M1':
        suitesToRun.push({ name: 'Milestone 1: Legacy Cleanup & Spec Kit SDD', runner: runM1Tests });
        break;
      case 'M2':
        suitesToRun.push({ name: 'Milestone 2: RN Foundation & Auth', runner: runM2Tests });
        break;
      case 'M3':
        suitesToRun.push({ name: 'Milestone 3: App Shell, Home & Data Tracking', runner: runM3Tests });
        break;
      case 'M4':
        suitesToRun.push({ name: 'Milestone 4: Goals, Wizards, Dashboard & Duel', runner: runM4Tests });
        break;
      case 'M5':
        suitesToRun.push({ name: 'Milestone 5: Settings, Export & Build Quality', runner: runM5Tests });
        break;
      case 'M6':
        suitesToRun.push({ name: 'Milestone 6: Final Verification & Acceptance Criteria', runner: runAcceptanceCriteriaTests });
        suitesToRun.push({ name: 'Tier 4: Application Scenarios', runner: runScenarioTests });
        break;
      default:
        console.error(`${colors.red}Invalid milestone: ${options.milestone}. Must be M1, M2, M3, M4, M5, or M6.${colors.reset}`);
        process.exit(2);
    }
  } else if (options.acceptance) {
    suitesToRun.push({ name: 'Acceptance Criteria Suite', runner: runAcceptanceCriteriaTests });
  } else if (options.scenarios) {
    suitesToRun.push({ name: 'Tier 4: Application Scenarios', runner: runScenarioTests });
  } else if (options.all) {
    suitesToRun.push({ name: 'Milestone 1: Legacy Cleanup & Spec Kit SDD', runner: runM1Tests });
    suitesToRun.push({ name: 'Milestone 2: RN Foundation & Auth', runner: runM2Tests });
    suitesToRun.push({ name: 'Milestone 3: App Shell, Home & Data Tracking', runner: runM3Tests });
    suitesToRun.push({ name: 'Milestone 4: Goals, Wizards, Dashboard & Duel', runner: runM4Tests });
    suitesToRun.push({ name: 'Milestone 5: Settings, Export & Build Quality', runner: runM5Tests });
    suitesToRun.push({ name: 'Acceptance Criteria Suite', runner: runAcceptanceCriteriaTests });
    suitesToRun.push({ name: 'Tier 4: Application Scenarios', runner: runScenarioTests });
  } else {
    // Default: run milestone 1 tests (current active milestone)
    suitesToRun.push({ name: 'Milestone 1: Legacy Cleanup & Spec Kit SDD (Current Milestone)', runner: runM1Tests });
  }

  if (!options.json) {
    console.log(`\n${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bold}  METRIX Mobile E2E Test Suite Execution${colors.reset}`);
    console.log(`${colors.bold}${colors.blue}═══════════════════════════════════════════════════════════════${colors.reset}\n`);
  }

  let totalPassed = 0;
  let totalFailed = 0;
  const suiteResults = [];

  for (const suite of suitesToRun) {
    if (!options.json) {
      console.log(`${colors.bold}${colors.cyan}▶ Suite: ${suite.name}${colors.reset}`);
    }

    try {
      const tests = await suite.runner();
      const passed = tests.filter(t => t.passed).length;
      const failed = tests.filter(t => !t.passed).length;
      totalPassed += passed;
      totalFailed += failed;

      suiteResults.push({
        suite: suite.name,
        passed,
        failed,
        tests,
      });

      if (!options.json) {
        for (const t of tests) {
          if (t.passed) {
            console.log(`  ${colors.green}✔${colors.reset} ${t.name}`);
          } else {
            console.log(`  ${colors.red}✖ ${t.name}${colors.reset}`);
            console.log(`    ${colors.yellow}Error: ${t.error?.message || t.error}${colors.reset}`);
          }
        }
        console.log('');
      }
    } catch (err) {
      totalFailed++;
      suiteResults.push({
        suite: suite.name,
        passed: 0,
        failed: 1,
        tests: [{ name: suite.name, passed: false, error: err }],
      });
      if (!options.json) {
        console.log(`  ${colors.red}✖ Suite execution failed:${colors.reset} ${err.message}\n`);
      }
    }
  }

  const durationMs = Date.now() - startTime;

  if (options.json) {
    console.log(JSON.stringify({
      total: totalPassed + totalFailed,
      passed: totalPassed,
      failed: totalFailed,
      durationMs,
      suites: suiteResults,
    }, null, 2));
  } else {
    console.log(`${colors.bold}${colors.blue}───────────────────────────────────────────────────────────────${colors.reset}`);
    console.log(`${colors.bold}Execution Summary:${colors.reset}`);
    console.log(`  Total Tests : ${totalPassed + totalFailed}`);
    console.log(`  Passed      : ${colors.green}${totalPassed}${colors.reset}`);
    console.log(`  Failed      : ${totalFailed > 0 ? colors.red : colors.green}${totalFailed}${colors.reset}`);
    console.log(`  Duration    : ${(durationMs / 1000).toFixed(2)}s`);
    console.log(`${colors.bold}${colors.blue}───────────────────────────────────────────────────────────────${colors.reset}\n`);

    if (totalFailed > 0) {
      console.log(`${colors.red}${colors.bold}✖ Test run finished with failures.${colors.reset}\n`);
    } else {
      console.log(`${colors.green}${colors.bold}✔ All tests passed successfully!${colors.reset}\n`);
    }
  }

  process.exit(totalFailed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error(`${colors.red}Fatal runner error: ${err.stack || err.message}${colors.reset}`);
  process.exit(1);
});
