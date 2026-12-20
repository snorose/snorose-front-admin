export function PeriodRange({ start, end }: { start: string; end: string }) {
  return (
    <span className='whitespace-normal tabular-nums'>
      <span className='whitespace-nowrap'>{start}</span>{' '}
      <span className='whitespace-nowrap'>~ {end}</span>
    </span>
  );
}
