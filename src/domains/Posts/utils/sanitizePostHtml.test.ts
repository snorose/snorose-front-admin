import { expect, test } from 'vitest';

import { sanitizePostHtml } from './sanitizePostHtml';

test('기존 게시글의 본문, 이미지, 링크 및 편집기 서식을 유지한다', () => {
  const root = document.createElement('div');
  root.innerHTML = sanitizePostHtml(
    '<p style="text-align:center; position:fixed"><strong>본문</strong><span style="color:red;background-color:yellow;display:none">강조</span><a href="https://snorose.com">링크</a><img src="https://example.com/photo.png"></p>'
  );

  expect(root.querySelector('strong')).toHaveTextContent('본문');
  expect(root.querySelector('p')).toHaveStyle({ textAlign: 'center' });
  expect(root.querySelector('p')?.style.position).toBe('');
  expect(root.querySelector('span')).toHaveStyle({
    color: 'rgb(255, 0, 0)',
    backgroundColor: 'rgb(255, 255, 0)',
  });
  expect(root.querySelector('span')?.style.display).toBe('');
  expect(root.querySelector('a')).toHaveAttribute(
    'href',
    'https://snorose.com'
  );
  expect(root.querySelector('img')).toHaveAttribute(
    'src',
    'https://example.com/photo.png'
  );
});

test('지원하는 임베드만 고정된 샌드박스로 렌더링한다', () => {
  const supported = [
    'https://www.youtube.com/embed/abc',
    'https://www.instagram.com/p/abc/embed/',
    'https://www.tiktok.com/embed/v2/123',
    'https://platform.twitter.com/embed/Tweet.html?id=123',
    'https://tv.naver.com/embed/123',
  ];
  const unsupported = [
    'https://example.com/embed/abc',
    'https://www.youtube.com/watch?v=abc',
    'http://www.youtube.com/embed/abc',
    'https://www.youtube.com:444/embed/abc',
    '/embed/abc',
  ];
  const root = document.createElement('div');
  root.innerHTML = sanitizePostHtml(
    [...supported, ...unsupported]
      .map(
        (src) =>
          `<iframe src="${src}" style="width:100%;height:500px" sandbox="allow-popups" srcdoc="기존 본문"></iframe>`
      )
      .join('')
  );

  const frames = [...root.querySelectorAll('iframe')];
  expect(frames.map((frame) => frame.src)).toEqual(supported);
  for (const frame of frames) {
    expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin');
    expect(frame).not.toHaveAttribute('srcdoc');
    expect(frame).not.toHaveAttribute('style');
  }
});
