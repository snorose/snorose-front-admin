/**
 * 실제 dev 데이터로 목록·필터·상세·댓글 표시·레이아웃 TC 20개를 검증합니다.
 * 서버 데이터를 변경하지 않는 조회 시나리오만 포함합니다.
 */
import type {
  InquiryComment,
  InquiryDetail,
  InquiryListItem,
  InquiryStatus,
  InquirySubGroup,
} from '../../../src/shared/types';
import { getE2EAdminCredentials } from '../../shared/e2e-env';
import {
  type LocatedInquiry,
  type RealInquiryFixture,
  expect,
  flattenComments,
  test,
} from './inquiry-report.fixture';
import { InquiryReportPage } from './inquiry-report.page';

const REQUIRED_COLUMNS = [
  '게시글 ID',
  '유형',
  '카테고리',
  '작성자 아이디',
  '답변여부',
  '제목',
  '작성 일시',
  '담당자',
];

const GROUP_LABEL = { INQUIRY: '문의', REPORT: '신고', ETC: '기타' } as const;
const SUBGROUP_LABEL: Record<InquirySubGroup, string> = {
  EXAM_REVIEW_INQUIRY: '족보 관련 문의',
  EVENT_INQUIRY: '이벤트 관련 문의',
  NOTICE_INQUIRY: '공지 관련 문의',
  ETC_INQUIRY: '기타',
  POST_REPORT: '게시글 신고',
  EXAM_REVIEW_REPORT: '족보 신고',
  COMMENT_REPORT: '댓글 신고',
  USER_REPORT: '이용자 신고',
};
const STATUS_LABEL: Record<InquiryStatus, string> = {
  PENDING: '답변 전',
  COMPLETED: '답변 완료',
  HOLD: '보류',
  WITHDRAWN: '이용자 철회',
};
const EXAM_REVIEW_BOARD_ID = 32;

test.describe('문의 및 신고 실제 API read QA', () => {
  test.beforeEach(async ({ inquiryReport }) => {
    await inquiryReport.goto();
    await expect(inquiryReport.table).toBeVisible();
  });

  test('[TC-ADM-IR-001] 사이드바에서 문의 및 신고 목록에 진입한다', async ({
    page,
    inquiryReport,
  }) => {
    await inquiryReport.enterFromSidebar();
    await expect(page).toHaveURL(/\/report\/inquiry$/);
    await expect(
      page.getByRole('heading', { level: 1, name: '문의 및 신고' })
    ).toBeVisible();
    await expect(inquiryReport.table).toBeVisible();
  });

  test('[TC-ADM-IR-002] 실제 목록의 필수 정보를 표시한다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const first = requireValue(
      (await realInquiry.getAllInquiries())[0],
      '문의 및 신고 데이터가 1건 이상 필요합니다.'
    );

    for (const column of REQUIRED_COLUMNS) {
      await expect(
        inquiryReport.table.getByRole('columnheader', {
          name: column,
          exact: true,
        })
      ).toBeVisible();
    }
    const row = inquiryReport.dataRows.first();
    await expect(row.getByRole('cell').nth(0)).toHaveText(String(first.postId));
    await expect(row).toContainText(GROUP_LABEL[first.group]);
    await expect(row).toContainText(SUBGROUP_LABEL[first.subGroup]);
    await expect(row).toContainText(STATUS_LABEL[first.status]);
    await expect(row).toContainText(first.title);
    const listUrl = page.url();
    const copyButton = row.getByRole('button', {
      name: '게시글 ID 복사',
      exact: true,
    });
    await copyButton.click();
    await expect(copyButton).toHaveAttribute('title', '복사됨');
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(String(first.postId));
    await expect(page).toHaveURL(listUrl);
    await expect(
      page.getByRole('button', { name: '문의·신고 상세 닫기', exact: true })
    ).toHaveCount(0);
  });

  test('[TC-ADM-IR-003] 유형·카테고리·탈퇴 사용자를 공통 배지로 표시한다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    const inquiries = await realInquiry.getAllInquiries();
    const inquiry = requireValue(
      inquiries.find((item) => item.group === 'INQUIRY'),
      '문의 데이터가 필요합니다.'
    );
    const report = requireValue(
      inquiries.find((item) => item.group === 'REPORT'),
      '신고 데이터가 필요합니다.'
    );
    const withdrawn = requireValue(
      inquiries.find(isWithdrawnListItem),
      '탈퇴 작성자 데이터가 필요합니다.'
    );

    const inquiryRow = await rowForItem(inquiryReport, realInquiry, inquiry);
    await expect(inquiryRow.getByText('문의', { exact: true })).toHaveClass(
      /bg-blue-50/
    );
    await expect(
      inquiryRow.getByText(SUBGROUP_LABEL[inquiry.subGroup], { exact: true })
    ).toHaveClass(/bg-blue-50/);

    const reportRow = await rowForItem(inquiryReport, realInquiry, report);
    await expect(reportRow.getByText('신고', { exact: true })).toHaveClass(
      /bg-rose-50/
    );
    await expect(
      reportRow.getByText(SUBGROUP_LABEL[report.subGroup], { exact: true })
    ).toHaveClass(/bg-rose-50/);

    const withdrawnRow = await rowForItem(
      inquiryReport,
      realInquiry,
      withdrawn
    );
    await expect(withdrawnRow.getByText('탈퇴', { exact: true })).toHaveClass(
      /bg-slate-50/
    );
  });

  test('[TC-ADM-IR-004] 문의·신고 분류 필터와 1페이지 이동을 확인한다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const inquiries = await realInquiry.getAllInquiries();
    await inquiryReport.goto(2);
    await inquiryReport.selectFilter(0, '문의');
    await expect(page).toHaveURL(/page=1/);
    await expect(inquiryReport.dataRows).toHaveCount(
      Math.min(10, inquiries.filter((item) => item.group === 'INQUIRY').length)
    );
    await expect(
      inquiryReport.table.getByText('신고', { exact: true })
    ).toHaveCount(0);

    await inquiryReport.selectFilter(0, '신고');
    await expect(inquiryReport.dataRows).toHaveCount(
      Math.min(10, inquiries.filter((item) => item.group === 'REPORT').length)
    );
    await expect(
      inquiryReport.table.getByText('문의', { exact: true })
    ).toHaveCount(0);
  });

  test('[TC-ADM-IR-005] 분류별 중분류를 일반 텍스트로 필터링한다', async ({
    page,
    inquiryReport,
    realInquiry,
    inquiryReportApi,
  }) => {
    const inquiries = await realInquiry.getAllInquiries();
    const inquirySubGroup = requireValue(
      inquiries.find((item) => item.group === 'INQUIRY')?.subGroup,
      '문의 중분류 데이터가 필요합니다.'
    );
    const reportSubGroup = requireValue(
      inquiries.find((item) => item.group === 'REPORT')?.subGroup,
      '신고 중분류 데이터가 필요합니다.'
    );

    await inquiryReport.selectFilter(0, '문의');
    await inquiryReport.filterTriggers.nth(1).click();
    const inquiryOption = page.getByRole('option', {
      name: SUBGROUP_LABEL[inquirySubGroup],
    });
    await expect(inquiryOption.locator('[data-slot="badge"]')).toHaveCount(0);
    await inquiryOption.click();
    const inquiryResult = await inquiryReportApi.getInquiries({
      page: 0,
      group: 'INQUIRY',
      subGroup: inquirySubGroup,
    });
    await expect(inquiryReport.dataRows).toHaveCount(inquiryResult.data.length);

    await inquiryReport.selectFilter(1, '기타');
    const otherResult = await inquiryReportApi.getInquiries({
      page: 0,
      group: 'INQUIRY',
      subGroup: 'ETC_INQUIRY',
    });
    const otherInquiries = otherResult.data;
    await expect(inquiryReport.dataRows).toHaveCount(
      Math.min(10, otherInquiries.length)
    );
    for (const item of otherInquiries.slice(0, 10)) {
      const row = inquiryReport.dataRows.filter({
        has: page
          .locator('td:first-child')
          .getByText(String(item.postId), { exact: true }),
      });
      await expect(
        row.getByRole('button', {
          name: '게시글 ID 복사',
          exact: true,
        })
      ).toBeVisible();
    }

    await inquiryReport.selectFilter(0, '신고');
    await expect(inquiryReport.filterTriggers.nth(1)).toContainText(
      '카테고리 전체'
    );
    await inquiryReport.selectFilter(1, SUBGROUP_LABEL[reportSubGroup]);
    const reportResult = await inquiryReportApi.getInquiries({
      page: 0,
      group: 'REPORT',
      subGroup: reportSubGroup,
    });
    await expect(inquiryReport.dataRows).toHaveCount(reportResult.data.length);
  });

  test('[TC-ADM-IR-006] 대분류 변경과 X 버튼으로 필터를 초기화한다', async ({
    inquiryReport,
  }) => {
    await inquiryReport.selectFilter(0, '문의');
    await inquiryReport.selectFilter(1, '이벤트 관련 문의');
    await inquiryReport.selectFilter(0, '신고');
    await expect(inquiryReport.filterTriggers.nth(1)).toContainText(
      '카테고리 전체'
    );

    await inquiryReport.selectFilter(1, '게시글 신고');
    await inquiryReport.selectFilter(2, '답변 완료');
    await inquiryReport.clearFilter(2);
    await expect(inquiryReport.filterTriggers.nth(2)).toContainText(
      '답변 전체'
    );
    await inquiryReport.clearFilter(1);
    await expect(inquiryReport.filterTriggers.nth(1)).toContainText(
      '카테고리 전체'
    );
    await inquiryReport.clearFilter(0);
    await expect(inquiryReport.filterTriggers.nth(0)).toContainText(
      '유형 전체'
    );
    await expect(inquiryReport.filterTriggers.nth(1)).toBeDisabled();
  });

  test('[TC-ADM-IR-007] 답변 전·답변 완료·보류·이용자 철회 필터를 즉시 적용한다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    const inquiries = await realInquiry.getAllInquiries();
    for (const status of [
      'PENDING',
      'COMPLETED',
      'HOLD',
      'WITHDRAWN',
    ] as const) {
      await inquiryReport.selectFilter(2, STATUS_LABEL[status]);
      await expect(inquiryReport.dataRows).toHaveCount(
        Math.min(10, inquiries.filter((item) => item.status === status).length)
      );
      for (const otherStatus of [
        'PENDING',
        'COMPLETED',
        'HOLD',
        'WITHDRAWN',
      ] as const) {
        if (otherStatus === status) continue;
        await expect(
          inquiryReport.table.getByText(STATUS_LABEL[otherStatus], {
            exact: true,
          })
        ).toHaveCount(0);
      }
    }
  });

  test('[TC-ADM-IR-008] 복합 필터와 빈 결과를 확인한다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const inquiries = await realInquiry.getAllInquiries();
    const report = requireValue(
      inquiries.find((item) => item.group === 'REPORT'),
      '복합 필터를 확인할 신고 데이터가 필요합니다.'
    );

    await inquiryReport.selectFilter(0, '신고');
    await inquiryReport.selectFilter(1, SUBGROUP_LABEL[report.subGroup]);
    await inquiryReport.selectFilter(2, STATUS_LABEL[report.status]);
    await expect(inquiryReport.dataRows.first()).toContainText(
      String(report.postId)
    );

    const form = page.getByRole('form', { name: '문의 및 신고 검색' });
    const input = form.getByLabel('통합 검색');
    await input.fill(`E2E-empty-result-${Date.now()}`);
    await form.getByRole('button', { name: '검색', exact: true }).click();
    await expect(
      page.getByText('필터 조건에 해당하는 항목이 없습니다.')
    ).toBeVisible();
    await expect(inquiryReport.dataRows).toHaveCount(0);

    await input.fill('');
    await input.press('Enter');
    await expect(inquiryReport.dataRows.first()).toContainText(
      String(report.postId)
    );
  });

  test('[TC-ADM-IR-009] 10건 단위 페이지네이션을 확인한다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const inquiries = await realInquiry.getAllInquiries();
    test.skip(inquiries.length < 11, '페이지네이션 확인용 데이터 11건 필요');
    await expect(inquiryReport.dataRows).toHaveCount(10);
    const requestedPages: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (request.method() === 'GET' && url.pathname === '/v1/admin/inquiries')
        requestedPages.push(url.searchParams.get('page') ?? '');
    });
    const responsePromise = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        response.request().method() === 'GET' &&
        url.pathname === '/v1/admin/inquiries' &&
        url.searchParams.get('page') === '1'
      );
    });
    await page
      .getByRole('navigation', { name: '페이지네이션' })
      .getByRole('link', { name: '2', exact: true })
      .click();
    expect((await responsePromise).status()).toBe(200);
    await expect(page).toHaveURL(/page=2/);
    await expect(inquiryReport.dataRows).toHaveCount(
      Math.min(10, inquiries.length - 10)
    );
    await expect(inquiryReport.rowAt(0).getByRole('cell').nth(0)).toHaveText(
      String(inquiries[10].postId)
    );
    expect(requestedPages).toEqual(['1']);
  });

  test('[TC-ADM-IR-010] 행 선택과 상세 필수 정보를 확인한다', async ({
    browser,
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const detailCase = await findDetailCase(realInquiry, () => true);
    const panel = await openDetailCase(inquiryReport, detailCase);
    await expect(panel).toContainText(detailCase.detail.title);
    for (const label of [
      '유형',
      '카테고리',
      '작성자',
      '작성일',
      '댓글',
      '내용',
    ]) {
      await expect(panel).toContainText(label);
    }
    await expect(inquiryReport.rowAt(detailCase.rowIndex)).toHaveClass(
      /bg-blue-50/
    );
    const detailUrl = page.url();
    expect(new URL(detailUrl).searchParams.get('postId')).toBe(
      String(detailCase.item.postId)
    );

    await page.reload();
    await expect(inquiryReport.detailPanel).toContainText(
      detailCase.detail.title
    );

    const sharedPage = await page.context().newPage();
    const mixedUrl = new URL(detailUrl);
    mixedUrl.searchParams.set('inquiryId', String(detailCase.item.postId + 1));
    await sharedPage.goto(mixedUrl.toString());
    await expect(sharedPage).toHaveURL(detailUrl);
    await expect(
      sharedPage.getByRole('button', {
        name: '문의·신고 상세 닫기',
        exact: true,
      })
    ).toBeVisible();
    await expect(
      new InquiryReportPage(sharedPage).detailPanel.getByTitle(
        detailCase.detail.title,
        { exact: true }
      )
    ).toBeVisible();
    await sharedPage.close();

    const loggedOutContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    try {
      const loginPage = await loggedOutContext.newPage();
      await loginPage.goto(detailUrl);
      await expect(loginPage).toHaveURL(new URL('/', detailUrl).toString());
      await loginPage.reload();
      const { loginId, password } = getE2EAdminCredentials();
      await loginPage.getByPlaceholder('스노로즈 아이디').fill(loginId);
      await loginPage.getByPlaceholder('스노로즈 비밀번호').fill(password);
      await loginPage
        .getByRole('button', { name: '로그인', exact: true })
        .click();
      await expect(loginPage).toHaveURL(detailUrl);
      await expect(
        loginPage.getByRole('button', {
          name: '문의·신고 상세 닫기',
          exact: true,
        })
      ).toBeVisible();
      await expect(
        new InquiryReportPage(loginPage).detailPanel.getByTitle(
          detailCase.detail.title,
          { exact: true }
        )
      ).toBeVisible();
    } finally {
      await loggedOutContext.close();
    }
  });

  test('[TC-ADM-IR-011] 수정된 글에 수정됨 칩과 수정일을 표시한다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    const detailCase = await findDetailCase(
      realInquiry,
      (item, detail) => item.isEdited && detail.isEdited
    );
    const panel = await openDetailCase(inquiryReport, detailCase);
    await expect(panel.getByText('수정됨', { exact: true })).toHaveClass(
      /bg-slate-50/
    );
    await expect(panel).toContainText('수정일');
  });

  test('[TC-ADM-IR-012] 신고 사유와 대상을 표시한다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    const detailCase = await fixedDetailCase(
      realInquiry,
      realInquiry.qa.reportId,
      'REPORT'
    );
    const panel = await openDetailCase(inquiryReport, detailCase);
    await expect(panel).toContainText('신고 사유');
    await expect(panel).toContainText('신고 대상');
    await expect(panel.getByText('신고', { exact: true })).toHaveClass(
      /bg-rose-50/
    );
  });

  test('[TC-ADM-IR-013] 작성자 회원 메뉴와 탈퇴 작성자를 구분한다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const normalCase = await findDetailCase(
      realInquiry,
      (item, detail) =>
        !isWithdrawnListItem(item) &&
        !detail.isWriterWithdrawn &&
        !!detail.encryptedUserId?.trim()
    );
    let panel = await openDetailCase(inquiryReport, normalCase);
    await panel
      .getByRole('button', { name: normalCase.detail.userLoginId, exact: true })
      .click();
    await expect(
      page.getByRole('menuitem', { name: '회원 정보' })
    ).toBeVisible();
    await page.keyboard.press('Escape');

    await inquiryReport.closeDetail();
    const withdrawnCase = await findDetailCase(realInquiry, (item) =>
      isWithdrawnListItem(item)
    );
    panel = await openDetailCase(inquiryReport, withdrawnCase);
    await expect(panel.getByText('탈퇴', { exact: true })).toHaveClass(
      /bg-slate-50/
    );
    await expect(
      panel.getByRole('button', { name: '탈퇴', exact: true })
    ).toHaveCount(0);
  });

  test('[TC-ADM-IR-014] 게시글 원문 버튼으로 스노로즈 문의·신고 원문을 연결한다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    for (const [group, postId] of [
      ['INQUIRY', realInquiry.qa.inquiryId],
      ['REPORT', realInquiry.qa.reportId],
    ] as const) {
      const detailCase = await fixedDetailCase(realInquiry, postId, group);
      const panel = await openDetailCase(inquiryReport, detailCase);
      const originalLink = panel.getByTitle(
        `${group === 'REPORT' ? '신고 원문' : '문의 원문'} 바로가기`,
        { exact: true }
      );
      const path = group === 'REPORT' ? 'report' : 'inquiry';
      await expect(originalLink).toHaveText(
        new RegExp(
          `${group === 'REPORT' ? '신고 원문' : '문의 원문'}\\s*\\(새 탭에서 열림\\)`
        )
      );
      await expect(originalLink).toHaveAttribute(
        'href',
        `${process.env.VITE_USER_FRONT_BASE_URL}/${path}/${detailCase.detail.inquiryId}`
      );
      await expect(originalLink).toHaveAttribute('target', '_blank');
      await expect(
        panel.getByTitle(
          `${group === 'REPORT' ? '문의 원문' : '신고 원문'} 바로가기`,
          { exact: true }
        )
      ).toHaveCount(0);
      await inquiryReport.closeDetail();
    }
  });

  test('[TC-ADM-IR-015] 신고 유형별 신고 대상 링크를 확인한다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    test.setTimeout(60_000);
    const inquiries = await realInquiry.getAllInquiries();
    for (const subGroup of [
      'POST_REPORT',
      'EXAM_REVIEW_REPORT',
      'COMMENT_REPORT',
    ] as const) {
      const item = requireValue(
        inquiries.find((entry) => entry.subGroup === subGroup),
        `${SUBGROUP_LABEL[subGroup]} 데이터가 필요합니다.`
      );
      const detail = await realInquiry.tryGetDetail(item.postId);
      if (!detail) {
        expect
          .soft(detail, `${SUBGROUP_LABEL[subGroup]} 상세 API`)
          .not.toBeNull();
        continue;
      }
      const located = await realInquiry.findInquiry(item.postId);
      const panel = await inquiryReport.openDetailAt(
        located.rowIndex,
        item.title,
        located.pageNumber
      );
      const targetLink = panel.getByTitle('신고 대상 (어드민) 바로가기', {
        exact: true,
      });
      await expect
        .soft(targetLink, `${SUBGROUP_LABEL[subGroup]} 신고 대상 링크`)
        .toBeVisible();
      if (await targetLink.isVisible()) {
        await expect.soft(targetLink).toHaveAttribute('target', '_blank');
        if (subGroup === 'COMMENT_REPORT') {
          await expect
            .soft(targetLink)
            .toHaveAttribute(
              'href',
              detail.targetPostId > 0
                ? `/posts/manage/${detail.targetPostId}?commentId=${detail.target}`
                : `/posts/comments/${detail.target}`
            );
        } else if (detail.targetBoardId === EXAM_REVIEW_BOARD_ID) {
          await expect
            .soft(targetLink)
            .toHaveAttribute(
              'href',
              `/reviews/exam?keywordPost=${detail.target}&page=1`
            );
        } else {
          await expect
            .soft(targetLink)
            .toHaveAttribute('href', `/posts/manage/${detail.target}`);
        }
        if (subGroup === 'COMMENT_REPORT') {
          const popup = await inquiryReport.openPopup(targetLink);
          await expect(popup).toHaveURL(/\/posts\/manage\/\d+\?commentId=\d+$/);
          expect(new URL(popup.url()).origin).toBe(
            new URL(inquiryReport.page.url()).origin
          );
          const comment = popup.getByRole('article', {
            name: `댓글 ${detail.target}`,
            exact: true,
          });
          await expect(comment).toHaveAttribute('data-selected', 'true');
          await expect(comment).toBeInViewport();
          await popup.close();
        }
      }
      await inquiryReport.closeDetail();
    }

    const userReport = requireValue(
      inquiries.find((entry) => entry.subGroup === 'USER_REPORT'),
      '이용자 신고 데이터가 필요합니다.'
    );
    const locatedUserReport = await realInquiry.findInquiry(userReport.postId);
    const panel = await inquiryReport.openDetailAt(
      locatedUserReport.rowIndex,
      userReport.title,
      locatedUserReport.pageNumber
    );
    await expect(
      panel.getByTitle('신고 대상 (어드민) 바로가기', { exact: true })
    ).toHaveCount(0);
  });

  test('[TC-ADM-IR-016] 첨부 이미지·파일을 표시하고 새 탭으로 연다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    const detailCase = await findDetailCase(
      realInquiry,
      (_item, detail) =>
        detail.attachments.length > 0 &&
        detail.attachments.every((attachment) => Boolean(attachment.url))
    );
    const panel = await openDetailCase(inquiryReport, detailCase);

    for (const attachment of detailCase.detail.attachments) {
      if (attachment.type === 'PHOTO') {
        await expect(
          panel.getByRole('img', { name: attachment.fileName })
        ).toBeVisible();
      }
      const attachmentLink = panel.getByRole('link', {
        name:
          attachment.type === 'PHOTO'
            ? `${attachment.fileName} 새 창에서 보기`
            : attachment.fileName,
      });
      await expect(attachmentLink).toBeVisible();
      await expect(attachmentLink).toHaveAttribute('href', attachment.url);
      await expect(attachmentLink).toHaveAttribute('target', '_blank');
    }
  });

  test('[TC-ADM-IR-017] 상세를 전환하고 닫는다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const cases = await findDetailCases(realInquiry, () => true, 2);
    await openDetailCase(inquiryReport, cases[0]);
    await inquiryReport.closeDetail();
    const panel = await openDetailCase(inquiryReport, cases[1]);
    await expect(panel).toContainText(cases[1].detail.title);
    await inquiryReport.closeDetail();
    await expect(
      page.getByRole('button', { name: '문의·신고 상세 닫기', exact: true })
    ).toHaveCount(0);
  });

  test('[TC-ADM-IR-020] 숨김 댓글을 제외하고 공개 댓글과 건수를 표시한다', async ({
    inquiryReport,
    realInquiry,
  }) => {
    const commentCase = await findCommentCase(
      realInquiry,
      (comments) =>
        comments.some((comment) => comment.isVisible) &&
        comments.some((comment) => !comment.isVisible)
    );
    const panel = await openDetailCase(inquiryReport, commentCase);
    const comments = flattenComments(commentCase.comments);
    const visible = comments.filter((comment) => comment.isVisible);
    const hidden = comments.filter((comment) => !comment.isVisible);

    for (const comment of visible)
      await expect(panel).toContainText(comment.content);
    for (const comment of hidden)
      await expect(panel).not.toContainText(comment.content);
    await expect(
      panel.getByText(`(${visible.length}건)`, { exact: true })
    ).toBeVisible();
    await expect(panel).not.toContainText('삭제된 댓글입니다.');
  });

  test('[TC-ADM-IR-021] 댓글 작성자와 관리 권한을 구분한다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    const commentCase = await findCommentCase(
      realInquiry,
      (comments) =>
        comments.some((comment) => comment.isVisible && comment.isWriter) &&
        comments.some((comment) => comment.isVisible && !comment.isWriter)
    );
    const comments = flattenComments(commentCase.comments);
    const admin = comments.find(
      (comment) => comment.isVisible && comment.isWriter
    )!;
    const normal = comments.find(
      (comment) => comment.isVisible && !comment.isWriter
    )!;
    const panel = await openDetailCase(inquiryReport, commentCase);
    const adminArticle = inquiryReport.commentArticle(panel, admin.content);
    const normalArticle = inquiryReport.commentArticle(panel, normal.content);

    await expect(
      adminArticle.getByRole('button', { name: /댓글 메뉴 열기$/ })
    ).toBeVisible();
    await expect(
      normalArticle.getByRole('button', { name: /댓글 메뉴 열기$/ })
    ).toHaveCount(0);
    await adminArticle.getByRole('button', { name: /댓글 메뉴 열기$/ }).click();
    await expect(page.getByRole('menuitem', { name: '수정' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: '삭제' })).toBeVisible();
    await page.keyboard.press('Escape');

    const withdrawn = comments.find(
      (comment) => comment.isVisible && comment.isWriterWithdrawn
    );
    test.skip(
      !withdrawn,
      '탈퇴 사용자가 작성한 공개 댓글 데이터가 필요합니다.'
    );
    await expect(
      inquiryReport
        .commentArticle(panel, withdrawn!.content)
        .getByText('탈퇴', { exact: true })
    ).toHaveClass(/bg-slate-50/);
  });

  test('[TC-ADM-IR-026] 넓은 화면의 목록·상세 배치와 일반 화면의 세로 배치를 확인한다', async ({
    page,
    inquiryReport,
    realInquiry,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    const detailCase = await findDetailCase(realInquiry, () => true);
    await openDetailCase(inquiryReport, detailCase);
    const bounds = async () => ({
      table: (await inquiryReport.table.boundingBox())!,
      panel: (await inquiryReport.detailPanel.boundingBox())!,
    });
    await expect
      .poll(async () => {
        const { table, panel } = await bounds();
        return panel.x >= table.x + table.width;
      })
      .toBe(true);
    const wide = await bounds();
    expect(wide.table.width).toBeGreaterThan(wide.panel.width);
    const searchForm = page.getByRole('form', { name: '문의 및 신고 검색' });
    await expect
      .poll(async () => {
        const { panel } = await bounds();
        const search = await searchForm.boundingBox();
        return search ? Math.abs(panel.y - search.y) : Infinity;
      })
      .toBeLessThan(1);

    for (const width of [1440, 1000]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(async () => {
          const { table, panel } = await bounds();
          return panel.y >= table.y + table.height;
        })
        .toBe(true);
    }
    await expect(
      inquiryReport.detailPanel.getByRole('button', {
        name: '문의·신고 상세 닫기',
        exact: true,
      })
    ).toBeVisible();
  });
});

type DetailCase = LocatedInquiry & { detail: InquiryDetail };

async function rowForItem(
  page: InquiryReportPage,
  data: RealInquiryFixture,
  item: InquiryListItem
) {
  const located = await data.findInquiry(item.postId);
  await page.goto(located.pageNumber);
  await expect(page.dataRows.first()).toBeVisible();
  return page.rowAt(located.rowIndex);
}

async function openDetailCase(page: InquiryReportPage, data: DetailCase) {
  const panel = await page.openDetailAt(
    data.rowIndex,
    data.item.title,
    data.pageNumber
  );
  await expect(panel).toContainText(data.detail.title);
  return panel;
}

async function findDetailCase(
  data: RealInquiryFixture,
  predicate: (item: InquiryListItem, detail: InquiryDetail) => boolean
) {
  return (await findDetailCases(data, predicate, 1))[0];
}

async function fixedDetailCase(
  data: RealInquiryFixture,
  postId: number,
  group: 'INQUIRY' | 'REPORT'
): Promise<DetailCase> {
  const located = await data.findInquiry(postId);
  expect(
    located.item.group,
    `${postId}는 ${GROUP_LABEL[group]} 데이터여야 합니다.`
  ).toBe(group);
  return { ...located, detail: await data.getDetail(postId) };
}

async function findDetailCases(
  data: RealInquiryFixture,
  predicate: (item: InquiryListItem, detail: InquiryDetail) => boolean,
  count: number
) {
  const matches: DetailCase[] = [];
  for (const item of await data.getAllInquiries()) {
    const detail = await data.tryGetDetail(item.postId);
    if (!detail || !predicate(item, detail)) continue;
    matches.push({ ...(await data.findInquiry(item.postId)), detail });
    if (matches.length === count) return matches;
  }
  test.skip(true, `조건을 만족하는 상세 데이터 ${count}건이 필요합니다.`);
  return matches;
}

async function findCommentCase(
  data: RealInquiryFixture,
  predicate: (comments: InquiryComment[]) => boolean
) {
  for (const item of await data.getAllInquiries()) {
    const detail = await data.tryGetDetail(item.postId);
    if (!detail) continue;
    const comments = flattenComments(await data.getComments(item.postId));
    if (!predicate(comments)) continue;
    return {
      ...(await data.findInquiry(item.postId)),
      detail,
      comments: await data.getComments(item.postId),
    };
  }
  test.skip(true, '조건을 만족하는 댓글 데이터가 필요합니다.');
  throw new Error('댓글 데이터 조건 불충족');
}

function isWithdrawnListItem(item: InquiryListItem) {
  return ['탈퇴', '탈퇴한 사용자'].includes(item.userLoginId);
}

function requireValue<T>(value: T | null | undefined, reason: string): T {
  test.skip(value === null || value === undefined, reason);
  return value!;
}
