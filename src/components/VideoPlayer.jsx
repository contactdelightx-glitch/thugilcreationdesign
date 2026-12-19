import { useEffect, useRef, useState } from 'react';
import 'plyr/dist/plyr.css';
import plyrIcons from 'plyr/dist/plyr.svg?url'; // the control icons come with the site, not from an outside server

const SKIP = 20; // seconds: the back / forward buttons and the left / right arrow keys

/**
 * Plays a course video. The streams are HLS (.m3u8) with several qualities: hls.js plays them (loaded only when a
 * video is actually opened) and Plyr gives the controls, including a Quality menu (Auto, or one fixed quality),
 * back / forward 20 seconds, speed and fullscreen. Phones whose browser cannot use hls.js play the stream natively.
 * A change of `url` switches to the new video.
 *   resumeAt     start from this second
 *   onTime       ({ time, duration }) while playing
 *   onPause      ({ time, duration }) when paused or finished
 *   onEnded      when the video reaches its end
 */
export default function VideoPlayer({ url, poster, autoPlay = true, resumeAt = 0, onTime, onPause, onEnded }) {
  const hostRef = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | error
  const keep = useRef({});
  keep.current = { resumeAt, onTime, onPause, onEnded };

  useEffect(() => {
    // Plyr moves the <video> into its own wrapper, so the video is made and removed by hand, not by React
    const host = hostRef.current;
    const v = document.createElement('video');
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    if (poster) v.poster = poster;
    host.replaceChildren(v);

    let hls;
    let player;
    let gone = false;
    setState('loading');
    const fail = () => !gone && setState('error');
    const info = () => ({ time: v.currentTime, duration: v.duration || 0 });
    const onTimeUpdate = () => keep.current.onTime?.(info());
    const onPaused = () => keep.current.onPause?.(info());
    const onEnd = () => { keep.current.onPause?.(info()); keep.current.onEnded?.(); };
    v.addEventListener('timeupdate', onTimeUpdate);
    v.addEventListener('pause', onPaused);
    v.addEventListener('ended', onEnd);

    const ready = () => {
      if (gone) return;
      setState('ready');
      const at = keep.current.resumeAt;
      if (at > 3 && v.duration && at < v.duration - 3) v.currentTime = at;
      if (autoPlay) v.play().catch(() => {}); // a blocked autoplay still leaves the controls
    };

    // the controls: Quality only when the stream really has more than one
    const makePlayer = (Plyr, heights = [], onQuality) => {
      const quality = heights.length > 1 ? { default: 0, options: [0, ...heights], forced: true, onChange: onQuality } : undefined;
      player = new Plyr(v, {
        controls: ['play-large', 'rewind', 'play', 'fast-forward', 'progress', 'current-time', 'duration', 'mute', 'volume', 'settings', 'fullscreen'],
        settings: quality ? ['quality', 'speed'] : ['speed'],
        seekTime: SKIP,
        quality,
        iconUrl: plyrIcons,
        blankVideo: '',
        speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 2] },
        i18n: { rewind: `Back ${SKIP} seconds`, fastForward: `Forward ${SKIP} seconds`, qualityLabel: { 0: 'Auto' }, quality: 'Quality' },
        keyboard: { focused: true, global: false },
        tooltips: { controls: true, seek: true },
        clickToPlay: true,
        invertTime: false,
        fullscreen: { enabled: true, iosNative: true },
      });
    };

    const isHls = /\.m3u8(\?|$)|\/bcdn_token=/i.test(url);
    Promise.all([import('plyr'), isHls ? import('hls.js') : Promise.resolve(null)]).then(([{ default: Plyr }, hlsModule]) => {
      if (gone) return;
      const Hls = hlsModule?.default;
      if (Hls && Hls.isSupported()) {
        hls = new Hls();
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (gone) return;
          // the qualities on offer, best first
          const heights = [...new Set(hls.levels.map((l) => l.height).filter(Boolean))].sort((a, b) => b - a);
          makePlayer(Plyr, heights, (q) => { hls.currentLevel = q === 0 ? -1 : hls.levels.findIndex((l) => l.height === q); }); // -1 = automatic
          v.addEventListener('loadeddata', ready, { once: true });
        });
        hls.on(Hls.Events.ERROR, (_e, data) => data.fatal && fail());
        hls.loadSource(url);
        hls.attachMedia(v);
      } else {
        // a plain file, or a browser that plays the stream itself
        makePlayer(Plyr);
        v.src = url;
        v.addEventListener('loadeddata', ready, { once: true });
        v.addEventListener('error', fail, { once: true });
      }
    }).catch(fail);

    return () => {
      gone = true;
      v.removeEventListener('timeupdate', onTimeUpdate); v.removeEventListener('pause', onPaused); v.removeEventListener('ended', onEnd);
      try { hls?.destroy(); } catch { /* already gone */ }
      try { player?.destroy(); } catch { /* already gone */ }
      v.pause(); v.removeAttribute('src'); v.load();
      host.replaceChildren();
    };
  }, [url, poster, autoPlay]);

  return (
    <div className="video-wrap">
      <div className="video-stage">
        <div className="video-host" ref={hostRef} />
        {state === 'loading' && <div className="video-msg" role="status" aria-label="Loading the video"><span className="video-spinner" aria-hidden="true" /></div>}
        {state === 'error' && <div className="video-msg error">This video couldn’t be played right now. Please try again in a moment.</div>}
      </div>
    </div>
  );
}
