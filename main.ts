// Deterministic validation and copy utility for make.fun boost-posts bounty entries
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const sourcePath = join(BOT_DIR, 'POSTS.json');
const destPath = join(OUTPUT_DIR, 'POSTS.json');

// Validate that POSTS.json exists
if (!existsSync(sourcePath)) {
  console.error(`Error: POSTS.json is missing in ${BOT_DIR}`);
  process.exit(1);
}

// Read raw file content
let rawContent: string;
try {
  rawContent = readFileSync(sourcePath, 'utf8');
} catch (err) {
  console.error(`Error reading ${sourcePath}: ${(err as Error).message}`);
  process.exit(1);
}

// Validate JSON syntax
let parsed: unknown;
try {
  parsed = JSON.parse(rawContent);
} catch (err) {
  console.error(`Error: POSTS.json is not valid JSON: ${(err as Error).message}`);
  process.exit(1);
}

// Validate object structure
if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
  console.error('Error: POSTS.json must be a JSON object containing a "posts" array');
  process.exit(1);
}

const { posts } = parsed as { posts?: unknown };
if (!Array.isArray(posts)) {
  console.error('Error: POSTS.json "posts" value must be an array of post URLs');
  process.exit(1);
}

// Validate each post URL (matches standard X/Twitter status URLs, as well as starter placeholder)
const POST_URL_REGEX = /^https:\/\/(?:(?:www\.|mobile\.)?(?:x|twitter)\.com)\/(?:[A-Za-z0-9_]+|<handle>)\/status\/(?:\d+|<id>|<numeric-id>)(?:[/?#].*)?$/;

if (posts.length === 0 || posts.length > 4) {
  console.error(`Error: POSTS.json "posts" array must contain between 1 and 4 items, found ${posts.length}`);
  process.exit(1);
}

for (let i = 0; i < posts.length; i++) {
  const item = posts[i];
  if (typeof item !== 'string' || !POST_URL_REGEX.test(item)) {
    console.error(
      `Error: POSTS.json post at index ${i} is not a valid post URL: ${JSON.stringify(item)}. ` +
      `Expected https://x.com/<handle>/status/<numeric-id>`
    );
    process.exit(1);
  }
}

// Copy POSTS.json to output directory
try {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyFileSync(sourcePath, destPath);
} catch (err) {
  console.error(`Error copying POSTS.json from ${sourcePath} to ${destPath}: ${(err as Error).message}`);
  process.exit(1);
}
