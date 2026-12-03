import {
  BookOpen,
  Download,
  FileText,
  type LucideIcon,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';

import { PATHS } from '@/shared/constants';

export type DetailShortcut = {
  description: string;
  getHref?: (nickname: string) => string;
  icon: LucideIcon;
  title: string;
};

export const DETAIL_SHORTCUTS: DetailShortcut[] = [
  {
    title: '작성한 게시글 조회',
    description: '해당 회원이 작성한 게시글을 조회합니다.',
    icon: FileText,
    getHref: (nickname) =>
      `${PATHS.POST_MANAGE}?keywordAuthor=${encodeURIComponent(nickname)}&page=1`,
  },
  {
    title: '작성한 댓글 조회',
    description: '해당 회원이 작성한 댓글을 조회합니다.',
    icon: MessageSquare,
    getHref: (nickname) =>
      `${PATHS.POST_COMMENTS}?searchScope=CONTENT&keywordAuthor=${encodeURIComponent(nickname)}&page=1`,
  },
  {
    title: '작성한 시험후기 조회',
    description: '해당 회원이 작성한 시험후기를 조회합니다.',
    icon: BookOpen,
    getHref: (nickname) =>
      `${PATHS.REVIEW_EXAM}?keywordAuthor=${encodeURIComponent(nickname)}&page=1`,
  },
  {
    title: '다운로드 받은 시험후기',
    description: '해당 회원이 다운로드한 시험후기를 조회합니다.',
    icon: Download,
  },
  {
    title: '문의/신고 접수 조회',
    description: '문의/신고 이력 API 연동 후 제공됩니다.',
    icon: ShieldAlert,
  },
  {
    title: '회원 활동 요약',
    description: '추가 활동 지표 API 연동 시 이 영역에 표시됩니다.',
    icon: BookOpen,
  },
];
