// tests/e2e/helpers/test-utils.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

export const ROOT_DIR = path.resolve(process.cwd());
export const MOBILE_DIR = path.join(ROOT_DIR, 'mobile');
export const SPECIFY_DIR = path.join(ROOT_DIR, '.specify');
export const SPECS_DIR = path.join(ROOT_DIR, 'specs');

// ANSI Colors
export const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

export class AssertionError extends Error {
  constructor(message, actual, expected) {
    super(message);
    this.name = 'AssertionError';
    this.actual = actual;
    this.expected = expected;
  }
}

export function assert(condition, message = 'Assertion failed') {
  if (!condition) {
    throw new AssertionError(message, condition, true);
  }
}

export function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    const msg = message ? `${message} (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})` : `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`;
    throw new AssertionError(msg, actual, expected);
  }
}

export function assertDeepEqual(actual, expected, message) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  if (actualStr !== expectedStr) {
    const msg = message ? `${message} (mismatch)` : `Deep equality mismatch`;
    throw new AssertionError(msg, actual, expected);
  }
}

export function assertMatch(actual, pattern, message) {
  const regex = pattern instanceof RegExp ? pattern : new RegExp(pattern);
  if (!regex.test(String(actual))) {
    const msg = message ? `${message} (string did not match ${regex})` : `Expected string to match ${regex}`;
    throw new AssertionError(msg, actual, pattern);
  }
}

export function assertGreaterThanOrEqual(actual, expected, message) {
  if (actual < expected) {
    const msg = message ? `${message} (${actual} < ${expected})` : `Expected ${actual} >= ${expected}`;
    throw new AssertionError(msg, actual, expected);
  }
}

export function assertFileExists(filePath, message) {
  const fullPath = path.isAbsolute(filePath) ? filePath : path.join(ROOT_DIR, filePath);
  const exists = fs.existsSync(fullPath) && fs.statSync(fullPath).isFile();
  if (!exists) {
    throw new AssertionError(message || `Expected file to exist: ${filePath}`, false, true);
  }
}

export function assertFileMissing(filePath, message) {
  const fullPath = path.isAbsolute(filePath) ? filePath : path.join(ROOT_DIR, filePath);
  const exists = fs.existsSync(fullPath);
  if (exists) {
    throw new AssertionError(message || `Expected file/dir to NOT exist: ${filePath}`, true, false);
  }
}

export function assertDirectoryExists(dirPath, message) {
  const fullPath = path.isAbsolute(dirPath) ? dirPath : path.join(ROOT_DIR, dirPath);
  const exists = fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory();
  if (!exists) {
    throw new AssertionError(message || `Expected directory to exist: ${dirPath}`, false, true);
  }
}

export function assertContains(haystack, needle, message) {
  const str = String(haystack);
  if (!str.includes(needle)) {
    throw new AssertionError(message || `Expected content to contain: "${needle}"`, false, true);
  }
}

export function assertJsonValid(filePath, message) {
  const fullPath = path.isAbsolute(filePath) ? filePath : path.join(ROOT_DIR, filePath);
  assertFileExists(fullPath, message);
  const raw = fs.readFileSync(fullPath, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new AssertionError(message || `Invalid JSON in ${filePath}: ${err.message}`, raw, 'Valid JSON');
  }
}

export function runProcess(cmd, options = {}) {
  const cwd = options.cwd || ROOT_DIR;
  const timeout = options.timeout || 60000;
  const env = { ...process.env, ...options.env };

  try {
    const stdout = execSync(cmd, {
      cwd,
      env,
      timeout,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return { code: 0, stdout, stderr: '' };
  } catch (err) {
    return {
      code: err.status ?? 1,
      stdout: err.stdout ? String(err.stdout) : '',
      stderr: err.stderr ? String(err.stderr) : err.message,
    };
  }
}
