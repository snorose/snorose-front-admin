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

- 화면이나 공통 UI를 추가·수정하는 작업에서는 [`snorose-admin-ui` 스킬](.agents/skills/snorose-admin-ui/SKILL.md)을 적용한다. 페이지, 목록 테이블, 폼, 모달의 레이아웃과 표시 형식 변경을 포함한다.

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
