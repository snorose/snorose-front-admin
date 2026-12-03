type ModalMemberNicknameProps = {
  nickname: string;
  studentNumber?: string;
};

export default function ModalMemberNickname({
  nickname,
  studentNumber,
}: ModalMemberNicknameProps) {
  return (
    <span className='text-sm font-normal text-blue-600'>
      {nickname}
      {studentNumber?.trim() ? ` (${studentNumber.trim()})` : ''}
    </span>
  );
}
