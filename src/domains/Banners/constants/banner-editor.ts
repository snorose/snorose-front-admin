import type { BannerEditorMode, BannerFormValues } from '../types';

const BANNER_EDITOR_DESCRIPTION =
  '메인 상단 배너 (1668 × 516 px) 배너 콘텐츠와 게시 기간을 입력해 주세요.';

export const BANNER_EDITOR_COPY: Record<
  BannerEditorMode,
  { title: string; description: string; successMessage: string }
> = {
  create: {
    title: '새 배너 등록',
    description: BANNER_EDITOR_DESCRIPTION,
    successMessage: '배너가 등록되었습니다.',
  },
  edit: {
    title: '배너 수정',
    description: BANNER_EDITOR_DESCRIPTION,
    successMessage: '배너가 수정되었습니다.',
  },
  restore: {
    title: '배너 복구',
    description:
      '게시 기간을 확인하고 저장하면 배너가 다시 게시되거나 예약됩니다.',
    successMessage: '배너가 복구되었습니다.',
  },
};

export const BANNER_FORM_TEXT = {
  titleLabel: '배너명',
  titlePlaceholder: '예: [EVENT] 스노로즈 여름 특가 이벤트',
  periodLabel: '게시 기간',
  indefiniteButton: '무기한',
  indefiniteGuide: '종료일 없이 계속 게시됩니다',
  startAtLabel: '시작일시',
  endAtLabel: '종료일시',
  displayOrderLabel: '노출 순서',
  displayOrderGroupLabel: '노출 순서 선택',
  reservedOrderGuide: '게시 시작 후 관리 화면에서 순서를 조정할 수 있어요',
  endedEditOrderGuide: '종료된 배너는 노출 순서를 설정하지 않습니다.',
  endedActiveOrderGuide: '게시 종료일시는 현재 시각 이후로 설정해 주세요.',
  firstActiveOrderGuide: '첫 번째 진행 배너로 등록됩니다.',
  linkUrlLabel: '링크 URL',
  optionalLabel: '(선택 입력)',
  linkUrlPlaceholder: 'https://',
  openInNewTabLabel: '새 창으로 열기',
  imageUploadLabel: '이미지 첨부',
  imageUploadPrompt: '클릭하여 이미지 업로드',
  existingImageFallback: '기존 이미지',
  imageRemoveLabel: '첨부 이미지 삭제',
  imagePreviewLabel: '미리보기',
  imagePreviewAltFallback: '배너 미리보기',
  imagePreviewPlaceholder: '이미지를 첨부하면 표시됩니다',
  cancelButton: '취소',
  saveButton: '저장 후 반영',
} as const;

export const BANNER_VALIDATION_MESSAGES = {
  titleRequired: '배너명을 입력해 주세요.',
  periodRequired: '게시 시작일시와 종료일시를 모두 입력해 주세요.',
  endAfterStart: '게시 종료일시는 시작일시보다 이후여야 합니다.',
  endAfterNow: '게시 종료일시는 현재 시각 이후로 설정해 주세요.',
  invalidLinkProtocol: '링크 URL은 http:// 또는 https://로 시작해야 합니다.',
} as const;

export const BANNER_URL_PROTOCOL_PATTERN = /^https?:\/\//i;

export const BANNER_ORDER_OPTION_TEXT = {
  firstLabel: '맨 앞',
  nthSuffix: '번째',
  lastSuffix: ' (맨 뒤)',
  beforeSuffix: '앞에 표시',
  afterSuffix: '뒤에 표시',
} as const;

/** 등록 폼 초기값 (노출 위치는 진행중 배너 수에 따라 계산한다) */
export const BANNER_EMPTY_FORM_VALUES: Omit<
  BannerFormValues,
  'activePositionIndex'
> = {
  title: '',
  startAt: '',
  endAt: '',
  isIndefinite: false,
  linkUrl: '',
  openInNewTab: false,
  imageUrl: '',
  imageFileName: '',
};
