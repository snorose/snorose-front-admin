import type { Request, Response } from '@playwright/test';

import type { FaqPage } from '../../../src/domains/Faqs/types';
import { formatDateTimeToMinutes } from '../../../src/shared/utils/date-time-formatter';
import { expect, test } from './faqs.fixture';

test.describe('FAQ 실제 API read QA', () => {
  test('[TC-ADM-FAQ-016] 검색어 입력 없이 카테고리를 즉시 적용·복원·초기화한다', async ({
    page,
    faqPage,
    faqApi,
  }) => {
    await expectSuccess(await faqPage.goto());
    const all = (await faqApi.all()).map(({ faq }) => faq);
    const first = all.find((faq) => faq.faqCategory);
    test.skip(!first, '분류가 있는 FAQ가 1건 이상 필요합니다.');
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(
      page.getByRole('combobox', { name: '게시글 검색 범위', exact: true })
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: '검색', exact: true })
    ).toHaveCount(0);
    const category = page.getByRole('combobox', {
      name: '카테고리',
      exact: true,
    });
    await expect(category).toBeEnabled();
    await category.click();
    const categoryResponse = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        response.request().method() === 'GET' &&
        url.pathname === '/v1/admin/support/faq' &&
        url.searchParams.get('category') === first!.faqCategory &&
        url.searchParams.get('page') === '0'
      );
    });
    await page
      .getByRole('option', { name: first!.faqCategory, exact: true })
      .click();
    const filtered = await expectSuccess(await categoryResponse);
    const expected = all.filter(
      (faq) => faq.faqCategory === first!.faqCategory
    );
    expect(filtered.totalCount).toBe(expected.length);
    await expect(faqPage.rows).toHaveCount(Math.min(expected.length, 10));
    await expect(page.getByRole('status')).toHaveText(
      new RegExp(`총\\s*${expected.length}\\s*건`)
    );
    await page.goto(
      `/report/faq?${new URLSearchParams({ keyword: '__ignored_keyword__', scope: 'title', category: first!.faqCategory })}`
    );
    await expect(faqPage.rows).toHaveCount(Math.min(expected.length, 10));
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(category).toHaveText(first!.faqCategory);
    await page.reload();
    await expect(faqPage.rows).toHaveCount(Math.min(expected.length, 10));
    await page
      .getByRole('button', { name: '카테고리 필터 초기화', exact: true })
      .click();
    await expect(category).toHaveText('전체');
    await expect(faqPage.rows).toHaveCount(Math.min(all.length, 10));
  });

  test('[TC-ADM-FAQ-001] 공통 표의 제목·작성자·날짜와 전체 건수가 실제 API와 일치한다', async ({
    page,
    faqPage,
    faqApi,
  }) => {
    await page.goto('/report/inquiry');
    const response = faqPage.response('GET', { page: 0 });
    await page.getByRole('link', { name: 'FAQ 관리', exact: true }).click();
    await expectSuccess(await response);
    const all = await faqApi.all();
    for (const name of [
      'ID',
      '분류',
      '제목',
      '작성자',
      '작성 일시',
      '수정 일시',
    ])
      await expect(
        faqPage.table.getByRole('columnheader', { name, exact: true })
      ).toBeVisible();
    await expect(faqPage.rows).toHaveCount(Math.min(all.length, 10));
    for (const [index, { faq }] of all.slice(0, 10).entries()) {
      const cells = faqPage.rows.nth(index).getByRole('cell');
      await expect(cells.nth(0)).toHaveText(String(faq.faqId));
      await expect(cells.nth(1)).toHaveText(faq.faqCategory || '미분류');
      await expect(cells.nth(2)).toHaveText(faq.question);
      await expect(cells.nth(3)).toHaveText(faq.writer || '-');
      await expect(cells.nth(4)).toHaveText(
        formatDateTimeToMinutes(faq.createdAt)
      );
      await expect(cells.nth(5)).toHaveText(
        formatDateTimeToMinutes(faq.updatedAt)
      );
    }
    await expect(page.getByRole('status')).toHaveText(
      new RegExp(`총\\s*${all.length}\\s*건`)
    );
  });

  test('[TC-ADM-FAQ-002] 공통 번호형 페이지네이션으로 10개씩 이동한다', async ({
    page,
    faqPage,
    faqApi,
  }) => {
    await expectSuccess(await faqPage.goto());
    const all = await faqApi.all();
    if (all.length <= 10) {
      await expect(
        faqPage.pagination.getByRole('link', { name: '2', exact: true })
      ).toHaveCount(0);
      return;
    }
    await faqPage.pagination
      .getByRole('link', { name: '2', exact: true })
      .click();
    await expect(page).toHaveURL(/page=2/);
    await expect(faqPage.rows).toHaveCount(Math.min(10, all.length - 10));
    for (const [index, { faq }] of all.slice(10, 20).entries())
      await expect(
        faqPage.rows.nth(index).getByRole('cell').first()
      ).toHaveText(String(faq.faqId));
    await faqPage.pagination
      .getByRole('link', { name: '1', exact: true })
      .click();
    await expect(page).toHaveURL(/page=1/);
    await expect(faqPage.rows.first().getByRole('cell').first()).toHaveText(
      String(all[0].faq.faqId)
    );
  });

  for (const [index, missing] of ['분류', '제목', '내용'].entries()) {
    test(`[TC-ADM-FAQ-00${index + 3}] ${missing} 누락 시 작성 요청을 보내지 않는다`, async ({
      page,
      faqPage,
    }) => {
      await expectSuccess(await faqPage.goto());
      const writes: Request[] = [];
      page.on('request', (request) => {
        if (isFaqWrite(request)) writes.push(request);
      });
      await faqPage.openCreate();
      await faqPage.fill({
        category: missing === '분류' ? '' : '가입 · 인증',
        question: missing === '제목' ? '' : '필수 입력 확인',
        answer: missing === '내용' ? '' : '저장하지 않는 내용',
      });
      await faqPage.editor
        .getByRole('button', { name: 'FAQ 등록', exact: true })
        .click();
      if (missing === '분류')
        await expect(faqPage.editor.getByRole('alert')).toHaveText(
          '분류, 제목, 내용을 모두 입력해 주세요.'
        );
      else {
        const field = faqPage.editor.getByLabel(new RegExp(`^${missing}`));
        await expect(field).toBeFocused();
        expect(
          await field.evaluate(
            (element) =>
              (element as HTMLInputElement | HTMLTextAreaElement).validity
                .valueMissing
          )
        ).toBe(true);
      }
      expect(writes).toHaveLength(0);
    });
  }

  test('[TC-ADM-FAQ-006] 공백만 입력하면 안내를 표시하고 요청을 보내지 않는다', async ({
    page,
    faqPage,
  }) => {
    await expectSuccess(await faqPage.goto());
    const writes: Request[] = [];
    page.on('request', (request) => {
      if (isFaqWrite(request)) writes.push(request);
    });
    await faqPage.openCreate();
    await faqPage.fill({ category: '가입 · 인증', question: ' ', answer: ' ' });
    await faqPage.editor
      .getByRole('button', { name: 'FAQ 등록', exact: true })
      .click();
    await expect(faqPage.editor.getByRole('alert')).toHaveText(
      '분류, 제목, 내용을 모두 입력해 주세요.'
    );
    expect(writes).toHaveLength(0);
  });

  test('[TC-ADM-FAQ-007] 취소 확인에서 계속 작성하면 내용을 유지하고 작성 취소하면 닫힌다', async ({
    page,
    faqPage,
  }) => {
    await expectSuccess(await faqPage.goto());
    const writes: Request[] = [];
    page.on('request', (request) => {
      if (isFaqWrite(request)) writes.push(request);
    });
    await faqPage.openCreate();
    await faqPage.fill({
      category: '가입 · 인증',
      question: '취소 확인',
      answer: '첫 줄\n\nhttps://example.com/help',
    });
    await faqPage.editor
      .getByRole('button', { name: '취소', exact: true })
      .click();
    const confirm = page.getByRole('dialog', {
      name: '작성을 취소하시겠습니까?',
      exact: true,
    });
    await confirm
      .getByRole('button', { name: '계속 작성', exact: true })
      .click();
    await expect(faqPage.editor.getByLabel(/^내용/)).toHaveValue(
      '첫 줄\n\nhttps://example.com/help'
    );
    await faqPage.editor
      .getByRole('button', { name: '취소', exact: true })
      .click();
    await confirm
      .getByRole('button', { name: '작성 취소', exact: true })
      .click();
    await expect(faqPage.editor).not.toBeVisible();
    expect(writes).toHaveLength(0);
  });

  test('[TC-ADM-FAQ-008] 잘못된 페이지를 보정하고 새로고침으로 현재 페이지를 재조회한다', async ({
    page,
    faqPage,
    faqApi,
  }) => {
    const response = faqPage.response('GET', { page: 0 });
    await page.goto('/report/faq?page=-5');
    await expectSuccess(await response);
    await expect(page).toHaveURL(/page=1/);
    const refreshed = faqPage.response('GET', { page: 0 });
    await page.getByRole('button', { name: '새로고침', exact: true }).click();
    await expectSuccess(await refreshed);
    const all = await faqApi.all();
    await expect(page.getByRole('status')).toHaveText(
      new RegExp(`총\\s*${all.length}\\s*건`)
    );
  });

  test('[TC-ADM-FAQ-010] 작성자 ID가 있으면 공통 회원 메뉴를 표시하고 없으면 이름만 표시한다', async ({
    page,
    faqPage,
    faqApi,
  }) => {
    const displayed = await expectSuccess(await faqPage.goto());
    const all = await faqApi.all();
    for (const [index, { faq }] of all.slice(0, 10).entries()) {
      const writerCell = faqPage.rows.nth(index).getByRole('cell').nth(3);
      await expect(writerCell).toHaveText(
        faq.writer?.trim() ? faq.writer : '-'
      );
      await expect(writerCell.getByRole('button')).toHaveCount(
        faq.encryptedUserId?.trim() ? 1 : 0
      );
      await expect(writerCell.getByRole('link')).toHaveCount(0);
    }
    const author = displayed.data.find((faq) => faq.encryptedUserId?.trim());
    if (author) {
      const row = faqPage.row(author.faqId);
      await row.getByRole('cell').nth(3).getByRole('button').click();
      const memberResponse = page.waitForResponse(
        (response) =>
          response.request().method() === 'GET' &&
          new URL(response.url()).pathname.startsWith('/v1/admin/users/')
      );
      await page
        .getByRole('menuitem', { name: '회원 정보', exact: true })
        .click();
      const response = await memberResponse;
      expect(new URL(response.url()).pathname).toBe(
        new URL(`/v1/admin/users/${author.encryptedUserId}`, response.url())
          .pathname
      );
      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body.isSuccess).toBe(true);
      await expect(
        page.getByRole('dialog', { name: '회원 정보', exact: true })
      ).toBeVisible();
      await expect(
        page.getByRole('menuitem', { name: '수정', exact: true })
      ).toHaveCount(0);
    }
  });

  test('[TC-ADM-FAQ-011] 더보기 메뉴와 별도로 행 바로 아래에 내용을 펼치고 접는다', async ({
    page,
    faqPage,
    faqApi,
  }) => {
    await expectSuccess(await faqPage.goto());
    const first = (await faqApi.all())[0]?.faq;
    test.skip(!first, 'FAQ가 1건 이상 필요합니다.');
    const row = faqPage.row(first!.faqId);
    await row
      .getByRole('button', { name: `${first!.question} 더보기`, exact: true })
      .click();
    await expect(page.getByRole('menuitem', { name: '수정' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: '삭제' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(faqPage.detail).toHaveCount(0);
    await faqPage.select(first!);
    await expect(faqPage.detail).toBeVisible();
    await expect(
      row
        .locator('xpath=following-sibling::tr[1]')
        .getByRole('region', { name: 'FAQ 내용', exact: true })
    ).toBeVisible();
    await expect(
      faqPage.detail.getByRole('region', { name: '내용', exact: true })
    ).toHaveText(first!.answer);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await row
      .getByRole('button', { name: first!.question, exact: true })
      .click();
    await expect(faqPage.detail).toHaveCount(0);
  });
  test('[TC-ADM-FAQ-013] 작성 중 뒤로 가기를 확인하고 입력 보존 또는 이탈을 선택한다', async ({
    page,
    faqPage,
  }) => {
    await page.goto('/member/info');
    await page.getByRole('link', { name: 'FAQ 관리', exact: true }).click();
    const writes: Request[] = [];
    page.on('request', (request) => {
      if (isFaqWrite(request)) writes.push(request);
    });
    await faqPage.openCreate();
    await faqPage.editor
      .getByRole('textbox', { name: /^제목/ })
      .fill('E2E 저장하지 않은 제목');
    await page.goBack();
    const confirmation = page.getByRole('dialog', {
      name: '작성을 취소하시겠습니까?',
      exact: true,
    });
    await expect(confirmation).toBeVisible();
    await expect(page).toHaveURL(/\/report\/faq$/);
    await confirmation
      .getByRole('button', { name: '계속 작성', exact: true })
      .click();
    await expect(
      faqPage.editor.getByRole('textbox', { name: /^제목/ })
    ).toHaveValue('E2E 저장하지 않은 제목');
    await page.goBack();
    await confirmation
      .getByRole('button', { name: '작성 취소', exact: true })
      .click();
    await expect(page).toHaveURL(/\/member\/info$/);
    await expect(faqPage.editor).toHaveCount(0);
    expect(writes).toHaveLength(0);
  });
});
function isFaqWrite(request: Request) {
  return (
    /^\/v1\/admin\/support\/faq(?:\/\d+)?$/.test(
      new URL(request.url()).pathname
    ) && ['POST', 'PATCH', 'DELETE'].includes(request.method())
  );
}
async function expectSuccess(response: Response): Promise<FaqPage> {
  expect(response.status(), `${response.request().method()} API 상태`).toBe(
    200
  );
  const body = await response.json();
  expect(body.isSuccess).toBe(true);
  return body.result as FaqPage;
}

test('[TC-ADM-FAQ-015] 작성·수정에서 기존 카테고리만 선택할 수 있고 신규 추가 UI는 없다', async ({
  page,
  faqPage,
  faqApi,
}) => {
  const existing = (await faqApi.all())[0]?.faq;
  test.skip(!existing, '수정 화면을 확인할 기존 FAQ가 필요합니다.');
  await faqPage.goto();
  await faqPage.openCreate();
  await faqPage.editor.getByRole('combobox', { name: /^분류/ }).click();
  await expect(
    page.getByRole('option', { name: '신규 카테고리 추가', exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('option', { name: '가입 · 인증', exact: true })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await faqPage.editor
    .getByRole('button', { name: '취소', exact: true })
    .click();
  await faqPage.openEdit(existing!);
  const select = faqPage.editor.getByRole('combobox', { name: /^분류/ });
  await expect(select).toHaveText(existing!.faqCategory);
  await select.click();
  await expect(
    page.getByRole('option', { name: '신규 카테고리 추가', exact: true })
  ).toHaveCount(0);
  await page
    .getByRole('option', { name: existing!.faqCategory, exact: true })
    .click();
  await expect(
    faqPage.editor.getByRole('group', { name: '새로 추가한 카테고리' })
  ).toHaveCount(0);
});
