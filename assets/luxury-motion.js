(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Smooth Scroll Reveal Choreography
  const revealNodes = [...document.querySelectorAll('[data-reveal]')];
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    document.querySelectorAll('[data-stagger]').forEach((container) => {
      [...container.children].forEach((child, idx) => {
        child.style.setProperty('--reveal-delay', `${Math.min(idx * 75, 450)}ms`);
        child.classList.add('reveal-child');
      });
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    revealNodes.forEach((node) => revealObserver.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-revealed'));
  }

  // 2. Curated Category Tabs
  document.addEventListener('click', (event) => {
    const tabBtn = event.target.closest('[data-curated-tab-btn]');
    if (!tabBtn) return;
    const root = tabBtn.closest('[data-curated-tabs]');
    if (!root) return;
    const idx = tabBtn.dataset.curatedTabBtn;

    root.querySelectorAll('[data-curated-tab-btn]').forEach((btn) => {
      const active = btn === tabBtn;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    root.querySelectorAll('[data-curated-tab-panel]').forEach((panel) => {
      const active = panel.dataset.curatedTabPanel === idx;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  });

  // 3. Smooth Lerped 3D Luxury Card Tilt & Specular Gold Sheen
  if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const tiltTargets = [...document.querySelectorAll('[data-tilt-card], .occasion-card, .collection-tile, .product-card__media')];
    tiltTargets.forEach((card) => {
      let rx = 0, ry = 0, tx = 0, ty = 0, rafId = null;

      const animate = () => {
        rx += (tx - rx) * 0.14;
        ry += (ty - ry) * 0.14;
        card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(0)`;
        if (Math.abs(tx - rx) > 0.02 || Math.abs(ty - ry) > 0.02) {
          rafId = window.requestAnimationFrame(animate);
        } else {
          rafId = null;
        }
      };

      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        tx = (0.5 - py) * 5.5;
        ty = (px - 0.5) * 6.5;
        card.style.setProperty('--glow-x', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--glow-y', `${(py * 100).toFixed(1)}%`);
        if (!rafId) rafId = window.requestAnimationFrame(animate);
      });

      card.addEventListener('pointerleave', () => {
        tx = 0;
        ty = 0;
        if (!rafId) rafId = window.requestAnimationFrame(animate);
      });
    });
  }

  // 4. Interactive 3D Faceted Solitaire Ring Atelier Canvas
  document.querySelectorAll('[data-3d-stage]').forEach((stage) => {
    const canvas = stage.querySelector('[data-3d-canvas]');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const presets = {
      gold: {
        bandLight: '#f6dfaa',
        bandMid: '#c69349',
        bandDark: '#6b491c',
        gemHighlight: 'rgba(255, 255, 255, 0.94)',
        gemFacetA: 'rgba(252, 246, 232, 0.55)',
        gemFacetB: 'rgba(218, 198, 165, 0.35)',
        gemStroke: 'rgba(255, 252, 244, 0.85)',
        sparkle: '#fff7e0'
      },
      rose: {
        bandLight: '#f6d2c7',
        bandMid: '#c78575',
        bandDark: '#6b3b31',
        gemHighlight: 'rgba(255, 245, 240, 0.94)',
        gemFacetA: 'rgba(247, 222, 212, 0.55)',
        gemFacetB: 'rgba(209, 152, 138, 0.35)',
        gemStroke: 'rgba(255, 242, 238, 0.85)',
        sparkle: '#ffe9e1'
      },
      platinum: {
        bandLight: '#f2f5f9',
        bandMid: '#b5bec9',
        bandDark: '#525b66',
        gemHighlight: 'rgba(210, 255, 232, 0.95)',
        gemFacetA: 'rgba(46, 138, 96, 0.62)',
        gemFacetB: 'rgba(22, 82, 56, 0.48)',
        gemStroke: 'rgba(190, 250, 220, 0.85)',
        sparkle: '#c8ffe4'
      }
    };

    let activePreset = presets.gold;
    let rotY = 0.35;
    let rotX = -0.32;
    let velY = 0.005;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let time = 0;

    stage.querySelectorAll('[data-3d-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-3d-preset');
        if (presets[key]) activePreset = presets[key];
        stage.querySelectorAll('[data-3d-preset]').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.round(rect.width * dpr));
      canvas.height = Math.max(300, Math.round(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      rotY += dx * 0.012;
      rotX = Math.max(-0.95, Math.min(0.45, rotX + dy * 0.008));
      velY = dx * 0.002;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    const endDrag = () => {
      isDragging = false;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    const project = (x, y, z, cx, cy, scale) => {
      const cy1 = Math.cos(rotY), sy1 = Math.sin(rotY);
      const x1 = x * cy1 - z * sy1;
      const z1 = x * sy1 + z * cy1;
      const cx1 = Math.cos(rotX), sx1 = Math.sin(rotX);
      const y2 = y * cx1 - z1 * sx1;
      const z2 = y * sx1 + z1 * cx1;
      const fov = 4.2;
      const factor = fov / (fov + z2);
      return { x: cx + x1 * scale * factor, y: cy + y2 * scale * factor, z: z2, factor };
    };

    const motes = Array.from({ length: 18 }, (_, i) => ({
      angle: (i / 18) * Math.PI * 2,
      radius: 1.15 + (i % 4) * 0.28,
      yOff: ((i % 5) - 2) * 0.32,
      speed: 0.25 + (i % 3) * 0.14,
      size: 1.2 + (i % 3) * 0.8
    }));

    const draw = () => {
      time += 0.016;
      if (!isDragging && !prefersReducedMotion) {
        velY += (0.006 - velY) * 0.04;
        rotY += velY;
      }

      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const scale = Math.min(w, h) * 0.28;

      ctx.clearRect(0, 0, w, h);

      // Subtle floor shadow halo
      const shadowGrad = ctx.createRadialGradient(cx, cy + scale * 1.15, 0, cx, cy + scale * 1.15, scale * 1.3);
      shadowGrad.addColorStop(0, 'rgba(169, 126, 71, 0.22)');
      shadowGrad.addColorStop(1, 'rgba(169, 126, 71, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + scale * 1.15, scale * 1.1, scale * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Build 3D Torus Band Quads
      const segU = 42;
      const segV = 12;
      const R = 0.86;
      const r = 0.11;
      const bandFaces = [];

      for (let i = 0; i < segU; i++) {
        const u0 = (i / segU) * Math.PI * 2;
        const u1 = ((i + 1) / segU) * Math.PI * 2;
        for (let j = 0; j < segV; j++) {
          const v0 = (j / segV) * Math.PI * 2;
          const v1 = ((j + 1) / segV) * Math.PI * 2;
          const torusPt = (u, v) => {
            const rad = R + r * Math.cos(v);
            return [rad * Math.cos(u), rad * Math.sin(u) + 0.18, r * Math.sin(v)];
          };
          const p0 = project(...torusPt(u0, v0), cx, cy, scale);
          const p1 = project(...torusPt(u1, v0), cx, cy, scale);
          const p2 = project(...torusPt(u1, v1), cx, cy, scale);
          const p3 = project(...torusPt(u0, v1), cx, cy, scale);
          const avgZ = (p0.z + p1.z + p2.z + p3.z) * 0.25;
          const shade = Math.sin(u0 + rotY) * 0.5 + Math.cos(v0) * 0.5;
          bandFaces.push({ pts: [p0, p1, p2, p3], z: avgZ, shade });
        }
      }

      // Build 3D Diamond Solitaire at top of ring (y = -0.82)
      const gemY = -0.86;
      const tableR = 0.22;
      const girdleR = 0.42;
      const tableY = gemY - 0.16;
      const girdleY = gemY;
      const culetY = gemY + 0.34;
      const facets = 10;
      const gemFaces = [];

      const tablePts = [];
      const girdlePts = [];
      for (let i = 0; i < facets; i++) {
        const a = (i / facets) * Math.PI * 2;
        tablePts.push(project(Math.cos(a) * tableR, tableY, Math.sin(a) * tableR, cx, cy, scale));
        girdlePts.push(project(Math.cos(a + Math.PI / facets) * girdleR, girdleY, Math.sin(a + Math.PI / facets) * girdleR, cx, cy, scale));
      }
      const culetPt = project(0, culetY, 0, cx, cy, scale);

      // Table polygon
      gemFaces.push({
        pts: tablePts,
        z: tablePts.reduce((s, p) => s + p.z, 0) / facets,
        color: activePreset.gemHighlight
      });

      for (let i = 0; i < facets; i++) {
        const next = (i + 1) % facets;
        const crownTri = [tablePts[i], tablePts[next], girdlePts[i]];
        gemFaces.push({
          pts: crownTri,
          z: (crownTri[0].z + crownTri[1].z + crownTri[2].z) / 3,
          color: i % 2 === 0 ? activePreset.gemFacetA : activePreset.gemFacetB
        });
        const bezelTri = [tablePts[next], girdlePts[next], girdlePts[i]];
        gemFaces.push({
          pts: bezelTri,
          z: (bezelTri[0].z + bezelTri[1].z + bezelTri[2].z) / 3,
          color: i % 2 === 0 ? activePreset.gemFacetB : activePreset.gemFacetA
        });
        const pavTri = [girdlePts[i], girdlePts[next], culetPt];
        gemFaces.push({
          pts: pavTri,
          z: (pavTri[0].z + pavTri[1].z + pavTri[2].z) / 3,
          color: i % 2 === 0 ? activePreset.gemFacetA : activePreset.gemFacetB
        });
      }

      // Draw back-to-front combined
      const allFaces = [
        ...bandFaces.map((f) => ({ ...f, kind: 'band' })),
        ...gemFaces.map((f) => ({ ...f, kind: 'gem' }))
      ].sort((a, b) => b.z - a.z);

      allFaces.forEach((face) => {
        ctx.beginPath();
        ctx.moveTo(face.pts[0].x, face.pts[0].y);
        for (let k = 1; k < face.pts.length; k++) ctx.lineTo(face.pts[k].x, face.pts[k].y);
        ctx.closePath();

        if (face.kind === 'band') {
          ctx.fillStyle = face.shade > 0.25 ? activePreset.bandLight : face.shade > -0.25 ? activePreset.bandMid : activePreset.bandDark;
          ctx.fill();
        } else {
          ctx.fillStyle = face.color;
          ctx.fill();
          ctx.strokeStyle = activePreset.gemStroke;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      });

      // Ambient gold dust motes
      motes.forEach((m, idx) => {
        const a = m.angle + time * m.speed;
        const p = project(Math.cos(a) * m.radius, m.yOff + Math.sin(time + idx) * 0.08, Math.sin(a) * m.radius, cx, cy, scale);
        ctx.fillStyle = activePreset.sparkle;
        ctx.globalAlpha = 0.35 + 0.45 * Math.sin(time * 2 + idx);
        ctx.beginPath();
        ctx.arc(p.x, p.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Specular sparkle glint on crown
      const glintPulse = 0.55 + 0.45 * Math.sin(time * 2.6);
      const glintPt = project(0.14, tableY - 0.04, -0.14, cx, cy, scale);
      ctx.save();
      ctx.translate(glintPt.x, glintPt.y);
      ctx.fillStyle = activePreset.sparkle;
      ctx.globalAlpha = glintPulse;
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-10 * glintPulse, -1, 20 * glintPulse, 2);
      }
      ctx.restore();

      if (!prefersReducedMotion) window.requestAnimationFrame(draw);
    };

    draw();
  });
})();
