import { expect, test } from 'vitest';

import { MAJOR_OPTIONS } from '@/shared/constants';

import {
  ALERT_MAJOR_OPTIONS,
  ALERT_STUDENT_NUMBER_OPTIONS,
} from './recipientOptions';

test.each(['수학', '화학', '컴퓨터과학', '역사문화', '체육교육', '융합/연계'])(
  '전공 %s는 화면 표시명과 API 요청값을 접미사 없이 일치시킨다',
  (name) => {
    expect(ALERT_MAJOR_OPTIONS).toContainEqual({ label: name, value: name });
  }
);

test('다른 화면에서 사용하는 공통 전공 목록은 수정하지 않는다', () => {
  expect(MAJOR_OPTIONS).toContainEqual({ label: '수학과', value: '수학과' });
});

test('학번은 두 자리 문자열로 제공하며 과거·미래 학번을 임의로 제외하지 않는다', () => {
  const values = ALERT_STUDENT_NUMBER_OPTIONS.filter(
    ({ value }) => value !== 'ALL'
  ).map(({ value }) => value);
  expect(new Set(values).size).toBe(100);
  expect(values.every((value) => /^\d{2}$/.test(value))).toBe(true);
  expect(ALERT_STUDENT_NUMBER_OPTIONS).toContainEqual({
    label: '06학번',
    value: '06',
  });
  expect(values).toEqual(expect.arrayContaining(['00', '26', '99']));
});
