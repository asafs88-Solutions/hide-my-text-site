(() => {
  for (const section of document.querySelectorAll('[data-comparison]')) {
    const [source, copy] = section.querySelectorAll('video');
    const clips = [source, copy];
    const [play, replay] = section.querySelectorAll('button');
    const slider = section.querySelector('input');
    const time = section.querySelector('output');
    const note = section.querySelector('[role=status]');
    let frame, duration = 0, active = false, pending = 0;
    const ready = () => {
      if (!clips.every(v => Number.isFinite(v.duration) && v.duration > 0)) return;
      duration = Math.min(...clips.map(v => v.duration));
      slider.max = duration;
      slider.disabled = play.disabled = replay.disabled = false;
      readout();
    };
    function readout() {
      const pos = Math.min(source.currentTime,duration);
      slider.value = pos;
      const label = pos.toFixed(1) + ' of ' + duration.toFixed(1) + ' seconds';
      slider.setAttribute('aria-valuetext', label);
      time.textContent = pos.toFixed(1) + ' / ' + duration.toFixed(1) + ' s';
    }
    function pause() {
      ++pending;
      cancelAnimationFrame(frame);
      active = false;
      clips.forEach(v => v.pause());
      play.textContent = 'Play both';
    }
    function sync() {
      if (!active) return;
      if (source.currentTime >= duration - .016 || clips.some(v => v.ended)) {
        pause();
        play.textContent = 'Replay both';
      } else {
        if (!copy.seeking && Math.abs(source.currentTime - copy.currentTime) > .055) copy.currentTime = source.currentTime;
        frame = requestAnimationFrame(sync);
      }
      readout();
    }
    function seek(to) {
      clips.forEach(v => { v.currentTime = to; });
      readout();
    }
    async function start() {
      const token = ++pending;
      note.textContent = '';
      active = true;
      play.textContent = 'Pause both';
      if (source.currentTime >= duration - .04 || clips.some(v => v.ended)) seek(0);
      try {
        await Promise.all(clips.map(v => v.play()));
        if (pending === token) sync();
      } catch {
        if (pending === token) {
          pause();
          note.textContent = 'Playback paused. Try Play both again or use the individual video links.';
        }
      }
    }
    play.onclick = () => active ? pause() : start();
    replay.onclick = () => { pause(); seek(0); start(); };
    slider.oninput = () => { pause(); seek(Number(slider.value)); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    for (const v of clips) {
      v.muted = true;
      v.addEventListener('loadedmetadata', ready);
      v.addEventListener('ended', () => { pause(); play.textContent = 'Replay both'; readout(); });
      v.addEventListener('error', () => {
        pause();
        note.textContent = 'One clip could not load. Open each video using the links below.';
      });
    }
    ready();
  }
})();
