import { describe, expect, test } from 'vitest';

import type { PushNotification } from '@/shared/types';

import {
  isAllowedPushScheduleTime,
  restorePushScheduleForEditing,
  toPushApiData,
} from './pushNotification';

const baseData: PushNotification = {
  name: '발송 테스트',
  title: '안내',
  body: '공지 내용',
  url: '/board/notice/1',
  isExternal: false,
  isMarketing: false,
  targetType: 'FILTERED',
};
const options = {
  urlInputType: 'internal' as const,
  userRoleId: 'all',
  major: '',
  studentNumberPrefix: '',
  adId: '',
  sendTiming: 'immediate' as const,
  scheduledDate: undefined,
  scheduledTime: '00:00',
};

describe('알림 요청 데이터 변환', () => {
  test.each([
    ['2030-01-02T00:00', '2030-01-01', '24:00'],
    ['2030-03-01T00:00', '2030-02-28', '24:00'],
    ['2030-01-01T00:00', '2029-12-31', '24:00'],
    ['2030-01-01T08:30', '2030-01-01', '08:30'],
  ])(
    '기존 예약 %s를 수정할 수 있는 날짜와 시각으로 복원한다',
    (scheduledAt, date, time) => {
      expect(restorePushScheduleForEditing(scheduledAt)).toEqual({
        date,
        time,
      });
    }
  );

  test.each([
    ['07:59', false],
    ['08:00', true],
    ['23:59', true],
    ['24:00', true],
    ['24:01', false],
    ['00:00', false],
    ['08:60', false],
  ])('예약 시각 %s의 허용 여부를 확인한다', (time, allowed) => {
    expect(isAllowedPushScheduleTime(time)).toBe(allowed);
  });

  test('일부 회원 조건의 등급은 숫자로 바꾸고 문자열 양끝 공백을 제거한다', () => {
    expect(
      toPushApiData(baseData, {
        ...options,
        userRoleId: '2',
        major: ' 수학 ',
        studentNumberPrefix: ' 06 ',
        adId: ' ad_202606_wellage ',
      })
    ).toEqual({
      ...baseData,
      userRoleId: 2,
      major: '수학',
      studentNumberPrefix: '06',
      adId: 'ad_202606_wellage',
    });
  });

  test('전체 등급과 빈 필터·광고 식별자는 키 자체를 생략한다', () => {
    expect(
      toPushApiData(baseData, {
        ...options,
        major: '  ',
        studentNumberPrefix: '  ',
        adId: '  ',
      })
    ).toEqual(baseData);
  });

  test.each(['TEST', 'ALL'] as const)(
    '%s로 전환하면 이전 필터와 예약값을 보내지 않는다',
    (targetType) => {
      const data = { ...baseData, targetType };
      expect(
        toPushApiData(
          {
            ...data,
            userRoleId: 2,
            major: '수학',
            studentNumberPrefix: '26',
            scheduledAt: '2030-01-01T00:00',
            adId: '이전 식별자',
          },
          {
            ...options,
            userRoleId: '2',
            major: '수학',
            studentNumberPrefix: '26',
            scheduledDate: new Date(2030, 0, 1),
            scheduledTime: '09:30',
          }
        )
      ).toEqual(data);
    }
  );

  test.each(['00:05', '23:59'])(
    '예약 시각 %s를 UTC로 바꾸지 않고 서울 시간 문자열로 전달한다',
    (scheduledTime) => {
      expect(
        toPushApiData(baseData, {
          ...options,
          sendTiming: 'scheduled',
          scheduledDate: new Date(2030, 0, 1),
          scheduledTime,
        }).scheduledAt
      ).toBe(`2030-01-01T${scheduledTime}`);
    }
  );

  test('12월 31일 24:00은 다음 해 1월 1일 00:00으로 전달한다', () => {
    expect(
      toPushApiData(baseData, {
        ...options,
        sendTiming: 'scheduled',
        scheduledDate: new Date(2030, 11, 31),
        scheduledTime: '24:00',
      }).scheduledAt
    ).toBe('2031-01-01T00:00');
  });

  test('외부 링크는 기존 HTTPS 변환 규칙을 유지한다', () => {
    expect(
      toPushApiData(
        { ...baseData, url: ' http://example.com/path ' },
        {
          ...options,
          urlInputType: 'external',
        }
      )
    ).toMatchObject({ url: 'https://example.com/path', isExternal: true });
  });
});
