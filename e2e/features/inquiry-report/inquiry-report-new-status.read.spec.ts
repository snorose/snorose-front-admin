import type { Page, Response } from '@playwright/test';

import type {
  AdminInquiryNewStatusResult,
  BaseResponse,
} from '../../../src/shared/types';
import { expect, test } from './inquiry-report.fixture';

const newStatusPath = '/v1/admin/inquiries/new-status';

function isNewStatusResponse(response: Response) {
  return (
    response.request().method() === 'GET' &&
    new URL(response.url()).pathname === newStatusPath
  );
}

async function expectBadgeMatchesResponse(page: Page, response: Response) {
  const body =
    (await response.json()) as BaseResponse<AdminInquiryNewStatusResult>;
  await test.info().attach('new-status-api-response', {
    body: JSON.stringify({
      status: response.status(),
      isSuccess: body.isSuccess,
      code: body.code,
      message: body.message,
      newCount: body.result?.newCount,
    }),
    contentType: 'application/json',
  });
  expect(response.status(), '신규 미답변 개수 API 상태').toBe(200);
  expect(body.isSuccess).toBe(true);
  const count = body.result.newCount;
  expect(Number.isSafeInteger(count)).toBe(true);
  expect(count).toBeGreaterThanOrEqual(0);

  const menu = page.getByRole('link', { name: /^문의 및 신고(?:\s|$)/ });
  const badge = menu.locator('[data-slot="badge"]');
  if (count === 0) {
    await expect(badge).toHaveCount(0);
  } else {
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText(count > 99 ? '99+' : String(count));
    await expect(badge).toHaveAttribute(
      'aria-label',
      `최근 24시간 내 답변 전 문의 및 신고 ${count}건`
    );
    const appearance = await badge.evaluate((node) => {
      const style = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      return {
        width: box.width,
        height: box.height,
        radius: parseFloat(style.borderTopLeftRadius),
        color: style.color,
        background: style.backgroundColor,
        destructive: getComputedStyle(document.documentElement)
          .getPropertyValue('--destructive')
          .trim(),
      };
    });
    expect(appearance.width).toBe(appearance.height);
    expect(appearance.radius).toBeGreaterThanOrEqual(appearance.width / 2);
    expect(appearance.color).toBe('rgb(255, 255, 255)');
    expect(appearance.background).toBe(appearance.destructive);
  }
  return count;
}

test('[TC-ADM-IR-030] 실제 신규 미답변 개수와 사이드바 배지가 일치하고 메뉴 이동이 동작한다', async ({
  page,
}) => {
  const responsePromise = page.waitForResponse(isNewStatusResponse);
  await page.goto('/member/info');
  const count = await expectBadgeMatchesResponse(page, await responsePromise);
  await page.getByRole('link', { name: /^문의 및 신고(?:\s|$)/ }).click();
  await expect(page).toHaveURL(/\/report\/inquiry$/);
  await expect(
    page.getByRole('heading', { name: '문의 및 신고', exact: true })
  ).toBeVisible();
  await test.info().attach('new-status-api-result', {
    body: JSON.stringify({ status: 200, newCount: count }),
    contentType: 'application/json',
  });
  await test.info().attach('new-status-sidebar', {
    body: await page.locator('[data-slot="sidebar-inner"]').screenshot(),
    contentType: 'image/png',
  });
});

test('[TC-ADM-IR-031] 활성 화면에서 1분마다 개수 API만 한 번 재조회한다', async ({
  page,
}) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
  let countRequests = 0;
  let listRequests = 0;
  page.on('request', (request) => {
    if (request.method() !== 'GET') return;
    const path = new URL(request.url()).pathname;
    if (path === newStatusPath) countRequests += 1;
    if (path === '/v1/admin/inquiries') listRequests += 1;
  });
  const firstResponse = page.waitForResponse(isNewStatusResponse);
  await page.goto('/member/info');
  await expectBadgeMatchesResponse(page, await firstResponse);
  expect(countRequests).toBe(1);
  expect(listRequests).toBe(0);

  await page.clock.runFor(59_000);
  expect(countRequests).toBe(1);
  const nextResponse = page.waitForResponse(isNewStatusResponse);
  await page.clock.runFor(1_000);
  await expectBadgeMatchesResponse(page, await nextResponse);
  expect(countRequests).toBe(2);
  expect(listRequests).toBe(0);
});
