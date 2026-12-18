import {
  BANNER_URL_PROTOCOL_PATTERN,
  BANNER_VALIDATION_MESSAGES,
} from '../constants';
import type {
  BannerDraftStatus,
  BannerEditorMode,
  BannerFormValues,
} from '../types';
import { parseBannerDateTime } from './banner';

const MESSAGES = BANNER_VALIDATION_MESSAGES;
function toValidDate(value: string): Date | null {
  const date = value ? parseBannerDateTime(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

/** 시작·종료일시를 모두 읽을 수 있을 때만 Date 쌍, 아니면 null */
function parsePeriod(startAt: string, endAt: string) {
  const startDate = toValidDate(startAt);
  const endDate = toValidDate(endAt);
  return startDate && endDate ? { startDate, endDate } : null;
}

export function getDraftBannerStatus(
  values: Pick<BannerFormValues, 'startAt' | 'endAt' | 'isIndefinite'>,
  now: Date = new Date()
): BannerDraftStatus {
  // 무기한은 종료일 없이 저장 즉시 진행중으로 게시된다.
  if (values.isIndefinite) return 'active';

  const period = parsePeriod(values.startAt, values.endAt);
  if (!period) return 'incomplete';
  if (now < period.startDate) return 'reserved';
  if (now >= period.endDate) return 'ended';
  return 'active';
}

export function validateBannerForm(
  values: BannerFormValues,
  mode: BannerEditorMode,
  now: Date = new Date()
): string | null {
  if (!values.title.trim()) return MESSAGES.titleRequired;

  if (!values.isIndefinite) {
    const period = parsePeriod(values.startAt, values.endAt);
    if (!period) return MESSAGES.periodRequired;
    if (period.startDate >= period.endDate) return MESSAGES.endAfterStart;
    // 수정은 종료된 배너의 과거 기간을 그대로 저장할 수 있다.
    if (mode !== 'edit' && now >= period.endDate) return MESSAGES.endAfterNow;
  }

  const linkUrl = values.linkUrl.trim();
  if (linkUrl && !BANNER_URL_PROTOCOL_PATTERN.test(linkUrl)) {
    return MESSAGES.invalidLinkProtocol;
  }

  return null;
}
