(() => {
  const tour = document.querySelector('.tour');
  const visual = tour.querySelector('.tour-visual');
  const slot = tour.querySelector('.tour-canvas');
  const list = [...tour.querySelectorAll('.chapters li')];
  const count = tour.querySelector('.tour-count');
  const number = tour.querySelector('.visual-number');
  const leader = tour.querySelector('.leader');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const enqueue = src => new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = src; script.onload = resolve; script.onerror = reject;
    document.head.append(script);
  });
  const canvas = document.createElement('canvas');
  let library, model, scale, width, height, queued = 0, active = -1, changedAt, previous, slow, cooldown, starting = false, lost = false, stillSteps = false;
  const visible = () => {
    const bounds = tour.getBoundingClientRect();
    return bounds.top < innerHeight && bounds.bottom > 0;
  };
  function stop() {
    if (queued) cancelAnimationFrame(queued);
    queued = 0;
    if (model) model.dispose();
    model = null;
    canvas.remove();
    const bounds = tour.getBoundingClientRect();
    const wasPinned = tour.hasAttribute('data-live') && bounds.top < 0 && bounds.bottom > 0;
    tour.removeAttribute('data-live');
    number.textContent = '03';
    if(wasPinned) tour.scrollIntoView({behavior:'instant'});
  }
  function paint() {
    queued = 0;
    const time = performance.now();
    if (!model || document.hidden || !visible()) { previous = 0; return; }
    const bounds = tour.getBoundingClientRect();
    const p = Math.max(0,Math.min(1,-bounds.top / Math.max(1,bounds.height-innerHeight)));
    if (p !== changedAt && previous && time > cooldown) {
      slow = time - previous > 34 ? slow + 1 : Math.max(0,slow-1);
      if (slow >= 5 && !stillSteps) {
        if (scale > .55) scale = Math.max(.55,scale*.72);
        else stillSteps = true;
        width = 0; slow = 0; cooldown = time+380;
      }
    }
    changedAt = p;
    const w = visual.clientWidth, h = visual.clientHeight;
    if(!w || !h) return;
    const resized = w!==width || h!==height;
    if(resized) { model.resize(w,h,scale,innerWidth>=1000); width=w; height=h; }
    tour.style.setProperty('--progress',p);
    previous = time;
    const chapter = Math.round(p*2);
    // Under sustained load, show three still poses instead of redrawing on every scroll tick.
    if(stillSteps && !resized && chapter===active) return;
    const {i,x,y} = model.draw(stillSteps?chapter/2:p,undefined,scale<.8);
    if (i !== active) {
      list.forEach((item,j) => item.classList.toggle('is-active',i===j));
      const n = `0${i+1}`;
      count.textContent = `${n} / 03`; number.textContent = n;
      leader.querySelector('span').textContent = list[i].dataset.part;
      active = i;
    }
    leader.style.setProperty('--x',`${x}%`);
    leader.style.setProperty('--y',`${y}%`);
  }
  const schedule = () => { if(model && !queued && !document.hidden) queued = requestAnimationFrame(paint); };
  async function start() {
    if (starting || model || motion.matches || lost) return;
    starting = true;
    try {
      const context = canvas.getContext('webgl2',{alpha:true,antialias:true});
      if(!context) return;
      library ||= (async () => {
        await enqueue('three.min.js');
        await Promise.all([enqueue('clipper.js'),document.fonts.load('900 136px Barlow')]);
      })();
      await library;
      if (motion.matches || lost || !document.documentElement.contains(tour)) return;
      model = createClipper(canvas,context);
      slot.append(canvas);
      active=-1; scale=Math.min(devicePixelRatio,1.25); width=height=previous=slow=cooldown=0; stillSteps=false;
      tour.dataset.live = '';
      if (visible()) paint();
    } catch (error) {
      stop();
      console.warn('Pulso: se muestra la lámina estática.',error);
    } finally { starting = false; }
  }
  canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault(); lost = true; stop();
  });
  canvas.addEventListener('webglcontextrestored',() => { lost = false; if(visible()) start(); });
  motion.addEventListener('change',() => { if(motion.matches) stop(); else if(visible()) start(); });
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  const nearby = new IntersectionObserver(entries => {
    if(entries[0].isIntersecting) { start(); schedule(); }
  },{rootMargin:'300px'});
  nearby.observe(tour);
})();
