export interface PushNotification {
  name: string;
  title: string;
  body: string;
  url: string;
  isMarketing: boolean;
  targetType: 'TEST' | 'ALL' | 'FILTERED';
  /** FILTERED일 때만 적용되는 대상 조건 */
  userRoleId?: number | null;
  major?: string | null;
  studentNumberPrefix?: string | null;
  adId?: string | null;
  /** 서울 시간 기준 YYYY-MM-DDTHH:mm. 생략하거나 null이면 즉시 발송 */
  scheduledAt?: string | null;
  isExternal: boolean;
}

export interface AlertHistoryItem {
  id: number;
  templateId: number;
  name: string;
  targetType: PushNotification['targetType'];
  contentType?: 'INTERNAL' | 'AD';
  scheduledAt: string | null;
  status:
    | 'SCHEDULED'
    | 'CANCELED'
    | 'SENDING'
    | 'SUCCEEDED'
    | 'FAILED'
    | 'PARTIAL_FAILED';
  adminUserId?: string;
  adminUserNickname?: string;
  createdAt: string;
}

export interface AlertHistoryPage {
  data: AlertHistoryItem[];
  hasNext: boolean;
  totalPage: number;
  totalCount: number;
  currentCount: number;
}

export type PushNotificationRecipientCountParams = Pick<
  PushNotification,
  'isMarketing' | 'userRoleId' | 'major' | 'studentNumberPrefix'
>;
