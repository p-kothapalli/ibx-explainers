// IBX stage layout (data-layout="stage"; see stage.css). The story step in the middle of the screen is active: it is drawn at
// full strength and lights the stage parts its data-focus names. Without this script every step and part shows in full.
// One block scope, so these names never clash with the kit's script or a page's own.
{
  const story = document.querySelector('.story');
  const stage = story?.querySelector('.story-stage');
  const steps = story ? [...story.querySelectorAll('.story-steps > [data-step]')] : [];
  if (stage && steps.length) {
    document.documentElement.classList.add('js-stage');
    const parts = [...stage.querySelectorAll('[data-part]')];
    const activate = (step) => {
      const focus = (step.dataset.focus ?? '').split(' ').filter(Boolean);
      for (const s of steps) s.classList.toggle('is-active', s === step);
      stage.dataset.focus = focus.join(' ');
      stage.classList.toggle('has-focus', focus.length > 0);
      for (const p of parts) p.classList.toggle('is-on', p.dataset.part.split(' ').some((k) => focus.includes(k)));
    };
    // a thin band across the middle of the screen; the step crossing it is the one being read
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).at(-1);
      if (hit) activate(hit.target);
    }, { rootMargin: '-45% 0px -45% 0px' });
    for (const s of steps) io.observe(s);
    activate(steps[0]);
  }
}
