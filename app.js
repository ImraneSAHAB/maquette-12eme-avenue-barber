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

/* ---------- la traversée : un tunnel de tubes LED en nid d'abeille, le salon au bout ---------- */
const tunnel = $('.tunnel');
let majTunnel = () => {};
if (tunnel) {
  const cv = $('canvas', tunnel), g = cv.getContext('2d'), photo = $('.bout', tunnel), fin = $('.fin', tunnel);
  const mots = [['Coupe', 3.1], ['Barbe', 5.7], ['Rasage', 8.3]];
  const N = 26, FOND = 11.8, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
  let W, H, K, base, camFin, cible = 0, q = 0, vx = 0, vy = 0, sx = 0, sy = 0, vu = false;
  const lisse = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  let net = 2, lent = 0, der = 0; // si l'appareil peine, on baisse la définition du dessin
  const mesure = () => {
    W = cv.clientWidth; H = cv.clientHeight;
    const dpr = Math.min(devicePixelRatio, W > 900 ? 1.5 : 2, net);
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    K = Math.hypot(W, H) * .56;
    base = W > H ? 0 : Math.PI / 6;
    camFin = FOND - K / (Math.hypot(W, H) * .6 + 40);
  };
  // un trait de lumière : âme blanche et halo chaud en couches fines
  const HALO = [[15, .022], [11, .03], [7.5, .045], [4.6, .08], [2.6, .16]];
  const neon = (trace, e, l, a) => {
    g.beginPath(); trace();
    g.globalAlpha = a; g.strokeStyle = '#1f1b17'; g.lineWidth = e; g.stroke();
    if (l < .02) return;
    g.strokeStyle = '#ffc069';
    for (const [k, o] of HALO) if (e * k > 2) { g.globalAlpha = a * l * o; g.lineWidth = e * k; g.stroke(); }
    g.strokeStyle = '#fffaf0'; g.globalAlpha = a * l; g.lineWidth = e; g.stroke();
  };
  const PRES = .14, PAS = .433, DEC = .072;
  const dessine = t => {
    g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const cam = -.3 + (camFin + .3) * q, tour = (1 - q) * .5;
    const fuite = 1 - lisse(.72, .98, q); // le point de fuite se recentre à l'arrivée
    const px = sx * fuite, py = sy * fuite;
    // point m (0 à 23) du pourtour hexagonal, à la profondeur z, projeté à l'écran
    const projette = (m, z) => {
      const d = Math.max(PRES, z - cam), a = base + tour + (FOND - z) * .018, r = K / d, c = m >> 2, u = (m & 3) / 4, b1 = a + c * TAU / 6, b2 = b1 + TAU / 6, f = 1 - .6 * Math.min(1, 1 / d);
      return [W / 2 + px * f + (cos(b1) * (1 - u) + cos(b2) * u) * r, H / 2 + py * f + (sin(b1) * (1 - u) + sin(b2) * u) * r];
    };
    const segment = (m1, z1, m2, z2) => {
      if (Math.max(z1, z2) - cam <= PRES) return;
      const A = projette(m1, z1), B = projette(m2, z2);
      g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]);
    };
    // la photo du salon, vue par l'ouverture du fond
    const bord = [0, 4, 8, 12, 16, 20].map(m => projette(m, FOND)), rf = K / (FOND - cam);
    const ox = (bord[0][0] + bord[3][0]) / 2, oy = (bord[0][1] + bord[3][1]) / 2;
    const s = Math.min(1, 2.04 * rf / Math.min(W, H));
    photo.style.transform = `translate(${ox - W / 2}px,${oy - H / 2}px) scale(${s})`;
    photo.style.clipPath = q > .995 ? 'none' : `polygon(${bord.map(p => `${((p[0] - ox) / s + W / 2).toFixed(1)}px ${((p[1] - oy) / s + H / 2).toFixed(1)}px`).join(',')})`;
    photo.style.opacity = .35 + lisse(0, .5, q) * .65;
    const lum = z => lisse(z - .9, z + .3, cam * 1.12 + 3.6) * (.74 + .26 * sin(t / 620 - z * 1.15));
    const large_ = d => borne(K / Math.max(d, .3) * .0085, .6, 11);
    neon(() => { bord.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }, large_(FOND - cam), Math.max(.5, lum(FOND)), 1);
    // alvéoles des parois et mots, du plus loin au plus proche
    let loin = FOND;
    for (let j = N; j >= -2; j--) {
      const z = j * PAS + .3, d = z - cam;
      for (const [mot, zm] of mots) if (zm < loin && zm >= z) ecris(mot, zm - cam, px, py);
      loin = z;
      if (d + PAS < PRES) break;
      const zig = m => z + ((m + j) & 1 ? DEC : -DEC);
      neon(() => { for (let m = 0; m < 24; m++) if ((m + j) & 1) segment(m, z + DEC, m, Math.min(FOND, z + PAS - DEC)); }, large_(d + PAS / 2), lum(z + PAS / 2), 1);
      if (d + DEC > PRES) neon(() => { for (let m = 0; m < 24; m++) segment(m, zig(m), (m + 1) % 24, zig(m + 1)); }, large_(d), lum(z), lisse(-.1, .45, d));
    }
    g.globalAlpha = 1;
    const f = lisse(.86, .99, q);
    fin.style.opacity = f; fin.style.transform = `translateY(${(1 - f) * 40}px)`;
  };
  const ecris = (mot, d, px, py) => {
    if (d < .42 || d > 2.9) return;
    const a = lisse(2.9, 1.9, d) * lisse(.42, .85, d), taille = Math.min(K * .3, W * .3) / d;
    g.globalAlpha = a; g.fillStyle = '#fff4de'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `500 ${taille.toFixed(1)}px Cinzel, Georgia, serif`;
    g.fillText(mot, W / 2 + px * .5, H / 2 + py * .5);
  };
  const boucle = t => {
    if (!vu) return;
    q += (cible - q) * .13; if (Math.abs(cible - q) < .0004) q = cible;
    sx += (vx - sx) * .06; sy += (vy - sy) * .06;
    lent = borne(lent + (t - der > 26 && t - der < 200 ? 1 : -.5), 0, 40); der = t;
    if (lent > 30 && net > .75) { net = net > 1 ? 1 : .75; lent = 0; mesure(); }
    dessine(t); requestAnimationFrame(boucle);
  };
  majTunnel = () => { const r = tunnel.getBoundingClientRect(); cible = borne(-r.top / (r.height - innerHeight) * 1.1); };
  if (!calme) {
    tunnel.classList.add('vivant');
    mesure(); new ResizeObserver(mesure).observe(cv);
    tunnel.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { vx = (e.clientX / innerWidth - .5) * W * .22; vy = (e.clientY / innerHeight - .5) * H * .22; } });
    new IntersectionObserver(([e]) => { const a = vu; vu = e.isIntersecting; if (vu && !a) { majTunnel(); q = cible; requestAnimationFrame(boucle); } }).observe(tunnel);
  }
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
const butee = large.matches ? 14 : 7; // moins d'amplitude sur téléphone, pour rester dans l'écran
const tourPend = () => {
  let bouge = false;
  for (const o of pends) {
    if (!o.vu) continue;
    o.v += -o.a * .0045; o.v *= .985; o.a = borne(o.a + o.v, -butee, butee);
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
  if (barre) barre.classList.toggle('bas', !!hero && y < (tunnel ? tunnel.offsetTop + tunnel.offsetHeight - innerHeight * .9 : innerHeight * .7));
  if (plan && !calme && y < innerHeight) plan.style.transform = `translate(${dx}px,${y * .16 + dy}px)`;
  majTunnel();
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
}
