import DOMPurify from 'dompurify';

import {
  normalizeNoticeColor,
  normalizeNoticeEmbedSrc,
} from '@/domains/Notices/utils';

export function sanitizePostHtml(html: string) {
  const content = document.createElement('div');
  content.append(
    DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        'iframe',
        'a',
        'img',
        'p',
        'br',
        'span',
        'b',
        'strong',
        'i',
        'u',
      ],
      ALLOWED_ATTR: ['src', 'href', 'style'],
      ALLOW_DATA_ATTR: false,
      RETURN_DOM_FRAGMENT: true,
    })
  );

  content.querySelectorAll<HTMLElement>('[style]').forEach((element) => {
    const { textAlign, color, backgroundColor } = element.style;
    element.removeAttribute('style');
    if (
      element.tagName === 'P' &&
      ['left', 'center', 'right', 'justify'].includes(textAlign)
    ) {
      element.style.textAlign = textAlign;
    }
    if (element.tagName === 'SPAN') {
      element.style.color = normalizeNoticeColor(color);
      element.style.backgroundColor = normalizeNoticeColor(backgroundColor);
    }
  });

  content.querySelectorAll('iframe').forEach((frame) => {
    const src = normalizeNoticeEmbedSrc(frame.getAttribute('src') ?? '');
    if (!src) {
      frame.remove();
      return;
    }

    const url = new URL(src);
    if (
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      ['www.platform.twitter.com', 'www.tv.naver.com'].includes(url.hostname)
    ) {
      frame.remove();
      return;
    }

    frame.setAttribute('src', url.href);
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.setAttribute('allowfullscreen', '');
  });

  return content.innerHTML;
}
