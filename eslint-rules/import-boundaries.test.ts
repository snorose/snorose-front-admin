import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { parseAddedLinesFromDiff } from '../scripts/check-barrel-imports.mjs';
import {
  noDomainRootImportRule,
  noSelfBarrelImportRule,
  preferRoleBarrelImportRule,
} from './import-boundaries.js';

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    ecmaVersion: 2020,
    sourceType: 'module',
    parserOptions: {
      ecmaFeatures: { jsx: true },
    },
  },
});

describe('eslint-rules/import-boundaries', () => {
  ruleTester.run('no-self-barrel-import', noSelfBarrelImportRule, {
    valid: [
      {
        filename: '/repo/src/domains/Posts/components/PostTable.tsx',
        code: "import { PostRow } from './PostRow';",
      },
      {
        filename: '/repo/src/domains/Posts/components/PostTable.tsx',
        code: "import { usePosts } from '@/domains/Posts/hooks';",
      },
      {
        filename: '/repo/src/domains/Posts/components/PostTable.test.tsx',
        code: "import { PostTable } from '@/domains/Posts/components';",
      },
      {
        filename: '/repo/src/shared/components/ui/button.tsx',
        code: "import { cn } from '@/shared/lib';",
      },
      {
        filename: '/repo/src/shared/components/AppSidebar.tsx',
        code: "import { Sidebar } from '@/shared/components/ui';",
      },
    ],
    invalid: [
      {
        filename:
          '/repo/src/domains/Operation/components/PopupEditorDialog.tsx',
        code: "import { MarkdownPreview } from '@/domains/Operation/components';",
        errors: [{ messageId: 'selfBarrel' }],
      },
      {
        filename: '/repo/src/domains/Operation/utils/validate-popup.ts',
        code: "import { extractMarkdownUrls } from '@/domains/Operation/utils/index';",
        errors: [{ messageId: 'selfBarrel' }],
      },
      {
        filename: '/repo/src/shared/components/AppSidebar.tsx',
        code: "import { NavUser } from '@/shared/components';",
        errors: [{ messageId: 'selfBarrel' }],
      },
      {
        filename: '/repo/src/shared/components/ui/dialog.tsx',
        code: "import { Button } from '@/shared/components/ui';",
        errors: [{ messageId: 'selfBarrel' }],
      },
    ],
  });

  ruleTester.run('no-domain-root-import', noDomainRootImportRule, {
    valid: [
      {
        filename: '/repo/src/App.tsx',
        code: "import { NoticesProvider } from '@/domains/Notices/contexts';",
      },
      {
        filename: '/repo/src/pages/posts/PostPage.tsx',
        code: "import { PostTable } from '@/domains/Posts/components';",
      },
    ],
    invalid: [
      {
        filename: '/repo/src/App.tsx',
        code: "import { NoticesProvider } from '@/domains/Notices';",
        errors: [{ messageId: 'domainRoot' }],
      },
      {
        filename: '/repo/src/pages/notices/NoticePage.tsx',
        code: "export { NoticesProvider } from '@/domains/Notices/index';",
        errors: [{ messageId: 'domainRoot' }],
      },
    ],
  });

  ruleTester.run('prefer-role-barrel-import', preferRoleBarrelImportRule, {
    valid: [
      {
        filename: '/repo/src/pages/posts/PostPage.tsx',
        code: "import { PostTable } from '@/domains/Posts/components';",
      },
      {
        filename: '/repo/src/pages/posts/PostPage.tsx',
        code: "import { Button } from '@/shared/components/ui';",
      },
      {
        filename: '/repo/src/domains/Posts/components/index.ts',
        code: "export { PostTable } from './PostTable';",
      },
      {
        filename: '/repo/src/domains/Posts/components/PostTable.tsx',
        code: "import { PostRow } from './PostRow';",
      },
    ],
    invalid: [
      {
        filename: '/repo/src/pages/posts/PostPage.tsx',
        code: "import { PostTable } from '@/domains/Posts/components/PostTable';",
        errors: [{ messageId: 'preferBarrel' }],
      },
      {
        filename: '/repo/src/pages/posts/PostPage.tsx',
        code: "import { StatusBadge } from '@/shared/components/StatusBadge';",
        errors: [{ messageId: 'preferBarrel' }],
      },
      {
        filename: '/repo/src/pages/posts/PostPage.tsx',
        code: "import { Button } from '@/shared/components/ui/button';",
        errors: [{ messageId: 'preferBarrel' }],
      },
      {
        filename: '/repo/src/domains/Posts/components/PostTable.tsx',
        code: "import { PostRow } from '@/domains/Posts/components/PostRow';",
        errors: [{ messageId: 'preferRelative' }],
      },
    ],
  });

  it('parseAddedLinesFromDiff는 git diff에서 src의 추가·수정된 라인 번호만 추출한다', () => {
    const sampleDiff = [
      'diff --git a/src/pages/posts/PostPage.tsx b/src/pages/posts/PostPage.tsx',
      '--- a/src/pages/posts/PostPage.tsx',
      '+++ b/src/pages/posts/PostPage.tsx',
      '@@ -4,0 +5,2 @@',
      "+import { PostTable } from '@/domains/Posts/components/PostTable';",
      "+import { Button } from '@/shared/components/ui';",
      '@@ -20,1 +22,1 @@',
      '-const oldValue = 1;',
      '+const newValue = 2;',
      'diff --git a/README.md b/README.md',
      '--- a/README.md',
      '+++ b/README.md',
      '@@ -1,0 +2,1 @@',
      '+문서 추가',
    ].join('\n');

    const result = parseAddedLinesFromDiff(sampleDiff);

    expect([...result.keys()]).toEqual(['src/pages/posts/PostPage.tsx']);
    expect([...(result.get('src/pages/posts/PostPage.tsx') ?? [])]).toEqual([
      5, 6, 22,
    ]);
  });
});
