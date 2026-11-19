#!/usr/bin/env bash
# tests/e2e/run-all.sh
# Automated CLI runner for METRIX Mobile E2E Test Suite

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

export NODE_ENV="${NODE_ENV:-test}"

# Execute Node.js test runner passing all command-line arguments
node "${SCRIPT_DIR}/runner.mjs" "$@"
