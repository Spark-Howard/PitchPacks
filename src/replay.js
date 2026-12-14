export const openingClips = {
  'gotze-2014': { start: 14, seconds: 15 },
  'james-2014': { start: 7, seconds: 16 },
  'pavard-2018': { start: 0, seconds: 15 },
  'chadli-2018': { start: 0, seconds: 16 },
  'vanpersie-2014': { start: 2, seconds: 16 },
  'zidane-1998': { start: 5, seconds: 15 },
  'iniesta-2010': { start: 102, seconds: 17 },
};

export function createReplayFrame(card, clip) {
  const frame = document.createElement('iframe');
  const url = new URL('https://player.bilibili.com/player.html');
  url.search = new URLSearchParams({
    bvid: card.moment.bvid,
    p: '1',
    autoplay: '1',
    danmaku: '0',
    high_quality: '1',
    ...(clip ? { t: String(clip.start), muted: '1' } : {}),
  });
  frame.title = card.name + ' · ' + card.highlight;
  frame.allow = 'autoplay; fullscreen; picture-in-picture';
  frame.allowFullscreen = true;
  frame.src = url.href;
  return frame;
}

export function playOpeningReplay(stage, card, clip, finish) {
  const scene = stage.querySelector('.opening-replay-scene');
  const screen = scene.querySelector('.opening-replay-screen');
  const frame = createReplayFrame(card, clip);
  const duration = clip.seconds * 1000;
  let playbackTimer;

  function beginWindow() {
    if (playbackTimer !== undefined) return;
    clearTimeout(loadTimer);
    stage.style.setProperty('--replay-time', duration + 'ms');
    stage.classList.add('is-replay-playing');
    playbackTimer = setTimeout(finish, duration);
  }

  // The provider reports page load but exposes no playback-position events.
  frame.addEventListener('load', beginWindow, { once: true });
  const loadTimer = setTimeout(beginWindow, 5500);
  screen.append(frame);
  scene.hidden = false;
  stage.dataset.phase = 'replay';
  const chapters = stage.querySelectorAll('.opening-chapters li');
  chapters.forEach((chapter, index) => {
    const current = index === chapters.length - 1;
    chapter.classList.toggle('is-current', current);
    chapter.classList.toggle('is-complete', !current);
  });

  return () => {
    clearTimeout(loadTimer);
    clearTimeout(playbackTimer);
    frame.removeEventListener('load', beginWindow);
    frame.remove();
  };
}
