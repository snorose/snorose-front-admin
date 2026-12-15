import { MAJOR_OPTIONS } from '@/shared/constants';

function toAlertMajorName(name: string): string {
  return name
    .split('/')
    .map((part) => {
      // 수학·화학의 '학'은 전공명에 포함된다.
      if (part === '수학과' || part === '화학과') return part.slice(0, -1);
      return part.replace(/(학부|학과|전공|과)$/, '');
    })
    .join('/');
}

const majorNames = [
  ...new Set(MAJOR_OPTIONS.map(({ value }) => toAlertMajorName(value))),
];

export const ALERT_MAJOR_OPTIONS = [
  { value: 'ALL', label: '전체 전공' },
  ...majorNames.map((name) => ({ value: name, label: name })),
];

const LATEST_STUDENT_NUMBER_PREFIX = 27;
export const ALERT_STUDENT_NUMBER_OPTIONS = [
  { value: 'ALL', label: '전체 학번' },
  ...Array.from({ length: LATEST_STUDENT_NUMBER_PREFIX + 1 }, (_, index) => {
    const value = String(LATEST_STUDENT_NUMBER_PREFIX - index).padStart(2, '0');
    return { value, label: `${value}학번` };
  }),
];
