import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { toast } from 'sonner';

import {
  DateTimePicker,
  SearchableSelect,
  StatusBadge,
} from '@/shared/components';
import {
  Button,
  Dialog,
  Input,
  Label,
  RadioGroup,
  Select,
  Textarea,
} from '@/shared/components/ui';
import { cn } from '@/shared/lib';
import type { AlertHistoryItem, PushNotification } from '@/shared/types';
import { formatDateValue, getErrorMessage } from '@/shared/utils';

import {
  ALERT_MAJOR_OPTIONS,
  ALERT_STUDENT_NUMBER_OPTIONS,
} from '@/domains/Alerts/constants';
import {
  isAllowedPushScheduleTime,
  restorePushScheduleForEditing,
  toPushApiData,
  toPushApiUrl,
} from '@/domains/Alerts/utils';
import { USER_ROLES } from '@/domains/MemberInfo/constants';

import { patchPushNotificationAPI, postPushNotificationAPI } from '@/apis';

import { PushNotificationConfirmModal } from './PushNotificationConfirmModal';
import { PushNotificationRecipientCount } from './PushNotificationRecipientCount';

/** 알림 링크: 스노로즈 내부(경로만) vs 외부(전체 URL) */
type UrlInputType = 'internal' | 'external';

function isHttpUrl(url: string): boolean {
  const lowerUrl = url.toLowerCase();
  return lowerUrl.startsWith('http://') || lowerUrl.startsWith('https://');
}

/** 내부 URL 모드에서 도메인까지 붙여 입력한 경우 (경로만 보내야 함) */
function isSnoroseSiteAbsoluteUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!isHttpUrl(trimmed)) {
    return false;
  }
  try {
    const { hostname } = new URL(trimmed);
    return hostname === 'www.snorose.com' || hostname === 'snorose.com';
  } catch {
    return false;
  }
}

const INITIAL_FORM_DATA: PushNotification = {
  name: '',
  title: '',
  body: '',
  url: '',
  isMarketing: true,
  targetType: 'TEST',
  isExternal: false,
};
const SEND_START_HOUR = 8;
const SEND_START_TIME = '08:00';

interface PushNotificationFormProps {
  reservation?: AlertHistoryItem;
  onSaved?: () => void;
  onClose?: () => void;
}

export function PushNotificationForm({
  reservation,
  onSaved,
  onClose,
}: PushNotificationFormProps) {
  const inputId = useId();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  // 예약 가능한 다음 시각을 서울 시간으로 계산한다.
  const seoulTime = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const slotDuration = reservation ? 60000 : 300000;
  const nextSlot = seoulTime.format(
    (Math.floor(now / slotDuration) + 1) * slotDuration
  );
  const nextSlotTime = nextSlot.slice(11);
  const isNextSlotMidnight = !reservation && nextSlotTime === '00:00';
  const minimumDate = (
    isNextSlotMidnight ? seoulTime.format(now) : nextSlot
  ).slice(0, 10);
  const minimumTime = isNextSlotMidnight
    ? '24:00'
    : !reservation && nextSlotTime < SEND_START_TIME
      ? SEND_START_TIME
      : nextSlotTime;
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState<PushNotification>(() =>
    reservation
      ? {
          ...INITIAL_FORM_DATA,
          name: reservation.name,
          targetType: reservation.targetType,
        }
      : INITIAL_FORM_DATA
  );
  const [isLoading, setIsLoading] = useState(false);
  const [urlInputType, setUrlInputType] = useState<UrlInputType>('internal');
  const [sendTiming, setSendTiming] = useState<'immediate' | 'scheduled'>(
    reservation ? 'scheduled' : 'immediate'
  );
  const reservationSchedule = useMemo(
    () =>
      reservation?.scheduledAt
        ? restorePushScheduleForEditing(reservation.scheduledAt)
        : undefined,
    [reservation?.scheduledAt]
  );
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>(() => {
    const date = reservationSchedule?.date;
    return date ? new Date(`${date}T00:00`) : undefined;
  });
  const [scheduledTime, setScheduledTime] = useState(
    reservationSchedule?.time ?? SEND_START_TIME
  );
  const { targetType } = formData;
  const [userRoleId, setUserRoleId] = useState('all');
  const [major, setMajor] = useState('');
  const [studentNumberPrefix, setStudentNumberPrefix] = useState('');
  const [adId, setAdId] = useState('');
  const [hasSelectedMessageType, setHasSelectedMessageType] =
    useState(!reservation);
  const targetSummary = [
    userRoleId !== 'all'
      ? USER_ROLES.find((role) => String(role.id) === userRoleId)?.name
      : '',
    major.trim(),
    studentNumberPrefix.length === 2 ? `${studentNumberPrefix}학번` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const targetDescription =
    targetType === 'FILTERED'
      ? [
          userRoleId !== 'all'
            ? `등급: ${USER_ROLES.find((role) => String(role.id) === userRoleId)?.name}`
            : '',
          major.trim() ? `전공: ${major.trim()}` : '',
          studentNumberPrefix ? `학번: ${studentNumberPrefix}` : '',
        ]
          .filter(Boolean)
          .join(' / ')
      : undefined;
  const requestData = toPushApiData(formData, {
    urlInputType,
    userRoleId,
    major,
    studentNumberPrefix,
    adId,
    sendTiming,
    scheduledDate,
    scheduledTime,
  });
  const selectedTargetSummary =
    targetType === 'FILTERED' ? targetSummary || '전체' : '';
  const showRecipientCount =
    hasSelectedMessageType &&
    (targetType === 'ALL' ||
      (targetType === 'FILTERED' && Boolean(targetSummary)));
  const { scheduledAt } = requestData;
  const isSubmittingRef = useRef(false);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      title: e.target.value,
    });
  };

  const handleBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      body: e.target.value,
    });
  };

  const handleResetButtonClick = () => {
    setFormData(INITIAL_FORM_DATA);
    setSendTiming('immediate');
    setScheduledDate(undefined);
    setScheduledTime(SEND_START_TIME);
    setUrlInputType('internal');
    setUserRoleId('all');
    setMajor('');
    setStudentNumberPrefix('');
    setAdId('');
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextUrl = e.target.value;

    setFormData({
      ...formData,
      url: nextUrl,
      isExternal: urlInputType === 'external',
    });
  };

  const handleUrlInputTypeChange = (selectedUrlType: string) => {
    const nextUrlInputType = selectedUrlType as UrlInputType;
    setUrlInputType(nextUrlInputType);
    setFormData((prev) => ({
      ...prev,
      isExternal: nextUrlInputType === 'external',
    }));
  };

  const handleApplyButtonClick = () => {
    if (!hasSelectedMessageType) {
      toast.info('메시지 유형을 선택해 주세요.');
      return;
    }
    if (
      sendTiming === 'scheduled' &&
      !isAllowedPushScheduleTime(scheduledTime)
    ) {
      toast.info(
        '예약 발송은 서울 시간 기준 08:00~24:00 사이로 설정해 주세요.'
      );
      return;
    }
    if (
      sendTiming === 'scheduled' &&
      (!scheduledAt ||
        new Date(`${scheduledAt}:00+09:00`).getTime() <= Date.now())
    ) {
      toast.info('예약 일시는 서울 시간 기준 현재 일시 이후로 선택해 주세요.');
      return;
    }
    if (
      targetType === 'FILTERED' &&
      userRoleId === 'all' &&
      !major.trim() &&
      !studentNumberPrefix
    ) {
      toast.info('발송 대상 조건을 하나 이상 입력해 주세요.');
      return;
    }
    if (
      targetType === 'FILTERED' &&
      studentNumberPrefix &&
      !/^\d{2}$/.test(studentNumberPrefix)
    ) {
      toast.info('학번 앞 2자리를 입력해 주세요.');
      return;
    }
    if (
      !formData.name.trim() ||
      !formData.title.trim() ||
      !formData.body.trim()
    ) {
      toast.info('모든 필수 항목을 입력해주세요.');
      return;
    }

    const urlToCheck = (formData.url || '/').trim() || '/';

    if (urlInputType === 'internal') {
      if (isSnoroseSiteAbsoluteUrl(urlToCheck)) {
        toast.info(
          '기본 주소("https://www.snorose.com")를 제외한 경로만 입력해 주세요.'
        );
        return;
      }
      if (isHttpUrl(urlToCheck)) {
        toast.info(
          '내부 URL 모드에서는 경로만 입력할 수 있습니다. (예: /board/notice)'
        );
        return;
      }
      if (urlToCheck !== '/' && !urlToCheck.startsWith('/')) {
        toast.info(
          '스노로즈 내부 주소는 슬래시("/")로 시작해 주세요. (예: /board/notice/post/1863135)'
        );
        return;
      }
    } else {
      if (urlToCheck.startsWith('/')) {
        toast.info(
          '외부 URL은 도메인을 포함한 주소를 입력해 주세요. (예: https://example.com)'
        );
        return;
      }

      const httpsExternalUrl = toPushApiUrl(formData.url ?? '', urlInputType);

      if (httpsExternalUrl === '') {
        toast.info('외부 URL을 입력해 주세요.');
        return;
      }

      try {
        const { protocol, hostname } = new URL(httpsExternalUrl);
        if (protocol !== 'https:' || !hostname) {
          throw new Error('Invalid external URL');
        }
      } catch {
        toast.info(
          '외부 URL은 도메인을 포함한 주소를 입력해 주세요. (예: https://example.com)'
        );
        return;
      }
    }

    setIsOpen(true);
  };

  const handleConfirmModalClose = () => {
    if (isLoading) {
      return;
    }

    setIsOpen(false);
  };

  const handleConfirmModalButtonClick = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    if (scheduledAt && !isAllowedPushScheduleTime(scheduledTime)) {
      toast.info(
        '예약 발송은 서울 시간 기준 08:00~24:00 사이로 설정해 주세요.'
      );
      setIsOpen(false);
      return;
    }

    if (
      scheduledAt &&
      new Date(`${scheduledAt}:00+09:00`).getTime() <= Date.now()
    ) {
      toast.info('예약 일시는 서울 시간 기준 현재 일시 이후로 선택해 주세요.');
      setIsOpen(false);
      return;
    }

    isSubmittingRef.current = true;
    setIsLoading(true);
    try {
      if (reservation) {
        await patchPushNotificationAPI(reservation.id, {
          ...requestData,
          scheduledAt: scheduledAt ?? null,
        });
        toast.success(
          scheduledAt ? '알림 예약을 수정했어요.' : '알림을 즉시 발송했어요.'
        );
        onSaved?.();
        return;
      }
      await postPushNotificationAPI(requestData);
      toast.success(
        scheduledAt
          ? '푸시 알림 예약이 완료되었어요.'
          : '푸시 알림 전송이 완료되었어요.'
      );
      if (requestData.targetType !== 'TEST') {
        handleResetButtonClick();
      }
      onSaved?.();
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(
          error,
          reservation
            ? '알림 예약 수정에 실패했어요.'
            : scheduledAt
              ? '푸시 알림 예약에 실패했어요.'
              : '푸시 알림 전송에 실패했어요.'
        )
      );
    } finally {
      isSubmittingRef.current = false;
      setIsLoading(false);
      setIsOpen(false);
    }
  };

  const form = (
    <div
      className={
        reservation
          ? 'flex min-w-0 flex-col gap-4'
          : 'flex w-full flex-col gap-4 rounded-lg border p-4 pb-5'
      }
    >
      <section className='flex flex-col gap-4 lg:flex-row'>
        <article className='flex min-w-0 flex-1 flex-col'>
          <div className='flex w-full flex-col gap-4'>
            <div className='flex flex-col gap-1'>
              <Label htmlFor={`${inputId}-name`} required>
                알림명
              </Label>
              <Input
                type='text'
                id={`${inputId}-name`}
                aria-describedby={`${inputId}-name-help`}
                placeholder='예: 251013 리뉴얼 1주년 기념 포인트 지급 안내'
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
              <div className='flex px-1'>
                <p
                  id={`${inputId}-name-help`}
                  className='text-xs text-gray-500'
                >
                  내부 확인 및 구분용
                </p>
              </div>
            </div>

            <div className='flex flex-col gap-1'>
              <Label htmlFor={`${inputId}-title`} required>
                알림 제목
              </Label>
              <Input
                type='text'
                id={`${inputId}-title`}
                aria-describedby={`${inputId}-title-count`}
                maxLength={21}
                placeholder='예: 스노로즈 리뉴얼 1주년 기념 포인트'
                value={formData.title}
                onChange={handleTitleChange}
              />
              <div className='flex justify-end px-1'>
                <p
                  id={`${inputId}-title-count`}
                  className='text-xs text-gray-500'
                >
                  {formData.title.length} / 21자
                </p>
              </div>
            </div>

            <div className='flex flex-col gap-1'>
              <Label htmlFor={`${inputId}-body`} required>
                알림 내용
              </Label>
              <Textarea
                id={`${inputId}-body`}
                aria-describedby={`${inputId}-body-count`}
                maxLength={100}
                placeholder='예: 모든 정회원 여러분께 10포인트 선물이 도착했습니다! 지급 내역은 [내정보 &gt; 포인트 내역 보기] 에서 확인하실 수 있습니다. (2025.10.12 19시 기준 정회원 대상)'
                value={formData.body}
                onChange={handleBodyChange}
                className='h-28'
              />
              <div className='flex justify-end px-1'>
                <p
                  id={`${inputId}-body-count`}
                  className='text-xs text-gray-500'
                >
                  {formData.body.length} / 100자
                </p>
              </div>
            </div>

            <div className='flex flex-col gap-1'>
              <Label
                htmlFor={`${inputId}-url`}
                required={urlInputType === 'external'}
              >
                알림 클릭 시 연결되는 주소
              </Label>
              <RadioGroup
                aria-label='알림 연결 주소 유형'
                value={urlInputType}
                onValueChange={handleUrlInputTypeChange}
                className='mb-1 flex gap-4'
              >
                <div className='flex items-center gap-2'>
                  <RadioGroup.Item
                    value='internal'
                    id={`${inputId}-url-internal`}
                  />
                  <Label
                    htmlFor={`${inputId}-url-internal`}
                    className='cursor-pointer font-normal'
                  >
                    스노로즈 내부 URL
                  </Label>
                </div>
                <div className='flex items-center gap-2'>
                  <RadioGroup.Item
                    value='external'
                    id={`${inputId}-url-external`}
                  />
                  <Label
                    htmlFor={`${inputId}-url-external`}
                    className='cursor-pointer font-normal'
                  >
                    외부 URL
                  </Label>
                </div>
              </RadioGroup>
              <Input
                type='text'
                id={`${inputId}-url`}
                aria-describedby={`${inputId}-url-help`}
                value={formData.url}
                placeholder={
                  urlInputType === 'internal'
                    ? '예: /board/notice/post/123'
                    : '예: https://www.instagram.com/snorose1906'
                }
                onChange={handleUrlChange}
              />
              <p
                id={`${inputId}-url-help`}
                className='px-1 text-xs text-gray-500'
              >
                {urlInputType === 'internal' ? (
                  <>
                    기본 주소("https://www.snorose.com")를 제외한 경로만 입력해
                    주세요. 미입력 시 스노로즈 홈으로 연결돼요.
                  </>
                ) : (
                  '외부 URL은 필수예요. 전송 시 https://로 시작하는 전체 URL로 전달돼요.'
                )}
              </p>
            </div>
            <div className='flex flex-col gap-1'>
              <Label htmlFor={`${inputId}-ad-id`}>광고 식별자</Label>
              <Input
                id={`${inputId}-ad-id`}
                aria-describedby={`${inputId}-ad-id-help`}
                value={adId}
                onChange={(e) => setAdId(e.target.value)}
                placeholder='예: ad_202606_wellage'
              />
              <p
                id={`${inputId}-ad-id-help`}
                className='text-muted-foreground text-xs'
              >
                전달받은 광고 식별자가 있을 때만 입력하고, 없으면 비워두세요.
              </p>
            </div>
          </div>
        </article>

        <article className='flex min-w-0 flex-1 flex-col'>
          <div className='flex flex-col gap-4'>
            <div className='flex'>
              <div className='flex min-w-0 flex-1 flex-col gap-1'>
                <Label id={`${inputId}-isMarketing-label`} required>
                  메시지 유형
                </Label>
                <RadioGroup
                  aria-labelledby={`${inputId}-isMarketing-label`}
                  value={
                    hasSelectedMessageType ? String(formData.isMarketing) : ''
                  }
                  onValueChange={(value) => {
                    setHasSelectedMessageType(true);
                    setFormData({
                      ...formData,
                      isMarketing: value === 'true',
                    });
                  }}
                  className='flex flex-col gap-1 rounded-md border px-3 py-2'
                >
                  <div className='flex items-center gap-3'>
                    <RadioGroup.Item
                      value='true'
                      id={`${inputId}-marketing-true`}
                    />
                    <Label
                      htmlFor={`${inputId}-marketing-true`}
                      className='cursor-pointer font-normal'
                    >
                      광고성 (이벤트 홍보 등)
                    </Label>
                  </div>
                  <div className='flex items-center gap-3'>
                    <RadioGroup.Item
                      value='false'
                      id={`${inputId}-marketing-false`}
                    />
                    <Label
                      htmlFor={`${inputId}-marketing-false`}
                      className='cursor-pointer font-normal'
                    >
                      정보성
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
            <div className='flex'>
              <div className='flex min-w-0 flex-1 flex-col gap-1'>
                <Label id={`${inputId}-send-time-label`} required>
                  발송 시점
                </Label>
                <div className='flex flex-col gap-2 rounded-md border px-3 py-2'>
                  <RadioGroup
                    aria-labelledby={`${inputId}-send-time-label`}
                    value={sendTiming}
                    onValueChange={(value) =>
                      setSendTiming(value as 'immediate' | 'scheduled')
                    }
                    className='flex flex-col gap-1'
                  >
                    <div className='flex items-center gap-3'>
                      <RadioGroup.Item
                        value='immediate'
                        id={`${inputId}-send-immediate`}
                      />
                      <Label
                        htmlFor={`${inputId}-send-immediate`}
                        className='cursor-pointer font-normal'
                      >
                        즉시 발송
                      </Label>
                    </div>
                    <div className='flex items-center gap-3'>
                      <RadioGroup.Item
                        value='scheduled'
                        id={`${inputId}-send-scheduled`}
                      />
                      <Label
                        htmlFor={`${inputId}-send-scheduled`}
                        className='cursor-pointer font-normal'
                      >
                        예약 발송
                      </Label>
                    </div>
                  </RadioGroup>
                  {sendTiming === 'scheduled' && (
                    <div className='flex min-w-0 flex-col gap-1 sm:pl-7'>
                      <DateTimePicker
                        label='예약 발송 일시'
                        hideLabel
                        layout='horizontal'
                        className='w-full max-w-lg'
                        date={scheduledDate}
                        time={scheduledTime}
                        onDateSelect={(date) => {
                          setScheduledDate(date);
                          if (
                            formatDateValue(date) === minimumDate &&
                            scheduledTime < minimumTime
                          ) {
                            setScheduledTime(minimumTime);
                          }
                        }}
                        onTimeChange={setScheduledTime}
                        datePlaceholder='발송 날짜 선택'
                        minuteStep={reservation ? 1 : 5}
                        hourRange={[SEND_START_HOUR, 24]}
                        minDate={minimumDate}
                        minTime={
                          formatDateValue(scheduledDate) === minimumDate
                            ? minimumTime
                            : undefined
                        }
                      />
                      <p className='text-muted-foreground text-xs'>
                        서울 시간(KST) 기준 08:00~24:00에 예약할 수 있어요.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className='flex'>
              <div className='flex w-full flex-col gap-1'>
                <Label id={`${inputId}-targetType-label`} required>
                  발송 대상
                </Label>
                <div className='flex flex-col gap-2 rounded-md border px-3 py-2'>
                  <RadioGroup
                    aria-labelledby={`${inputId}-targetType-label`}
                    value={targetType}
                    onValueChange={(value) => {
                      setFormData({
                        ...formData,
                        targetType: value as PushNotification['targetType'],
                      });
                    }}
                    className='flex flex-col gap-1'
                  >
                    <div className='flex items-center gap-3'>
                      <RadioGroup.Item
                        value='TEST'
                        id={`${inputId}-test-true`}
                      />
                      <Label
                        htmlFor={`${inputId}-test-true`}
                        className='cursor-pointer font-normal'
                      >
                        관리자에게만 테스트 발송
                      </Label>
                    </div>
                    <div className='flex items-center gap-3'>
                      <RadioGroup.Item
                        value='ALL'
                        id={`${inputId}-test-false`}
                      />
                      <Label
                        htmlFor={`${inputId}-test-false`}
                        className='cursor-pointer font-normal'
                      >
                        푸시 알림 허용 회원 전체에게 발송
                      </Label>
                    </div>
                    <div className='flex items-center gap-3'>
                      <RadioGroup.Item
                        value='FILTERED'
                        id={`${inputId}-filtered`}
                      />
                      <Label
                        htmlFor={`${inputId}-filtered`}
                        className='cursor-pointer font-normal'
                      >
                        일부 회원에게 발송
                      </Label>
                    </div>
                  </RadioGroup>
                  {targetType === 'FILTERED' && (
                    <div className='flex min-w-0 flex-col gap-3 sm:pl-7'>
                      <p className='text-muted-foreground text-xs'>
                        조건을 하나 이상 입력해 주세요. 선택한 조건을 모두
                        충족하는 회원에게 발송해요.
                      </p>
                      <div>
                        <Label htmlFor={`${inputId}-role`} className='sr-only'>
                          회원 등급
                        </Label>
                        <Select
                          value={userRoleId}
                          onValueChange={setUserRoleId}
                        >
                          <Select.Trigger
                            id={`${inputId}-role`}
                            className='w-full shadow-none'
                          >
                            <span className='flex min-w-0 items-center gap-1'>
                              <span
                                aria-hidden='true'
                                className='text-muted-foreground'
                              >
                                등급 ·
                              </span>
                              <Select.Value>
                                {userRoleId === 'all' ? '전체' : undefined}
                              </Select.Value>
                            </span>
                          </Select.Trigger>
                          <Select.Content>
                            <Select.Item value='all'>전체 등급</Select.Item>
                            {USER_ROLES.map((role) => (
                              <Select.Item
                                key={role.id}
                                value={String(role.id)}
                                textValue={role.name}
                              >
                                <StatusBadge tone={role.tone}>
                                  {role.name}
                                </StatusBadge>
                              </Select.Item>
                            ))}
                          </Select.Content>
                        </Select>
                      </div>
                      <SearchableSelect
                        label='전공'
                        inlineLabel
                        value={major || 'ALL'}
                        onValueChange={(value) =>
                          setMajor(value === 'ALL' ? '' : value)
                        }
                        options={ALERT_MAJOR_OPTIONS}
                        placeholder='전체'
                        includeAllOption={false}
                      />
                      <SearchableSelect
                        label='학번'
                        inlineLabel
                        value={studentNumberPrefix || 'ALL'}
                        onValueChange={(value) =>
                          setStudentNumberPrefix(value === 'ALL' ? '' : value)
                        }
                        options={ALERT_STUDENT_NUMBER_OPTIONS}
                        placeholder='전체'
                        includeAllOption={false}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
            {(selectedTargetSummary || showRecipientCount) && (
              <div className='bg-muted/60 flex flex-col gap-1 rounded-md px-3 py-2'>
                {selectedTargetSummary && (
                  <p className='text-sm'>
                    <span className='text-muted-foreground mr-2 text-xs'>
                      선택한 조건
                    </span>
                    <strong className='font-medium'>
                      {selectedTargetSummary}
                    </strong>
                  </p>
                )}
                {showRecipientCount && (
                  <PushNotificationRecipientCount
                    params={{
                      isMarketing: requestData.isMarketing,
                      userRoleId: requestData.userRoleId,
                      major: requestData.major,
                      studentNumberPrefix: requestData.studentNumberPrefix,
                    }}
                  />
                )}
              </div>
            )}
          </div>
        </article>
      </section>

      <PushNotificationConfirmModal
        isOpen={isOpen}
        isLoading={isLoading}
        onClose={handleConfirmModalClose}
        onConfirm={handleConfirmModalButtonClick}
        data={requestData}
        targetDescription={targetDescription}
        isEditing={Boolean(reservation)}
        scheduledAt={scheduledAt ?? undefined}
        adId={requestData.adId ?? undefined}
      />

      <div className='flex flex-wrap justify-end gap-2'>
        <Button
          type='button'
          variant='outline'
          disabled={isLoading}
          onClick={onClose ?? handleResetButtonClick}
          className={cn('min-w-24 shadow-none', reservation && 'mr-auto')}
        >
          {reservation ? '닫기' : '입력 초기화'}
        </Button>
        <Button
          type='submit'
          variant='default'
          className='min-w-24 shadow-none'
          disabled={isLoading}
          onClick={handleApplyButtonClick}
        >
          {reservation
            ? '수정 내용 확인'
            : sendTiming === 'scheduled'
              ? '예약 내용 확인'
              : '발송 내용 확인'}
        </Button>
      </div>
    </div>
  );

  if (!reservation) return form;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmittingRef.current) onClose?.();
      }}
    >
      <Dialog.Content
        className='max-h-[90dvh] min-w-0 overflow-y-auto sm:max-w-4xl'
        showCloseButton={!isLoading}
      >
        <Dialog.Header className='pr-8'>
          <Dialog.Title>푸시 알림 예약 수정</Dialog.Title>
          <Dialog.Description>
            목록에서 확인할 수 없는 제목, 본문, 링크, 메시지 유형과 대상 조건은
            확인 후 다시 입력해 주세요.
          </Dialog.Description>
        </Dialog.Header>
        {form}
      </Dialog.Content>
    </Dialog>
  );
}
