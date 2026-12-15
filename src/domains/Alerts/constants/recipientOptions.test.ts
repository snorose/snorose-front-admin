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

test('학번은 27학번부터 00학번까지 내림차순으로 표시한다', () => {
  const [all, ...prefixes] = ALERT_STUDENT_NUMBER_OPTIONS;
  expect(all).toEqual({ value: 'ALL', label: '전체 학번' });
  expect(prefixes).toHaveLength(28);
  expect(prefixes[0]).toEqual({ value: '27', label: '27학번' });
  expect(prefixes.at(-1)).toEqual({ value: '00', label: '00학번' });
  prefixes.forEach(({ value, label }, index) => {
    expect(value).toMatch(/^\d{2}$/);
    expect(Number(value)).toBe(27 - index);
    expect(label).toBe(`${value}학번`);
  });
});
