const SHARED_BARREL_ROLES = [
  'components/ui',
  'components',
  'hooks',
  'utils',
  'constants',
  'types',
  'contexts',
  'lib',
];

const TEST_OR_BARREL_FILE_PATTERN =
  /(?:^|\/)(?:index\.(?:ts|tsx)|[^/]+\.(?:test|spec)\.(?:ts|tsx))$/;

const normalizePath = (filePath) => filePath.replace(/\\/g, '/');

const normalizeImportSource = (source) => source.replace(/\/index$/, '');

const getOwnBarrel = (filename) => {
  const normalized = normalizePath(filename);
  if (TEST_OR_BARREL_FILE_PATTERN.test(normalized)) {
    return null;
  }

  const domainMatch = normalized.match(
    /(?:^|\/)src\/domains\/([^/]+)\/([^/]+)\/.+/
  );
  if (domainMatch) {
    return `@/domains/${domainMatch[1]}/${domainMatch[2]}`;
  }

  for (const role of SHARED_BARREL_ROLES) {
    const marker = `/src/shared/${role}/`;
    const relativePrefix = `src/shared/${role}/`;
    if (normalized.includes(marker) || normalized.startsWith(relativePrefix)) {
      return `@/shared/${role}`;
    }
  }

  return null;
};

const getPreferredRoleBarrel = (source) => {
  const normalized = normalizeImportSource(source);

  const domainDeepMatch = normalized.match(
    /^(@\/domains\/[^/]+\/[^/]+)\/.+/
  );
  if (domainDeepMatch) {
    return domainDeepMatch[1];
  }

  for (const role of SHARED_BARREL_ROLES) {
    const prefix = `@/shared/${role}/`;
    if (!normalized.startsWith(prefix)) {
      continue;
    }
    if (
      role === 'components' &&
      (normalized === '@/shared/components/ui' ||
        normalized.startsWith('@/shared/components/ui/'))
    ) {
      continue;
    }
    return `@/shared/${role}`;
  }

  return null;
};

const createSourceChecker = (checkSource) => (context) => {
  const handleNode = (node) => {
    const source = node.source?.value;
    if (typeof source !== 'string') {
      return;
    }
    checkSource(context, node.source, source);
  };

  return {
    ImportDeclaration: handleNode,
    ExportNamedDeclaration: handleNode,
    ExportAllDeclaration: handleNode,
  };
};

export const noSelfBarrelImportRule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        '역할 폴더 내부 파일이 자기 폴더의 배럴을 import해 순환 의존성을 만드는 것을 방지한다.',
    },
    schema: [],
    messages: {
      selfBarrel:
        "같은 폴더 내부에서는 자기 배럴('{{barrel}}') 대신 상대 경로를 사용해 순환 의존성을 방지하세요.",
    },
  },
  create: createSourceChecker((context, sourceNode, source) => {
    const ownBarrel = getOwnBarrel(context.filename);
    if (!ownBarrel) {
      return;
    }

    if (normalizeImportSource(source) === ownBarrel) {
      context.report({
        node: sourceNode,
        messageId: 'selfBarrel',
        data: { barrel: ownBarrel },
      });
    }
  }),
};

export const noDomainRootImportRule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        '도메인 루트(@/domains/<도메인>) 대신 역할별 배럴(@/domains/<도메인>/<역할>)을 사용하도록 강제한다.',
    },
    schema: [],
    messages: {
      domainRoot:
        "도메인 루트('{{source}}') 대신 역할별 배럴('{{source}}/<역할>')에서 가져오세요.",
    },
  },
  create: createSourceChecker((context, sourceNode, source) => {
    const normalized = normalizeImportSource(source);
    if (/^@\/domains\/[^/]+$/.test(normalized)) {
      context.report({
        node: sourceNode,
        messageId: 'domainRoot',
        data: { source: normalized },
      });
    }
  }),
};

export const preferRoleBarrelImportRule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        '도메인·공통 모듈의 개별 파일 경로 대신 역할별 배럴 경로를 사용하도록 안내한다.',
    },
    schema: [],
    messages: {
      preferBarrel:
        "개별 파일 경로('{{source}}') 대신 역할별 배럴('{{barrel}}')에서 가져오세요.",
      preferRelative:
        "같은 폴더 내부 파일은 alias 경로('{{source}}') 대신 상대 경로로 가져오세요.",
    },
  },
  create: createSourceChecker((context, sourceNode, source) => {
    const normalizedFilename = normalizePath(context.filename);
    if (/(?:^|\/)index\.(?:ts|tsx)$/.test(normalizedFilename)) {
      return;
    }

    const preferredBarrel = getPreferredRoleBarrel(source);
    if (!preferredBarrel) {
      return;
    }

    const ownBarrel = getOwnBarrel(context.filename);
    if (ownBarrel === preferredBarrel) {
      context.report({
        node: sourceNode,
        messageId: 'preferRelative',
        data: { source },
      });
      return;
    }

    context.report({
      node: sourceNode,
      messageId: 'preferBarrel',
      data: { source, barrel: preferredBarrel },
    });
  }),
};

export const importBoundariesPlugin = {
  rules: {
    'no-self-barrel-import': noSelfBarrelImportRule,
    'no-domain-root-import': noDomainRootImportRule,
    'prefer-role-barrel-import': preferRoleBarrelImportRule,
  },
};
