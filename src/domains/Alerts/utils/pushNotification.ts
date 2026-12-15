import { addDays, format, subDays } from 'date-fns';

import type { PushNotification } from '@/shared/types';
import { formatDateValue } from '@/shared/utils';

type UrlInputType = 'internal' | 'external';

interface PushNotificationOptions {
  urlInputType: UrlInputType;
  userRoleId: string;
  major: string;
  studentNumberPrefix: string;
  adId: string;
  sendTiming: 'immediate' | 'scheduled';
  scheduledDate: Date | undefined;
  scheduledTime: string;
}

export function isAllowedPushScheduleTime(time: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return false;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return (
    minute <= 59 && ((hour >= 8 && hour <= 23) || (hour === 24 && minute === 0))
  );
}

export function restorePushScheduleForEditing(scheduledAt: string): {
  date: string;
  time: string;
} {
  const date = scheduledAt.slice(0, 10);
  const time = scheduledAt.slice(11, 16);

  if (time === '00:00') {
    return {
      date: format(subDays(new Date(`${date}T00:00`), 1), 'yyyy-MM-dd'),
      time: '24:00',
    };
  }

  return { date, time };
}

/**
 * API로 보낼 `url` 필드.
 * 내부: 경로만 보낸다. 기본 도메인은 서버에서 붙인다.
 * 외부: 항상 https://로 시작하는 전체 URL을 보낸다.
 */
export function toPushApiUrl(url: string, urlInputType: UrlInputType): string {
  const trimmed = (url ?? '').trim();
  if (urlInputType === 'external') {
    if (trimmed === '') {
      return '';
    }
    const lowerTrimmed = trimmed.toLowerCase();
    if (lowerTrimmed.startsWith('https://')) {
      return trimmed;
    }
    if (lowerTrimmed.startsWith('http://')) {
      return `https://${trimmed.slice('http://'.length)}`;
    }
    return `https://${trimmed}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed === '') {
    return '/';
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export function toPushApiData(
  data: PushNotification,
  options: PushNotificationOptions
): PushNotification {
  const { name, title, body, isMarketing, targetType } = data;
  const major = options.major.trim();
  const studentNumberPrefix = options.studentNumberPrefix.trim();
  const adId = options.adId.trim();
  const isEndOfDay = options.scheduledTime === '24:00';
  const scheduledDate =
    isEndOfDay && options.scheduledDate
      ? addDays(options.scheduledDate, 1)
      : options.scheduledDate;

  return {
    name,
    title,
    body,
    isMarketing,
    targetType,
    url: toPushApiUrl(data.url, options.urlInputType),
    isExternal: options.urlInputType === 'external',
    ...(targetType === 'FILTERED'
      ? {
          ...(options.userRoleId !== 'all' && options.userRoleId.trim()
            ? { userRoleId: Number(options.userRoleId) }
            : {}),
          ...(major ? { major } : {}),
          ...(studentNumberPrefix ? { studentNumberPrefix } : {}),
        }
      : {}),
    ...(adId ? { adId } : {}),
    // 선택한 날짜와 시각을 서울 시간으로 전달한다. UTC 변환은 하지 않는다.
    ...(options.sendTiming === 'scheduled' && scheduledDate
      ? {
          scheduledAt: `${formatDateValue(scheduledDate)}T${isEndOfDay ? '00:00' : options.scheduledTime}`,
        }
      : {}),
  };
}
