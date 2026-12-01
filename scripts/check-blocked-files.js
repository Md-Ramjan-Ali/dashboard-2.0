#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = process.cwd();

// 1. Files / patterns that must NEVER exist in the repository
const BLOCKED_FILES = [
  'init',
  'api.js',
  'api.cjs',
  'api.mjs',
  'payload.js',
  'server.py',
];

// 2. Suspicious string signatures (e.g. obfuscated payload markers, RPC malware queries)
const BLOCKED_CONTENT_PATTERNS = [
  /eth\.blockscout\.com/i,
  /eth_getBlockByNumber/i,
  /spawnNodeScript/i,
  /X-Payload-B64/i,
  /eval\(_0x/i,
];

let hasError = false;

// Check blocked files
for (const filename of BLOCKED_FILES) {
  const filePath = path.join(ROOT_DIR, filename);
  if (fs.existsSync(filePath)) {
    console.error(`\x1b[31m[SECURITY ALERT]\x1b[0m Forbidden/malicious file detected: ${filename}`);
    hasError = true;
  }
}

// Check suspicious root scripts
const rootFiles = fs.readdirSync(ROOT_DIR);
for (const file of rootFiles) {
  if (file.endsWith('.js') && file !== 'next.config.js' && file !== 'postcss.config.js') {
    const fullPath = path.join(ROOT_DIR, file);
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const pattern of BLOCKED_CONTENT_PATTERNS) {
        if (pattern.test(content)) {
          console.error(`\x1b[31m[SECURITY ALERT]\x1b[0m Malicious pattern found in ${file}: ${pattern}`);
          hasError = true;
          break;
        }
      }
    } catch (_) {}
  }
}

if (hasError) {
  console.error('\x1b[31mBuild aborted due to security integrity check failure.\x1b[0m\n');
  process.exit(1);
}

console.log('\x1b[32m✔ Security check passed: No blocked or malicious files found.\x1b[0m');
