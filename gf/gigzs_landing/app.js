const yearNode = document.getElementById('year');
if (yearNode) {
  yearNode.textContent = new Date().getFullYear().toString();
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const isMotionReduced = prefersReducedMotion.matches;

function heroHoverLight() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const handleMove = (event) => {
    const bounds = hero.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    hero.style.setProperty('--hero-pointer-x', `${x}%`);
    hero.style.setProperty('--hero-pointer-y', `${y}%`);
  };

  hero.addEventListener('pointermove', handleMove);
  hero.addEventListener('pointerleave', () => {
    hero.style.removeProperty('--hero-pointer-x');
    hero.style.removeProperty('--hero-pointer-y');
  });
}

function handleMarqueeScroll() {
  const marquee = document.querySelector('.scroll-marquee');
  const track = marquee?.querySelector('.marquee-track');
  if (!marquee || !track) return;

  const update = () => {
    const rect = marquee.getBoundingClientRect();
    const viewport = window.innerHeight;
    const progressRaw = (viewport - rect.top) / (rect.height + viewport);
    const progress = Math.min(Math.max(progressRaw, 0), 1);
    const shift = (progress - 0.5) * 20;
    const scale = 1 + progress * 0.12;
    track.style.setProperty('--marquee-shift', `${shift}%`);
    track.style.setProperty('--marquee-scale', scale.toFixed(3));
  };

  let ticking = false;
  const onScroll = () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        update();
        ticking = false;
      });
      ticking = true;
    }
  };

  update();
  window.addEventListener('scroll', onScroll);
  window.addEventListener('resize', update);
}

function handleStickyModules() {
  const modules = document.querySelectorAll('.stacked-modules .module');
  if (!modules.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-active');
        } else {
          entry.target.classList.remove('is-active');
        }
      });
    },
    { threshold: [0.35, 0.6] },
  );

  modules.forEach((module) => observer.observe(module));
}

function createGravityField() {
  const canvas = document.getElementById('gravity-field');
  const hero = document.querySelector('.hero');
  if (!canvas || !hero || isMotionReduced) return;
  const ctx = canvas.getContext('2d');
  const state = {
    particles: [],
    pointer: { x: hero.clientWidth / 2, y: hero.clientHeight / 2, active: false },
    scrollRatio: 0,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    width: hero.clientWidth,
    height: hero.clientHeight,
  };

  const resize = () => {
    state.width = hero.clientWidth;
    state.height = hero.clientHeight;
    canvas.width = state.width * state.dpr;
    canvas.height = state.height * state.dpr;
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;
  };

  const createParticle = (index) => ({
    x: Math.random() * state.width,
    y: Math.random() * state.height,
    vx: 0,
    vy: 0,
    size: Math.random() * 2.4 + 0.6,
    drift: Math.random() * 2 * Math.PI,
    baseHue: 150 + (index % 50),
  });

  const repopulate = () => {
    const count = state.width < 600 ? 32 : 70;
    state.particles = Array.from({ length: count }, (_, idx) => createParticle(idx));
  };

  resize();
  repopulate();

  const pointerMove = (event) => {
    const bounds = hero.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const inside = x >= 0 && y >= 0 && x <= bounds.width && y <= bounds.height;
    state.pointer.active = inside;
    if (inside) {
      state.pointer.x = x;
      state.pointer.y = y;
    }
  };

  hero.addEventListener('pointermove', pointerMove);
  hero.addEventListener('pointerdown', pointerMove);
  hero.addEventListener('pointerleave', () => {
    state.pointer.active = false;
  });

  window.addEventListener('scroll', () => {
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    state.scrollRatio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    document.documentElement.style.setProperty('--scroll-ratio', state.scrollRatio.toFixed(3));
  });

  window.addEventListener('resize', () => {
    resize();
    repopulate();
  });

  const drawConnections = () => {
    for (let i = 0; i < state.particles.length; i += 1) {
      for (let j = i + 1; j < state.particles.length; j += 1) {
        const a = state.particles[i];
        const b = state.particles[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance < 120) {
          const opacity = 0.05 + (1 - distance / 120) * 0.12;
          ctx.strokeStyle = `hsla(${180 + state.scrollRatio * 80}, 70%, 70%, ${opacity})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
  };

  const clampWithinHero = (particle) => {
    if (particle.x < 0) {
      particle.x = 0;
      particle.vx *= -0.5;
    } else if (particle.x > state.width) {
      particle.x = state.width;
      particle.vx *= -0.5;
    }

    if (particle.y < 0) {
      particle.y = 0;
      particle.vy *= -0.5;
    } else if (particle.y > state.height) {
      particle.y = state.height;
      particle.vy *= -0.5;
    }
  };

  const step = (time) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(state.dpr, state.dpr);
    ctx.globalCompositeOperation = 'lighter';

    state.particles.forEach((particle) => {
      const wave = Math.sin(time * 0.0005 + particle.drift);
      particle.vx += wave * 0.03;
      particle.vy += Math.cos(time * 0.0004 + particle.drift) * 0.03;

      if (state.pointer.active) {
        const dx = state.pointer.x - particle.x;
        const dy = state.pointer.y - particle.y;
        const dist = Math.hypot(dx, dy) || 1;
        const force = Math.min(80 / dist, 0.8);
        particle.vx -= (dx / dist) * force;
        particle.vy -= (dy / dist) * force;
      }

      const scrollForce = (state.scrollRatio - 0.5) * 0.03;
      particle.vy += scrollForce;

      particle.vx *= 0.96;
      particle.vy *= 0.96;
      particle.x += particle.vx;
      particle.y += particle.vy;
      clampWithinHero(particle);

      const hue = particle.baseHue + state.scrollRatio * 90;
      const gradient = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, particle.size * 8);
      gradient.addColorStop(0, `hsla(${hue}, 80%, 75%, 0.8)`);
      gradient.addColorStop(1, `hsla(${hue + 40}, 90%, 40%, 0)`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * 3, 0, Math.PI * 2);
      ctx.fill();
    });

    drawConnections();
    ctx.restore();
    requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

heroHoverLight();
handleMarqueeScroll();
handleStickyModules();
createGravityField();

prefersReducedMotion.addEventListener('change', () => {
  if (!prefersReducedMotion.matches) {
    createGravityField();
  }
});

