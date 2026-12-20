# snorose-front-admin 에이전트 지침

## Git

- 커밋 메시지는 `tag: 한국어 설명` 또는 `tag(scope): 한국어 설명` 형식을 사용한다.
- 허용 커밋 태그는 `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `merge`이다.
- 사용자가 명시적으로 영어를 요청하지 않는 한 커밋 메시지 본문에 영어 설명을 쓰지 않는다.
- 커밋 전 `.husky/commit-msg`와 최근 커밋 메시지를 확인하고, 최종 메시지가 한국어인지 검증한다.

## PR

- PR을 생성하거나 수정하기 전에 반드시 `.github/pull_request_template.md`와 `.github/labeler.yml`을 읽는다.
- PR 제목은 자동 라벨 규칙에 맞게 반드시 `tag: 한국어 제목` 형식을 사용한다.
- `tag:` 접두사가 빠진 제목으로 PR을 생성하지 않는다.
- PR 본문은 저장소 PR 템플릿의 섹션 구조를 유지한다.
- 사용자가 다른 대상 브랜치를 지정하지 않으면 `dev`를 기본 대상 브랜치로 사용한다.

## UI 구현

### 작업 전 확인

- UI를 추가하거나 수정하기 전에 다음 위치에서 기존 구현을 확인한다.
  - `src/shared/components/ui`: 버튼, 입력창, 테이블, 다이얼로그 등 기본 UI
  - `src/shared/components`: 페이지 헤더, 검색 필터, 페이지 이동 등 공통 UI
  - `src/domains/<도메인>/components`: 도메인 전용 UI
- 유사한 기존 화면을 확인하고, 재사용할 컴포넌트를 정한 뒤 구현한다.
- 기존 화면들의 구현이 다르면 임의로 하나를 기준으로 삼지 말고, 공통 컴포넌트의 API와 아래 규칙을 우선한다.

### 공통 컴포넌트 사용

- 페이지 제목과 설명은 `PageHeader`를 사용한다.
- 섹션 제목은 `SectionTitle` 또는 `SectionTitleWithCount`를 사용한다.
- 결과 개수는 `ResultCount`, 페이지 이동은 `PaginationBar`를 사용한다.
- 목록 헤더에 조회 건수나 새로고침을 표시할 때는 섹션 제목을 왼쪽에, 조회 건수와 공통 `RefreshButton`을 오른쪽에 배치한다. 두 항목을 함께 표시할 때는 조회 건수, 새로고침 순으로 배치한다.
- 버튼, 입력창, 테이블 등은 `src/shared/components/ui`의 컴포넌트를 사용한다.
- 단순 확인 모달은 `ConfirmModal`을 우선 검토한다.
- 새 모달은 공통 `Dialog`를 기반으로 구현한다.
- 로딩·오류·빈 목록 표시는 `TableStateRow`의 적용 가능 여부를 확인한다.

### 스타일과 확장

- `src/index.css`에 정의된 색상·테마 토큰을 우선 사용한다.
- 목록 테이블의 ID, 카테고리, 분류 열은 헤더와 본문 셀 모두 가운데 정렬한다. 숫자 ID 셀에는 공통 `Table.Cell`의 `numeric-id` variant를 사용한다. 열 이름은 `ID`로 표기하고, 대상 구분이 필요하면 `게시글 ID`, `댓글 ID`처럼 대상을 앞에 표시한다.
- 게시판처럼 짧은 분류 값을 표시하는 열은 내용에 맞게 너비를 잡고, 긴 이름은 한 줄 말줄임표로 표시해도 전체 이름을 확인할 수 있게 한다. [공지 관리](src/domains/Notices/components/NoticeTable.tsx) (`/notices/general`)를 참고한다.
- 목록 테이블에서 행별 작업을 제공할 때는 맨 오른쪽 열의 헤더를 `관리`로 표시하고 헤더와 본문 셀을 가운데 정렬한다. 행별 수정·삭제를 메뉴로 제공할 때는 공통 `DropdownMenu`를 사용한다. 수정은 일반 메뉴 항목, 삭제는 `destructive` 항목으로 표시하고 삭제 확인 모달을 연다. 행 클릭으로 상세를 펼치는 목록에서는 메뉴 조작과 행 선택을 독립적으로 처리한다.
  - 근거 이슈는 [#705](https://github.com/snorose/snorose-front-admin/issues/705)다.
  - 참고 화면
    - [FAQ 관리](src/domains/Faqs/components/FaqTable.tsx) (`/report/faq`)
    - [팝업 관리](src/domains/Operation/components/PopupManagementTable.tsx) (`/operation/popup`)
    - [포인트 미지급 일정 관리](src/domains/Points/components/PointFreezeListSection.tsx) (`/point/freeze`)
    - [시험후기 작성 기간 설정](src/domains/Reviews/components/ExamReviewPeriodListSection.tsx) (`/reviews/exam-period`)
    - [서버 점검 일정 조회](src/domains/Operation/components/MaintenanceListSection.tsx) (`/operation/server-maintenance`)
    - [공지 관리](src/domains/Notices/components/NoticeTable.tsx) (`/notices/general`)
- 목록 테이블에 작성자 닉네임을 표시할 때는 게시글·댓글 관리와 동일하게 작성자 열의 너비를 `120px`로 지정하고, 넘치는 이름은 한 줄 말줄임표로 표시한다. 말줄임 처리를 적용해도 전체 이름을 확인할 수 있게 한다.
- 관리 목록의 제목과 내용, 숫자 ID, 일시는 본문 글꼴(Pretendard)과 13px 크기로 표시한다. 제목은 본문색과 중간 굵기(500)를 사용한다. 내용 미리보기, 작성자, 통계 값, 발송 시점 등 목록의 일반 데이터는 본문색으로 표시한다. 시작·종료 일시는 같은 행의 제목과 같은 스타일로 표시하고, 제목 링크·버튼의 호버 표시는 유지한다.
- 목록 테이블에서 날짜와 시간을 함께 표시하는 열은 `작성 일시`, `생성 일시`, `수정 일시`, `삭제 일시`처럼 표기하고 헤더와 본문 셀을 가운데 정렬한다. 본문은 공통 `formatDateTimeToMinutes`로 `YYYY-MM-DD HH:mm` 형식의 24시간제 일시를 한 줄에 표시한다. 기존 화면의 기준 시간대로 변환이 필요한 값은 변환한 뒤 포맷한다.
  - 회원 상세의 포인트 이력과 시험후기 다운로드 이력은 기존 ID 및 일시 표시 형식을 유지한다.
  - 작성·생성·수정·삭제 일시처럼 기록을 표시하는 셀에는 공통 `Table.Cell`의 `date-time` variant를 사용한다. `numeric-id`와 `date-time`은 본문 글꼴(Pretendard)을 상속하고 13px, 일반 굵기(400), 기본 자간, `tabular-nums`를 사용한다. 목록 데이터의 회색 글자색은 ID와 작성·생성·수정·삭제 등 기록 일시에 사용한다. 공통 `text-table-metadata` 토큰으로 보조 텍스트보다 한 단계 진하게 표시한다.
  - 특정 기간 동안 적용되는 항목은 목록에서 시작과 종료를 공통 `PeriodRange`로 묶어 `시작 ~ 종료` 한 열에 표시한다. 열 제목은 `미지급 기간`, `작성 기간`, `점검 기간`, `집계 기간`, `게시 기간`처럼 적용 대상을 드러낸다. 날짜 단위로 적용되는 항목은 양쪽 날짜를, 시각 단위로 적용되는 항목은 양쪽 날짜와 시각을 함께 표시한다. 기간은 같은 행 제목의 글꼴, 크기, 굵기, 색상과 맞추고 `tabular-nums`를 적용한다. 등록·수정 폼은 시작과 종료를 각각 입력한다. [포인트 미지급 일정 관리](src/domains/Points/components/PointFreezeListSection.tsx), [시험후기 작성 기간 설정](src/domains/Reviews/components/ExamReviewPeriodListSection.tsx), [서버 점검 일정 조회](src/domains/Operation/components/MaintenanceListSection.tsx), [시험후기 현황 집계 기간 관리](src/domains/Reviews/components/ExamReviewAdminStatusPeriodList.tsx)를 참고한다.
  - 게시 기간과 예약 발송 일시처럼 해당 행의 주요 일정도 제목과 같은 글꼴, 크기, 굵기, 색상으로 표시하고 날짜 형식과 `tabular-nums`를 유지한다. [팝업 관리의 게시 기간](src/domains/Operation/components/PopupManagementTable.tsx) (`/operation/popup`)과 [푸시 알림 발송 이력의 발송 시점](src/domains/Alerts/components/PushNotificationHistorySection.tsx) (`/operation/push-notification`)을 참고한다. 발송 시점이 `즉시 발송`이면 일반 굵기의 본문색으로 표시한다.
  - ID와 일시 표시는 [게시글 관리](src/domains/Posts/components/PostTableRow.tsx) (`/posts/manage`)를 참고한다.
- 기존 `variant`와 `size`로 표현할 수 있는 스타일을 페이지의 `className`으로 반복해서 덮어쓰지 않는다.
- 모달에서 헤더나 필터를 고정하고 이력 목록만 스크롤하는 경우, 고정 영역 아래에 구분선을 사용한다. 입력·확인 모달과 전체가 함께 스크롤되는 모달은 여백으로 헤더와 본문을 구분한다.
- 기존 컴포넌트로 요구사항을 충족하기 어려우면 `props` 또는 `variant` 확장을 먼저 검토한다.
- 여러 도메인에서 사용하는 UI는 `src/shared/components`에, 특정 도메인에서만 사용하는 UI는 해당 도메인에 둔다.
- 공통 컴포넌트를 변경하면 기존 사용처에 미치는 영향을 확인한다.
- 작업 범위 밖의 기존 화면까지 일괄 변경하지 않는다.

## 배럴 파일과 import

- 도메인 모듈은 `src/domains/<도메인>/components`, `hooks`, `utils`, `constants` 등 역할별 폴더의 `index.ts`를 통해 내보내고 가져온다.
- 폴더 외부에서 가져올 때는 개별 파일 경로 대신 `@/domains/<도메인>/<역할>` 경로를 사용한다. 같은 도메인이라도 다른 역할의 폴더에서 가져올 때는 이 규칙을 적용한다.
- 도메인 루트의 `@/domains/<도메인>`에 모든 역할을 합쳐서 가져오지 않는다.
- 필요한 항목이 배럴 파일에 없으면 해당 역할 폴더의 `index.ts`에 export를 추가한다. 배럴 파일이 없으면 생성한다.
- 같은 경로에서 가져오는 항목은 하나의 import로 묶고, 타입에는 `type`을 명시한다.
- 배럴 파일에서는 공개할 항목을 명시적으로 재수출한다. 내부 구현이나 테스트 파일까지 일괄적으로 노출하지 않는다.
- 배럴 파일이 재수출하는 내부 파일에서는 자기 폴더의 배럴을 가져오지 않는다. 같은 폴더 내부 참조는 상대 경로로 직접 가져와 순환 의존성을 방지한다.
- `src/shared`도 `@/shared/components`, `@/shared/components/ui`, `@/shared/hooks`, `@/shared/utils` 등 역할별 배럴 경로를 사용한다.
- 새로 작성하거나 수정하는 import에 적용하고, 작업 범위 밖의 import는 일괄 변경하지 않는다.

예시:

```ts
import {
  MemberEmailInfoTooltip,
  MemberInfoEditForm,
} from '@/domains/MemberInfo/components';
import { MEMBER_INFO_EDIT_FORM_ID } from '@/domains/MemberInfo/constants';
import {
  type MemberEditFormErrors,
  convertUserRoleIdToEnum,
  createMemberDiffPayload,
  formatDisplayValue,
  validateMemberEditForm,
} from '@/domains/MemberInfo/utils';
```
