{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const racine = document.documentElement;
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const large = matchMedia('(min-width:901px)');
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- apparitions ---------- */
const oeil = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); oeil.unobserve(e.target); }
}), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
$$('[data-r],[data-l],.tubesj').forEach(e => oeil.observe(e));

/* ---------- menu ---------- */
const menu = $('.menu');
if (menu) {
  const volet = o => { racine.classList.toggle('ouvert', o); menu.setAttribute('aria-expanded', o); };
  menu.onclick = () => volet(!racine.classList.contains('ouvert'));
  $$('.volet a').forEach(a => a.addEventListener('click', () => volet(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') volet(false); });
  large.addEventListener('change', () => volet(false));
}

/* ---------- horaires et statut (heure de Paris) ---------- */
const semaine = [[[570,1140]],[],[[570,1170]],[[570,1170]],[[570,1170]],[[570,720],[840,1170]],[[570,1170]]];
const jours = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const heure = m => Math.floor(m / 60) + 'h' + (m % 60 ? ('0' + m % 60).slice(-2) : '');
const p = {};
new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(new Date()).forEach(x => p[x.type] = x.value);
const auj = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday), now = p.hour * 60 + +p.minute;
const ligne = $(`.jour[data-day="${auj}"]`);
if (ligne) {
  ligne.classList.add('today');
  if (now > 540 && now < 1200) ligne.querySelector('.piste').insertAdjacentHTML('beforeend', `<em style="left:${(now - 540) / 6.6}%" title="Maintenant"></em>`);
}
let texte, ouvert = false;
semaine[auj].forEach(c => { if (now >= c[0] && now < c[1]) { ouvert = true; texte = "Ouvert, jusqu'à " + heure(c[1]); } });
for (let i = 0; !texte && i <= 7; i++) {
  const d = (auj + i) % 7, s = semaine[d].find(c => i > 0 || c[0] > now);
  if (s) texte = 'Fermé, ouvre ' + (i === 0 ? '' : i === 1 ? 'demain ' : jours[d] + ' ') + 'à ' + heure(s[0]);
}
$$('.status').forEach(s => { s.classList.toggle('off', !ouvert); $('span', s).textContent = texte; });

/* ---------- interrupteur du plafond ---------- */
const scene = $('.scene'), inter = $('.inter');
if (scene) inter.onclick = () => inter.setAttribute('aria-pressed', scene.classList.toggle('allume'));

/* ---------- ruches LED : la lumière suit la souris ---------- */
$$('.ruche').forEach((svg, n) => {
  const R = 92, w = R * Math.sqrt(3), W = 1900, H = 1000, pt = (x, y) => x.toFixed(1) + ' ' + y.toFixed(1);
  let d = '';
  for (let r = -1; r * R * 1.5 < H + R; r++) for (let c = -1; c * w < W + w; c++) {
    const x = c * w + (r & 1 ? w / 2 : 0), y = r * R * 1.5;
    d += `M${pt(x - w / 2, y + R / 2)}L${pt(x - w / 2, y - R / 2)}L${pt(x, y - R)}L${pt(x + w / 2, y - R / 2)}`;
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.innerHTML = `<defs><radialGradient id="g${n}"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="m${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><circle r="430" cx="1400" cy="380" fill="url(#g${n})"/></mask></defs>
    <path class="base" d="${d}"/><g mask="url(#m${n})"><path class="lum" d="${d}"/><path d="${d}"/></g>`;
  if (calme) return;
  const rond = $('circle', svg), hote = svg.parentElement;
  let x = 1400, y = 380, cx = x, cy = y, souris = false, vu = false;
  hote.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    cx = q.x; cy = q.y; souris = true;
  });
  hote.addEventListener('pointerleave', () => souris = false);
  const tour = t => {
    if (!vu) return;
    if (!souris) { cx = W / 2 + Math.cos(t / 2600) * 420; cy = H / 2 + Math.sin(t / 1900) * 260; }
    x += (cx - x) * .07; y += (cy - y) * .07;
    rond.setAttribute('cx', x); rond.setAttribute('cy', y);
    requestAnimationFrame(tour);
  };
  new IntersectionObserver(([e]) => { const a = vu; vu = e.isIntersecting; if (vu && !a) requestAnimationFrame(tour); }).observe(svg);
});

/* ---------- le dégradé : la tondeuse suit le défilement ---------- */
const fade = $('.fade');
let majFade = () => {};
if (fade) {
  const toile = $('.toile', fade), cv = $('canvas', fade), g = cv.getContext('2d'), tond = $('.tondeuse', fade), lis = $$('.passes li', fade);
  const tons = ['#1a110b', '#2a1b11', '#3a2718'];
  const bandes = [[.76, 1.02], [.52, .78], [.28, .54]];
  let W, H, etats = [], poils = [], chute = [], prog = -1, vis = 0, actif = false;
  const hasard = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const mesure = () => {
    const w = toile.clientWidth, h = toile.clientHeight;
    if (!w || (w === W && Math.abs(h - H) < 90)) return;
    W = w; H = h;
    const dpr = Math.min(devicePixelRatio, 1.75);
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pas = Math.max(6.5, Math.sqrt(W * H / 11000)), long = Math.min(34, H * .05);
    poils = [];
    for (let y = -long; y < H + 6; y += pas) for (let x = -6; x < W + 10; x += pas) {
      const py = y + (hasard() - .5) * pas * 1.5, k = borne((.92 - py / H) / .6), px = x + (hasard() - .5) * pas * 1.5;
      poils.push({ x: px, y: py, a: Math.sin(px / 90 + py / 130) * .32 + (hasard() - .5) * .5, l: long * (.75 + hasard() * .5),
        f: 1.1 + (long * .82) * Math.pow(k, 1.7), t: hasard() * 3 | 0,
        b: py / H > bandes[0][0] + .01 ? 0 : py / H > bandes[1][0] + .01 ? 1 : py / H > bandes[2][0] ? 2 : 3 });
    }
    prepare(dpr); avant = null;
    vis = -1;
  };
  const lame = q => { // position de la lame selon la progression
    const k = Math.min(2, q * 3 | 0), u = borne(q * 3 - k), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
    const T = (bandes[k][1] - bandes[k][0]) * H, sens = k % 2 ? -1 : 1, d = e * (W + T * 3.3) - T * .1;
    return { k, sens, T, x: sens > 0 ? d : W - d, y: (bandes[k][0] + bandes[k][1]) / 2 * H };
  };
  // quatre états dessinés une seule fois ; à l'écran on ne fait que raccorder deux états au niveau de la lame
  const prepare = dpr => etats = [0, 1, 2, 3].map(n => {
    const t = document.createElement('canvas'), c = t.getContext('2d');
    t.width = cv.width; t.height = cv.height; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = 'round';
    for (const coupe of [true, false]) tons.forEach((ton, i) => {
      c.strokeStyle = ton; c.lineWidth = coupe ? 1.5 : 2.3; c.beginPath();
      for (const o of poils) if (o.t === i && (o.b < n) === coupe) {
        const l = coupe ? Math.min(o.l, o.f) : o.l;
        c.moveTo(o.x, o.y); c.lineTo(o.x + Math.sin(o.a) * l, o.y + Math.cos(o.a) * l);
      }
      c.stroke();
    });
    return t;
  });
  const morceau = (t, a, b) => {
    a = borne(a, 0, W); b = borne(b, 0, W);
    if (b - a < .5) return;
    const r = cv.width / W;
    g.drawImage(t, a * r, 0, (b - a) * r, cv.height, a, 0, b - a, H);
  };
  let avant = null;
  const dessine = () => {
    g.clearRect(0, 0, W, H);
    const L = lame(borne(vis, 0, .9999)), fin = vis >= 1;
    if (fin) morceau(etats[3], 0, W);
    else {
      morceau(etats[L.sens > 0 ? L.k + 1 : L.k], 0, L.x);
      morceau(etats[L.sens > 0 ? L.k : L.k + 1], L.x, W);
    }
    if (actif && !calme && avant && avant.k === L.k && (L.x - avant.x) * L.sens > 0) {
      const a = Math.min(avant.x, L.x), b = Math.max(avant.x, L.x);
      for (const o of poils) if (o.b === L.k && o.x >= a && o.x < b && chute.length < 260 && Math.random() < .22)
        chute.push({ x: o.x, y: o.y, vx: L.sens * (1 + Math.random() * 3), vy: -1 - Math.random() * 2, r: Math.random() * 6, vr: (Math.random() - .5) * .3, l: 5 + Math.random() * 9 });
    }
    avant = L;
    g.strokeStyle = tons[0]; g.lineWidth = 1.8; g.beginPath();
    chute = chute.filter(c => c.y < H + 20);
    for (const c of chute) {
      c.vy += .35; c.x += c.vx; c.y += c.vy; c.r += c.vr;
      g.moveTo(c.x, c.y); g.lineTo(c.x + Math.cos(c.r) * c.l, c.y + Math.sin(c.r) * c.l);
    }
    g.stroke();
    // la tondeuse : dessin 200 x 520, lame en haut, tournée dans le sens de la passe
    const s = L.T / 176;
    tond.style.transform = `translate(${L.x}px,${L.y}px) rotate(${L.sens * 90}deg) scale(${s}) translate(-100px,-14px)`;
    lis.forEach((li, i) => li.classList.toggle('fait', i < 3 ? vis * 3 > i + .35 : vis > .97));
  };
  let tourne = false;
  const tour = () => {
    const d = prog - vis;
    vis = vis < 0 || Math.abs(d) < .0006 ? prog : vis + d * .16;
    dessine();
    if (actif && (vis !== prog || chute.length)) requestAnimationFrame(tour); else tourne = false;
  };
  majFade = () => {
    const r = fade.getBoundingClientRect(), q = calme ? 1 : borne(-r.top / (r.height - innerHeight) * 1.12 - .02);
    if (q !== prog || vis < 0) { prog = q; if (actif && !tourne) { tourne = true; requestAnimationFrame(tour); } }
  };
  mesure();
  new ResizeObserver(() => { mesure(); majFade(); }).observe(toile);
  new IntersectionObserver(([e]) => { actif = e.isIntersecting; if (!actif) chute = []; majFade(); }, { rootMargin: '20% 0px' }).observe(fade);
}

/* ---------- miroir qui suit la souris sur les tarifs ---------- */
const miroir = $('.miroir');
if (miroir && matchMedia('(hover:hover) and (pointer:fine)').matches && !calme) {
  let x = 0, y = 0, mx = 0, my = 0, vu = false;
  const im = $$('img', miroir), liste = $('.menuprix');
  const tour = () => { x += (mx - x) * .14; y += (my - y) * .14; miroir.style.transform = `translate(${x}px,${y}px)`; if (vu) requestAnimationFrame(tour); };
  liste.addEventListener('pointermove', e => { mx = e.clientX + 40; my = e.clientY; });
  liste.addEventListener('pointerenter', e => { x = mx = e.clientX + 40; y = my = e.clientY; vu = true; miroir.classList.add('vu'); tour(); });
  liste.addEventListener('pointerleave', () => { vu = false; miroir.classList.remove('vu'); });
  $$('a', liste).forEach((a, i) => a.addEventListener('pointerenter', () => im.forEach((e, k) => e.classList.toggle('on', k === i % im.length))));
}

/* ---------- miroirs pendus : ils balancent avec le défilement ---------- */
const pends = $$('.pend').map((el, i) => ({ el, a: i ? -5 : 6, v: 0, vu: false }));
let balance = false;
const tourPend = () => {
  let bouge = false;
  for (const o of pends) {
    if (!o.vu) continue;
    o.v += -o.a * .0045; o.v *= .985; o.a = borne(o.a + o.v, -14, 14);
    if (Math.abs(o.a) + Math.abs(o.v) > .02) bouge = true;
    o.el.style.setProperty('--a', o.a.toFixed(3) + 'deg');
  }
  balance = bouge; if (bouge) requestAnimationFrame(tourPend);
};
const pousse = (o, f) => { if (calme) return; o.v += f; if (!balance) { balance = true; requestAnimationFrame(tourPend); } };
pends.forEach(o => {
  new IntersectionObserver(([e]) => { o.vu = e.isIntersecting; if (o.vu) pousse(o, .01); }).observe(o.el);
  o.el.addEventListener('pointerenter', e => pousse(o, borne((e.movementX || 4) * .04, -.45, .45)));
});

/* ---------- défilement ---------- */
const top_ = $('.top'), barre = $('.callbar'), visite = $('.visite'), rail = $('.rail'), hero = $('.hero');
const cadres = $$('.rail figure'), plan = $('.plan');
let av = scrollY, attente = false;
const taille = () => { if (visite) visite.style.height = large.matches ? innerHeight + rail.scrollWidth - racine.clientWidth + 'px' : ''; };
const defile = () => {
  attente = false;
  const y = scrollY, d = y - av; av = y;
  if (top_) { top_.classList.toggle('solid', y > 60); if (Math.abs(d) > 3) top_.classList.toggle('cache', d > 0 && y > 300); }
  if (barre) barre.classList.toggle('bas', !!hero && y < (fade ? fade.offsetTop + fade.offsetHeight - innerHeight * .9 : innerHeight * .7));
  if (plan && !calme && y < innerHeight) plan.style.transform = `translate(${dx}px,${y * .16 + dy}px)`;
  majFade();
  if (visite && large.matches) {
    const r = visite.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      rail.style.transform = `translateX(${-borne(-r.top, 0, r.height - innerHeight)}px)`;
      if (!calme) cadres.forEach(f => { const b = f.getBoundingClientRect(); f.style.setProperty('--p', borne((racine.clientWidth - b.left) / (racine.clientWidth + b.width))); });
    }
  }
  if (d) pends.forEach(o => o.vu && pousse(o, borne(d * .0016, -.12, .12)));
};
let dx = 0, dy = 0;
const demande = () => { if (!attente) { attente = true; requestAnimationFrame(defile); } };
if (hero) hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { dx = (.5 - e.clientX / innerWidth) * 22; dy = (.5 - e.clientY / innerHeight) * 16; demande(); } });
addEventListener('scroll', demande, { passive: true });
addEventListener('resize', () => { taille(); demande(); });
addEventListener('load', () => { taille(); demande(); });
if (document.fonts) document.fonts.ready.then(() => { taille(); demande(); });
taille(); defile();

/* ---------- filtres (journal et espace gérant) ---------- */
const filtres = $$('.filters button'), fiches = $$('[data-cat]'), cherche = $('#recherche');
const trie = () => {
  const c = ($('.filters .on') || {}).value || '', q = cherche ? cherche.value.trim().toLowerCase() : '';
  fiches.forEach(f => f.hidden = !!(c && f.dataset.cat !== c) || !!(q && !f.textContent.toLowerCase().includes(q)));
};
filtres.forEach(b => b.onclick = () => { filtres.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); trie(); });
if (cherche) cherche.oninput = trie;
$$('.del').forEach(b => b.onclick = () => {
  const it = b.closest('.item'), av = document.createElement('div');
  av.className = 'annule'; av.innerHTML = '<span>Article supprimé.</span><button>Annuler</button>';
  it.replaceWith(av); $('button', av).onclick = () => av.replaceWith(it);
});
}
