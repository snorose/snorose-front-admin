import {
  BookOpen,
  FileText,
  HandCoins,
  type LucideIcon,
  MessageSquareWarning,
  Settings,
  User,
} from 'lucide-react';

import { PATHS } from './paths';

export type SidebarMenu = {
  title: string;
  icon: LucideIcon;
  items: SidebarSubMenu[];
};

export type SidebarSubMenu = {
  title: string;
  url: string;
  beta?: boolean;
};

export const SIDEBAR_MENUS: SidebarMenu[] = [
  {
    title: '회원',
    icon: User,
    items: [
      {
        title: '회원 관리',
        url: PATHS.MEMBER_INFO,
      },
      // {
      //   title: '경고 및 강등 관리',
      //   url: '/member/penalty',
      // },
    ],
  },
  {
    title: '게시글 관리',
    icon: FileText,
    items: [
      {
        title: '게시글 관리',
        url: PATHS.POST_MANAGE,
      },
      {
        title: '댓글 관리',
        url: PATHS.POST_COMMENTS,
      },
      {
        title: '일반 공지',
        url: PATHS.NOTICE_GENERAL,
      },
    ],
  },
  {
    title: '시험후기',
    icon: BookOpen,
    items: [
      {
        title: '시험후기 관리',
        url: PATHS.REVIEW_EXAM,
      },
      {
        title: '작성 기간 설정',
        url: PATHS.REVIEW_EXAM_PERIOD,
      },
    ],
  },
  {
    title: '포인트 관리',
    icon: HandCoins,
    items: [
      {
        title: '단일건 증감',
        url: PATHS.POINT_SINGLE,
      },
      {
        title: '엑셀 업로드 지급',
        url: PATHS.POINT_UPLOAD_EXCEL,
      },
      {
        title: '정회원 전체 증감',
        url: PATHS.POINT_ALL,
      },
      {
        title: '미지급 일정 관리',
        url: PATHS.POINT_FREEZE,
      },
    ],
  },
  {
    title: '문의 및 신고',
    icon: MessageSquareWarning,
    items: [
      {
        title: '문의 및 신고',
        url: PATHS.INQUIRY_REPORT,
      },
      {
        title: 'FAQ 관리',
        url: PATHS.FAQ,
      },
    ],
  },
  {
    title: '운영',
    icon: Settings,
    items: [
      {
        title: '푸시 알림 전송',
        url: PATHS.PUSH_NOTIFICATIONS,
      },
      {
        title: '서버 점검 일정 관리',
        url: PATHS.SERVER_MAINTENANCE,
      },
      {
        title: '배너광고',
        url: PATHS.BANNERS,
      },
      // {
      //   title: '팝업창 관리',
      //   url: PATHS.POPUPS,
      // },
    ],
  },
];
