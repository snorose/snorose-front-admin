import { expect, test } from '@playwright/test';

import { NoticesApi } from './notices.api';

test('TC-ADM-NOTICE-015 유저단 첨부 제한과 오류 토스트를 적용하며 유효하지 않은 파일을 전송하지 않는다', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      new URL(request.url()).pathname === '/v1/admin/notices'
    )
      writes.push(request.method());
  });
  await page.goto('/notices/general/new');
  const input = page.getByLabel('이미지 파일 선택');
  await expect(input).toHaveAttribute(
    'accept',
    '.jpg,.jpeg,.png,.jfif,.bmp,.webp'
  );
  await expect(page.getByLabel('동영상 파일 선택')).toHaveAttribute(
    'accept',
    '.mp4,.mov'
  );
  await input.setInputFiles({
    name: 'invalid.jpng',
    mimeType: 'image/png',
    buffer: Buffer.from('invalid'),
  });
  await expect(
    page.locator('[data-sonner-toast][data-type=error]')
  ).toContainText('JPG, JPEG, PNG');
  await expect(page.getByRole('list', { name: '첨부 순서' })).toHaveCount(0);
  await input.setInputFiles({
    name: 'large.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(7 * 1024 * 1024 + 1),
  });
  await expect(page.getByRole('alert')).toContainText('7MB');
  await expect(page.getByRole('list', { name: '첨부 순서' })).toHaveCount(0);
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    canvas.getContext('2d')!.fillRect(0, 0, 32, 32);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await input.setInputFiles({
    name: 'valid.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  });
  await expect(
    page.getByRole('img', { name: 'valid.png', exact: true })
  ).toBeVisible();
  expect(writes).toEqual([]);
});

test('TC-ADM-NOTICE-014 추가 오픈 게시판을 필터와 작성 화면에서 선택한다', async ({
  page,
  context,
}) => {
  const items = await new NoticesApi(context).all();
  const boards = [
    [25, '홍보게시판', '커뮤니티', []],
    [70, '동아리 이모저모', '캠퍼스', []],
    [1015, '리빙·소품', '문화생활', []],
    [1016, '여성학', '문화생활', []],
    [
      53,
      '시험·전문직 준비',
      '커리어',
      ['공무원', '교직·임용', '회계·세무', '법조', '언론·고시', '기타'],
    ],
    [
      52,
      '취업·진로·인턴',
      '커리어',
      ['사기업', '공기업·공공기관', '외국계', '예체능', '전문직', '기타'],
    ],
    [51, '채용', '커리어', []],
    [58, '퀸송이 커리어 라운지', '커리어', []],
    [44, '소모임', '로즈 라이프', []],
  ] as const;
  const writes: string[] = [];
  page.on('request', (request) => {
    if (
      new URL(request.url()).pathname.startsWith('/v1/admin/notices') &&
      request.method() !== 'GET'
    )
      writes.push(request.method());
  });
  await page.goto('/notices/general');
  await expect(page.getByText('조회 중…')).toHaveCount(0);
  const form = page.getByRole('form', { name: '공지사항 검색', exact: true });
  const count = page
    .getByRole('region', { name: '공지사항 목록', exact: true })
    .getByRole('status')
    .filter({ hasText: /^총/ })
    .locator('span');
  for (const [id, name, group] of boards) {
    await form.getByRole('combobox', { name: '게시판', exact: true }).click();
    await page.getByRole('option', { name: group, exact: true }).click();
    await form
      .getByRole('combobox', { name: '하위 게시판', exact: true })
      .click();
    await page.getByRole('option', { name, exact: true }).click();
    expect(new URL(page.url()).searchParams.get('board')).toBe(name);
    await expect(count).toHaveText(
      items.filter((item) => item.boardId === id).length.toLocaleString('ko-KR')
    );
  }
  await page
    .getByRole('link', { name: '공지사항 작성하기', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: '공지사항 작성', exact: true })
  ).toBeVisible();
  const selection = page.getByRole('group', {
    name: /게시판 선택/,
  });
  await selection
    .getByRole('button', { name: '공지사항', exact: true })
    .click();
  await page
    .getByRole('group', { name: '카테고리', exact: true })
    .getByRole('button', { name: '회계', exact: true })
    .click();
  for (const [, name, group, categories] of boards) {
    await selection.getByRole('button', { name: group, exact: true }).click();
    await selection.getByRole('button', { name, exact: true }).click();
    await expect(
      selection.getByRole('button', { name, exact: true })
    ).toHaveAttribute('aria-pressed', 'true');
    const categoryGroup = page.getByRole('group', {
      name: '카테고리',
      exact: true,
    });
    if (categories.length === 0) {
      await expect(categoryGroup).toHaveCount(0);
      continue;
    }
    await expect(categoryGroup.getByRole('button')).toHaveText([...categories]);
    await expect(
      categoryGroup.locator('button[aria-pressed="true"]')
    ).toHaveCount(0);
    const firstCategory = categoryGroup.getByRole('button', {
      name: categories[0],
      exact: true,
    });
    await firstCategory.click();
    await expect(firstCategory).toHaveAttribute('aria-pressed', 'true');
    await firstCategory.click();
    await expect(firstCategory).toHaveAttribute('aria-pressed', 'false');
  }
  expect(writes).toEqual([]);
});

test('TC-ADM-NOTICE-009 게시판 드롭다운의 하위 선택을 전환하고 이전 조건을 지운다', async ({
  page,
  context,
}) => {
  const items = await new NoticesApi(context).all();
  await page.goto('/notices/general?sort=views&status=published');
  await expect(page.getByText('조회 중…')).toHaveCount(0);
  const form = page.getByRole('form', { name: '공지사항 검색', exact: true });
  const group = form.getByRole('combobox', { name: '게시판', exact: true });
  const subBoard = form.getByRole('combobox', {
    name: '하위 게시판',
    exact: true,
  });
  const chooseGroup = async (name: string) => {
    await group.click();
    await page.getByRole('option', { name, exact: true }).click();
  };
  await expect(subBoard).toBeDisabled();
  await page.getByLabel('게시글 검색', { exact: true }).fill('미적용 검색어');
  await chooseGroup('커뮤니티');
  await expect(subBoard).toBeEnabled();
  await expect(subBoard).toHaveText('전체');
  await subBoard.click();
  await page.getByRole('option', { name: '첫눈온방', exact: true }).click();
  expect(new URL(page.url()).searchParams.get('board')).toBe('첫눈온방');
  const expectedCount = items.filter(
    (item) => item.boardId === 21 && item.status === 'PUBLISHED'
  ).length;
  const list = page.getByRole('region', { name: '공지사항 목록', exact: true });
  await expect(list.getByRole('status').locator('span')).toHaveText(
    expectedCount.toLocaleString('ko-KR')
  );
  if (expectedCount)
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(
      Math.min(10, expectedCount)
    );
  else
    await expect(
      page.getByText('조건에 맞는 공지사항이 없습니다.')
    ).toBeVisible();
  await chooseGroup('공식 게시판');
  await expect(subBoard).toHaveText('전체');
  expect(new URL(page.url()).searchParams.get('board')).toBeNull();
  await subBoard.click();
  await expect(
    page.getByRole('option', { name: '첫눈온방', exact: true })
  ).toHaveCount(0);
  await page.getByRole('option', { name: '총학생회', exact: true }).click();
  await chooseGroup('공지사항');
  await expect(subBoard).toBeDisabled();
  await expect(subBoard).toHaveText('해당 없음');
  expect(new URL(page.url()).searchParams.get('board')).toBe('공지사항');
  await chooseGroup('커뮤니티');
  await expect(subBoard).toBeEnabled();
  await expect(subBoard).toHaveText('전체');
  await chooseGroup('전체');
  await expect(subBoard).toBeDisabled();
  const params = new URL(page.url()).searchParams;
  expect(params.get('group')).toBeNull();
  expect(params.get('board')).toBeNull();
  expect(params.get('sort')).toBe('views');
  expect(params.get('status')).toBe('published');
  expect(params.get('keyword')).toBeNull();
  await expect(page.getByLabel('게시글 검색', { exact: true })).toHaveValue(
    '미적용 검색어'
  );
});

// 조회만 수행합니다. 실제 작성·수정·삭제와 네트워크 모킹은 사용하지 않습니다.
test('TC-ADM-NOTICE-001 실제 API의 목록·개수·페이지 순서를 화면에 표시한다', async ({
  page,
  context,
}) => {
  const expected = await new NoticesApi(context).all();
  const requests: number[] = [];
  const writes: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname !== '/v1/admin/notices') return;
    if (request.method() === 'GET')
      requests.push(Number(url.searchParams.get('page')));
    else writes.push(request.method());
  });
  await page.goto('/notices/general');
  await expect(page.getByRole('heading', { name: '공지 관리' })).toBeVisible();
  await expect(page.getByText('조회 중…')).toHaveCount(0);
  const table = page.getByRole('table');
  await expect(table.locator('tbody tr')).toHaveCount(
    Math.min(10, expected.length)
  );
  if (!expected.length) {
    await expect(
      page.getByText('조건에 맞는 공지사항이 없습니다.')
    ).toBeVisible();
    return;
  }
  await expect(
    page.getByText(String(expected.length), { exact: true })
  ).toBeVisible();
  for (const [index, item] of expected.slice(0, 10).entries()) {
    const row = table.locator('tbody tr').nth(index);
    await expect(row).toContainText(String(item.postId));
    await expect(row).toContainText(item.title);
    await expect(row).toContainText(item.boardName);
    if (item.adminNickname) await expect(row).toContainText(item.adminNickname);
    await expect(
      row.getByRole('button', { name: `${item.title} 더보기`, exact: true })
    ).toBeEnabled();
  }
  const totalPages = Math.max(1, Math.ceil(expected.length / 10));
  if (totalPages > 1) {
    await page
      .getByRole('link', { name: String(totalPages), exact: true })
      .click();
    await expect(table.locator('tbody tr')).toHaveCount(
      expected.slice((totalPages - 1) * 10).length
    );
    for (const item of expected.slice((totalPages - 1) * 10))
      await expect(table).toContainText(item.title);
  }
  expect(requests).toEqual(totalPages > 1 ? [0, totalPages - 1] : [0]);
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});

test('TC-ADM-NOTICE-002 실제 NEW 전체와 다른 페이지의 제목을 검색한다', async ({
  page,
  context,
}) => {
  const expected = await new NoticesApi(context).all();
  test.skip(
    !expected.length,
    '공지 데이터가 없어 검색 대상을 확인할 수 없습니다.'
  );
  await page.goto('/notices/general');
  await expect(
    page.getByRole('table').locator('tbody tr').first()
  ).toContainText(expected[0].title);
  await page.getByRole('combobox', { name: '구분', exact: true }).click();
  await page.getByRole('option', { name: 'NEW', exact: true }).click();
  await expect(page).toHaveURL(/kind=new/);
  const newCount = expected.filter(
    (item) => item.status === 'PUBLISHED' && item.isNew
  ).length;
  await expect(page.getByText(String(newCount), { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '검색 조건 초기화' }).click();
  await page.getByRole('combobox', { name: '게시글 검색 범위' }).click();
  await page.getByRole('option', { name: '제목', exact: true }).click();
  const keyword = expected.at(-1)!.title;
  await page.getByLabel('게시글 검색', { exact: true }).fill(keyword);
  expect(new URL(page.url()).searchParams.get('keyword')).toBeNull();
  await page.getByLabel('게시글 검색', { exact: true }).press('Enter');
  const matches = expected.filter((item) =>
    item.title.toLocaleLowerCase().includes(keyword.trim().toLocaleLowerCase())
  );
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(
    Math.min(10, matches.length)
  );
  await expect(page.getByRole('table')).toContainText(keyword);
  await expect(
    page.getByRole('link', { name: '1', exact: true })
  ).toHaveAttribute('aria-current', 'page');
});

test('TC-ADM-NOTICE-003 작성자는 서버 닉네임으로 검색하고 작성 화면으로 이동한다', async ({
  page,
  context,
}) => {
  const expected = await new NoticesApi(context).all();
  test.skip(
    !expected[0]?.adminNickname,
    '작성자 닉네임이 있는 공지가 필요합니다.'
  );
  await page.goto('/notices/general');
  const table = page.getByRole('table');
  await expect(table.locator('tbody tr').first()).toContainText(
    expected[0].title
  );
  await table
    .locator('tbody tr')
    .first()
    .getByRole('button', { name: expected[0].adminNickname, exact: true })
    .click();
  await page.getByRole('menuitem', { name: '회원 정보', exact: true }).click();
  const memberDialog = page.getByRole('dialog', {
    name: '회원 정보',
    exact: true,
  });
  await expect(memberDialog).toBeVisible();
  await expect(page).toHaveURL(/\/notices\/general$/);
  await expect(memberDialog).toContainText(expected[0].adminNickname);
  await memberDialog
    .getByRole('button', { name: '유저 상세 페이지로 이동', exact: true })
    .click();
  await expect(page).toHaveURL(/\/member\/info\/[^/?#]+$/);
  await expect(
    page.getByRole('heading', { name: '회원 정보', exact: true })
  ).toBeVisible();
  await page.goto('/notices/general');
  await table
    .locator('tbody tr')
    .first()
    .getByRole('button', { name: expected[0].adminNickname, exact: true })
    .click();
  await page
    .getByRole('menuitem', { name: '작성한 공지글', exact: true })
    .click();
  await expect(page.getByLabel('작성자 검색 (닉네임)')).toHaveValue(
    expected[0].adminNickname
  );
  expect(new URL(page.url()).searchParams.has('author')).toBe(false);
  await page
    .getByLabel('작성자 검색 (닉네임)')
    .fill('아직 적용하지 않은 작성자');
  await page
    .getByLabel('게시글 검색', { exact: true })
    .fill('아직 적용하지 않은 검색어');
  await table
    .getByRole('button', { name: expected[0].adminNickname, exact: true })
    .first()
    .click();
  await page
    .getByRole('menuitem', { name: '작성한 공지글', exact: true })
    .click();
  await expect(page.getByLabel('작성자 검색 (닉네임)')).toHaveValue(
    expected[0].adminNickname
  );
  await expect(page.getByLabel('게시글 검색', { exact: true })).toHaveValue('');
  await page.getByRole('link', { name: '공지사항 작성하기' }).click();
  await expect(
    page.getByRole('button', { name: '게시', exact: true })
  ).toBeEnabled();
  await expect(
    page.getByRole('button', { name: '임시저장', exact: true })
  ).toBeEnabled();
  await expect(
    page.getByRole('heading', { name: '공지사항 작성' })
  ).toBeVisible();
});

test('TC-ADM-NOTICE-010 데스크톱 컬럼을 스크롤 없이 표시하고 간편 예약 시간을 입력한다', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (
      request.method() !== 'GET' &&
      new URL(request.url()).pathname === '/v1/admin/notices'
    )
      writes.push(request.method());
  });
  await page.goto('/notices/general');
  await expect(page.getByRole('table')).toBeVisible();
  for (const width of [1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 1000 });
    const bounds = await page.getByRole('table').evaluate((table) => ({
      container: table.parentElement!.clientWidth,
      scroll: table.parentElement!.scrollWidth,
    }));
    expect(bounds.scroll).toBeLessThanOrEqual(bounds.container);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .getByRole('link', { name: '공지사항 작성하기', exact: true })
    .click();
  await page.getByRole('button', { name: '예약', exact: true }).click();
  await page
    .getByRole('combobox', { name: '예약 게시 일시 오전/오후', exact: true })
    .click();
  await page.getByRole('option', { name: '오후', exact: true }).click();
  await page
    .getByRole('combobox', { name: '예약 게시 일시 시', exact: true })
    .click();
  await expect(page.getByRole('option')).toHaveCount(12);
  await page.getByRole('option', { name: '12시', exact: true }).click();
  const minute = page.getByRole('combobox', {
    name: '예약 게시 일시 분',
    exact: true,
  });
  await minute.click();
  await expect(page.getByRole('option')).toHaveCount(12);
  await page.getByRole('option', { name: '5분', exact: true }).click();
  await expect(minute).toHaveValue('05');
  await minute.fill('59');
  await minute.press('Enter');
  await expect(minute).toHaveValue('59');
  for (const width of [1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 1000 });
    const bounds = await minute.evaluate((input: HTMLInputElement) => ({
      client: input.clientWidth,
      scroll: input.scrollWidth,
      groupClient: input.parentElement!.parentElement!.clientWidth,
      groupScroll: input.parentElement!.parentElement!.scrollWidth,
    }));
    expect(bounds.scroll, '두 자리 분 숫자를 가리지 않음').toBeLessThanOrEqual(
      bounds.client
    );
    expect(
      bounds.groupScroll,
      '시간 입력이 영역을 넘지 않음'
    ).toBeLessThanOrEqual(bounds.groupClient);
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('TC-ADM-NOTICE-008 날짜 범위와 정렬을 즉시 조합하고 날짜 해제 후에도 정렬을 유지한다', async ({
  page,
  context,
}) => {
  const items = await new NoticesApi(context).all();
  const dates = [
    ...new Set(items.map((item) => item.updatedAt.slice(0, 10))),
  ].sort();
  test.skip(dates.length < 2, '서로 다른 수정일의 공지 데이터가 필요합니다.');
  const startDate = dates[0];
  const endDate = dates.at(-2)!;
  const ranged = items.filter((item) => {
    const date = item.updatedAt.slice(0, 10);
    return date >= startDate && date <= endDate;
  });
  await page.goto(`/notices/general?startDate=${startDate}&endDate=${endDate}`);
  const count = page
    .getByRole('region', { name: '공지사항 목록', exact: true })
    .getByRole('status')
    .first();
  await expect(count).toHaveText(
    new RegExp(`^총\\s*${ranged.length.toLocaleString('ko-KR')}\\s*건$`)
  );
  const keyword = page.getByLabel('게시글 검색', { exact: true });
  await keyword.fill('아직 적용하지 않은 검색어');
  await page.getByRole('combobox', { name: '정렬', exact: true }).click();
  await page.getByRole('option', { name: '조회수순', exact: true }).click();
  await expect(page).toHaveURL(/sort=views/);
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({
    startDate,
    endDate,
    sort: 'views',
    page: '1',
  });
  await expect(count).toHaveText(
    new RegExp(`^총\\s*${ranged.length.toLocaleString('ko-KR')}\\s*건$`)
  );
  await expect(async () => {
    const ids = await page
      .getByRole('table')
      .locator('tbody tr td:first-child')
      .allTextContents();
    const rows = ids.map(
      (id) => ranged.find((item) => item.postId === Number(id))!
    );
    expect(rows).toHaveLength(Math.min(10, ranged.length));
    expect(rows.every(Boolean), '표시된 모든 공지가 날짜 범위에 포함').toBe(
      true
    );
    const priority = (item: (typeof items)[number]) =>
      item.status === 'PRIVATE'
        ? 5
        : item.status === 'DRAFT'
          ? 2
          : item.status === 'SCHEDULED'
            ? 3
            : item.isNew
              ? 0
              : item.isPinned
                ? 1
                : 4;
    for (let index = 1; index < rows.length; index++) {
      expect(priority(rows[index - 1])).toBeLessThanOrEqual(
        priority(rows[index])
      );
      if (priority(rows[index - 1]) === priority(rows[index]))
        expect(rows[index - 1].viewCount).toBeGreaterThanOrEqual(
          rows[index].viewCount
        );
    }
  }).toPass({ timeout: 5000 });
  await page.getByRole('button', { name: '수정 종료일', exact: true }).click();
  await page
    .getByRole('button', { name: '날짜 선택 해제', exact: true })
    .click();
  await expect(count).toHaveText(
    new RegExp(`^총\\s*${items.length.toLocaleString('ko-KR')}\\s*건$`)
  );
  const params = new URL(page.url()).searchParams;
  expect(params.get('startDate')).toBe(startDate);
  expect(params.get('endDate')).toBeNull();
  expect(params.get('sort')).toBe('views');
  expect(params.get('keyword')).toBeNull();
  await expect(keyword).toHaveValue('아직 적용하지 않은 검색어');
});
