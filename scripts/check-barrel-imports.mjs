import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';

import { importBoundariesPlugin } from '../eslint-rules/import-boundaries.js';

const TS_SOURCE_PATTERN = /^src\/.+\.(?:ts|tsx)$/;

export function parseAddedLinesFromDiff(diffText) {
  const addedLinesByFile = new Map();
  let currentFile = null;
  let currentLine = 0;

  for (const rawLine of diffText.split('\n')) {
    if (rawLine.startsWith('+++ b/')) {
      const filePath = rawLine.slice('+++ b/'.length).trim();
      currentFile = TS_SOURCE_PATTERN.test(filePath) ? filePath : null;
      continue;
    }

    if (rawLine.startsWith('@@ ')) {
      const hunkMatch = rawLine.match(/\+(\d+)(?:,(\d+))?/);
      currentLine = hunkMatch ? Number(hunkMatch[1]) : 0;
      continue;
    }

    if (!currentFile || currentLine === 0) {
      continue;
    }

    if (rawLine.startsWith('+') && !rawLine.startsWith('+++')) {
      if (!addedLinesByFile.has(currentFile)) {
        addedLinesByFile.set(currentFile, new Set());
      }
      addedLinesByFile.get(currentFile).add(currentLine);
      currentLine += 1;
    } else if (!rawLine.startsWith('-') && !rawLine.startsWith('\\')) {
      currentLine += 1;
    }
  }

  return addedLinesByFile;
}

const getDiffText = (baseRef, stagedOnly) => {
  if (stagedOnly) {
    return execFileSync('git', ['diff', '--cached', '--unified=0'], {
      encoding: 'utf8',
    });
  }

  if (baseRef) {
    return execFileSync(
      'git',
      ['diff', '--unified=0', `${baseRef}...HEAD`],
      { encoding: 'utf8' }
    );
  }

  const workingDiff = execFileSync('git', ['diff', '--unified=0', 'HEAD'], {
    encoding: 'utf8',
  });
  if (workingDiff.trim()) {
    return workingDiff;
  }

  return execFileSync('git', ['diff', '--unified=0', 'origin/dev...HEAD'], {
    encoding: 'utf8',
  });
};

export async function checkChangedBarrelImports({
  cwd = process.cwd(),
  baseRef = null,
  stagedOnly = false,
} = {}) {
  const diffText = getDiffText(baseRef, stagedOnly);
  const addedLinesByFile = parseAddedLinesFromDiff(diffText);
  const targetFiles = [...addedLinesByFile.keys()].filter((file) =>
    fs.existsSync(path.resolve(cwd, file))
  );

  if (targetFiles.length === 0) {
    return [];
  }

  const eslint = new ESLint({
    cwd,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ['src/**/*.{ts,tsx}'],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: {
            ecmaVersion: 2020,
            sourceType: 'module',
            ecmaFeatures: { jsx: true },
          },
        },
        plugins: {
          snorose: importBoundariesPlugin,
        },
        rules: {
          'snorose/prefer-role-barrel-import': 'error',
        },
      },
    ],
  });

  const results = await eslint.lintFiles(targetFiles);
  const violations = [];

  for (const result of results) {
    const relPath = path.relative(cwd, result.filePath).replace(/\\/g, '/');
    const changedLines = addedLinesByFile.get(relPath);
    if (!changedLines) {
      continue;
    }

    for (const message of result.messages) {
      if (changedLines.has(message.line)) {
        violations.push({
          file: relPath,
          line: message.line,
          column: message.column,
          ruleId: message.ruleId,
          message: message.message,
        });
      }
    }
  }

  return violations;
}

const isMainModule =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  const args = process.argv.slice(2);
  const baseIndex = args.indexOf('--base');
  const baseRef = baseIndex >= 0 ? args[baseIndex + 1] : null;
  const stagedOnly = args.includes('--staged');

  const violations = await checkChangedBarrelImports({ baseRef, stagedOnly });
  if (violations.length > 0) {
    for (const violation of violations) {
      console.error(
        `${violation.file}:${violation.line}:${violation.column} [${violation.ruleId}] ${violation.message}`
      );
    }
    process.exit(1);
  }

  console.log('변경된 import가 역할별 배럴 규칙을 모두 준수합니다.');
}
