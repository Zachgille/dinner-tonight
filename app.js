(() => {
  'use strict';

  const el = (id) => document.getElementById(id);
  const pageMode = document.body.dataset.page || 'dinners';
  const isExtras = pageMode === 'extras';
  const pageTitle = isExtras ? 'Sides & sweets' : 'Dinner tonight';
  const backLabel = isExtras ? 'Sides & sweets' : 'Dinners';

  const homeEl = el('home');
  const recipeEl = el('recipe');
  const pickBtn = el('pick');
  const searchEl = el('search');
  const timeEl = el('time');
  const chipsEl = el('chips');
  const countEl = el('count');
  const savedBtn = el('saved');
  const nextdayBtn = el('nextday');
  const gridEl = el('grid');
  const emptyEl = el('empty');
  const resetBtn = el('reset');

  const FEATURED = ['150','114','130','122','140','138','119','102','132','131'];
  const featuredPos = new Map(FEATURED.map((id, i) => [id, i]));
  const originalOrder = new Map(data.map((r, i) => [String(r.id), i]));

  const KEEPERS = new Set(['151','152','153','154',
    '01','02','05','06','10','11','13','14','15','16',
    '22','23','24','25','48','50','51','53','76','78',
    '80','81','82','83','84','85','86','87','88','90',
    '91','92','93','94','100','101','104','105','109','112',
    '119','124','127','128','129','130','131','132','138','140','150'
  ]);

  let fav = new Set();
  try {
    fav = new Set(JSON.parse(window.localStorage.getItem('dinners') || '[]'));
  } catch {}

  let category = 'All';
  let onlyFav = false;
  let onlyNextDay = false;
  let shown = [];
  let savedScroll = 0;

  const esc = (s) => String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

  const fmtTime = (mins) => {
    const n = Number(mins) || 0;
    if (n < 60) return n + ' min';
    const h = Math.floor(n / 60);
    const rem = n % 60;
    return rem ? h + ' hr ' + rem + ' min' : h + ' hr';
  };

  const photoHtml = (r, card = false) => {
    const j = r.tile;
    const media = r.credit
      ? '<img loading="lazy" alt="" src="' + esc(r.id) + '.jpg">'
      : '<i style="background-image:url(grid' + Math.floor(j / 16) + '.jpg);background-position:' + ((j % 4) * 100 / 3) + '% ' + (Math.floor((j % 16) / 4) * 100 / 3) + '%"></i>';
    const rankBadge = card && r.rank != null
      ? '<span class="rank-badge">NYT #' + Number(r.rank) + '</span>'
      : '';
    const heartBadge = card && fav.has(r.id)
      ? '<span class="heart" aria-label="Favorite">♥</span>'
      : '';
    return '<span class="photo">' + media + rankBadge + heartBadge + '</span>';
  };

  const nutritionHtml = (r) => {
    if (!Array.isArray(r.nutrition) || r.nutrition.length < 2) return '';
    const [cal, prot, src, optTip] = r.nutrition;
    const calText = typeof cal === 'number'
      ? cal + ' cal'
      : /cal/i.test(String(cal)) ? String(cal) : String(cal) + ' cal';
    const protText = typeof prot === 'number'
      ? prot + ' g protein'
      : /g|protein/i.test(String(prot)) ? String(prot) : String(prot) + ' g protein';
    const srcText = src ? ' <span class="meta">· ' + esc(src) + '</span>' : '';
    const label = isExtras
      ? 'Estimated per serving'
      : 'Estimated per serving (incl. listed sides)';
    const tipBlock = optTip
      ? '<p class="nutr-note"><b>Optional extra</b> (outside estimate): ' + esc(optTip) + '</p>'
      : '';
    return '<section class="nutr" aria-label="Nutrition estimate">' +
      '<div class="label">' + label + '</div>' +
      '<div class="nutr-vals"><strong>' + esc(calText) + '</strong> · <strong>' + esc(protText) + '</strong>' + srcText + '</div>' +
      '</section>' + tipBlock;
  };

  const isColdDish = (r) => {
    const text = [r.name, r.group, r.cuisine].join(' ').toLowerCase();
    const looksCold = /\b(salad|slaw|gazpacho|cold|chilled|no-cook|ceviche|poke|caprese|tartare)\b/.test(text);
    const servedHot = /\b(warm|hot|baked|roasted|panini|melt)\b/.test(text);
    return looksCold && !servedHot;
  };

  const nextDayInfo = (r) => {
    const keeper = KEEPERS.has(String(r.id));
    if (isColdDish(r)) {
      return {
        heading: 'Storage · Best fresh',
        body: 'Keep chilled and store dressing, herbs, and crisp toppings separately until serving. Refrigerate in shallow containers within 2 hours (1 hour above 90°F).'
      };
    }

    const g = String(r.group || '').toLowerCase();
    const n = String(r.name || '').toLowerCase();
    const ctx = g + ' ' + n;
    const safe = 'Refrigerate in shallow containers within 2 hours (1 hour above 90°F). ';
    const lead = keeper ? 'Good next day. ' : 'Best fresh. ';
    if (r.left) return {heading:'Next day · Good keeper',body:r.left+' '+safe+'Reheat hot portions to 165°F.'};
    let detail;

    if (/soup|stew|chili|chowder|broth|bisque/.test(ctx)) {
      detail = 'Store toppings separately and keep cooked noodles or rice apart so they do not swell. ' + safe + 'Reheat hot soup or stew to 165°F, loosening with a splash of water or broth.';
    } else if (/pasta|noodle|ramen|lo mein|pad thai|spaghetti|linguine|penne|rigatoni|udon|soba/.test(ctx)) {
      detail = 'Store sauce and noodles separately when possible, with crisp toppings and grated cheese on the side. ' + safe + 'Reheat hot dishes to 165°F with a splash of water or broth to keep the sauce loose.';
    } else if (/rice|grain|bowl|risotto|farro|quinoa|couscous|fried rice/.test(ctx)) {
      detail = 'Store grains, proteins, sauces, and fresh or crunchy toppings separately. ' + safe + 'Reheat hot components to 165°F with a splash of water; keep cold garnishes chilled.';
    } else if (/taco|wrap|burrito|fajita|sandwich|burger|pita|gyro|quesadilla|nachos/.test(ctx)) {
      detail = 'Store fillings, tortillas or bread, and crisp toppings separately so nothing turns soggy. ' + safe + 'Reheat hot fillings to 165°F before assembling; keep cold toppings chilled.';
    } else if (/pizza|flatbread|casserole|lasagna|bake|gratin|baked/.test(ctx)) {
      detail = 'Store portions covered and keep fresh herbs or drizzles separate. ' + safe + 'Reheat hot leftovers to 165°F.';
    } else if (/egg|frittata|quiche|omelet/.test(ctx)) {
      detail = 'Store herbs and side sauces separately. ' + safe + 'Serve chilled if preferred, or reheat hot portions gently to 165°F.';
    } else if (/chicken|poultry|turkey|beef|pork|lamb|meat|sausage|steak|braise|curry/.test(ctx)) {
      detail = 'Keep sauce or pan juices with the dish for moisture and store crisp toppings separately. ' + safe + 'Reheat hot dishes to 165°F, adding a splash of broth or water if dry.';
    } else if (/bean|lentil|tofu|veggie|vegetarian|stir-fry|skillet|sheet pan/.test(ctx)) {
      detail = 'Store sauces with the main dish for moisture and keep rice, noodles, and crunchy toppings separate. ' + safe + 'Reheat hot dishes to 165°F.';
    } else {
      detail = 'Store sauces, noodles, and crisp toppings separately when possible, keeping sauce with the dish for moisture. ' + safe + 'Reheat hot dishes to 165°F; leave cold garnishes chilled.';
    }

    return {
      heading: keeper ? 'Next day · Good keeper' : 'Next day · Best fresh',
      body: lead + detail
    };
  };

  const hasRanked = data.some((r) => r.rank != null);
  const chipLabels = ['All'];
  if (hasRanked) chipLabels.push('NYT picks');
  for (const g of new Set(data.map((r) => r.group))) {
    if (g && !chipLabels.includes(g)) chipLabels.push(g);
  }

  for (const c of chipLabels) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = c;
    b.addEventListener('click', () => {
      category = c;
      render();
    });
    chipsEl.append(b);
  }

  function render() {
    for (const b of chipsEl.children) {
      b.setAttribute('aria-pressed', String(category === b.textContent));
    }
    savedBtn.setAttribute('aria-pressed', String(onlyFav));
    if (nextdayBtn) nextdayBtn.setAttribute('aria-pressed', String(onlyNextDay));

    const q = searchEl.value.toLowerCase().trim();
    const words = q ? q.split(/\s+/) : [];
    const maxTime = Number(timeEl.value);

    const filtered = data.filter((r) => {
      if (onlyFav && !fav.has(r.id)) return false;
      if (onlyNextDay && !KEEPERS.has(String(r.id))) return false;
      if (category === 'NYT picks') {
        if (r.rank == null) return false;
      } else if (category !== 'All' && r.group !== category) {
        return false;
      }
      if (Number(r.time) > maxTime) return false;
      if (!words.length) return true;
      const hay = [r.name, r.ing, r.cuisine, r.level, r.group, r.inspiration || ''].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    });

    if (category === 'NYT picks') {
      shown = filtered.slice().sort((a, b) => (Number(a.rank) || 999) - (Number(b.rank) || 999));
    } else if (!isExtras) {
      shown = filtered.slice().sort((a, b) => {
        const ida = String(a.id);
        const idb = String(b.id);
        const pa = featuredPos.has(ida) ? featuredPos.get(ida) : 1000 + (originalOrder.get(ida) || 0);
        const pb = featuredPos.has(idb) ? featuredPos.get(idb) : 1000 + (originalOrder.get(idb) || 0);
        return pa - pb;
      });
    } else {
      shown = filtered;
    }

    const noun = isExtras
      ? (shown.length === 1 ? ' recipe' : ' recipes')
      : (shown.length === 1 ? ' dinner' : ' dinners');
    countEl.textContent = shown.length + noun;
    emptyEl.hidden = shown.length > 0;
    pickBtn.disabled = shown.length === 0;

    gridEl.innerHTML = shown.map((r) =>
      '<button type="button" class="card" data-id="' + esc(r.id) + '">' +
      photoHtml(r, true) +
      '<strong>' + esc(r.name) + '</strong>' +
      '<span class="meta">' + esc(fmtTime(r.time)) + ' · ' + esc(r.level) + '</span>' +
      '</button>'
    ).join('');
  }

  searchEl.addEventListener('input', () => {
    render();
    if (window.scrollY > 130) window.scrollTo(0, 125);
  });
  timeEl.addEventListener('change', render);
  savedBtn.addEventListener('click', () => {
    onlyFav = !onlyFav;
    render();
  });
  if (nextdayBtn) {
    nextdayBtn.addEventListener('click', () => {
      onlyNextDay = !onlyNextDay;
      render();
    });
  }
  resetBtn.addEventListener('click', () => {
    onlyFav = false;
    onlyNextDay = false;
    category = 'All';
    timeEl.value = '999';
    searchEl.value = '';
    render();
    chipsEl.scrollLeft = 0;
  });

  function openDish(id) {
    savedScroll = window.scrollY;
    window.history.pushState({ dish: true }, '', '#dish-' + id);
    route();
  }

  gridEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]');
    if (b) openDish(b.dataset.id);
  });

  pickBtn.addEventListener('click', () => {
    if (!shown.length) return;
    openDish(shown[Math.floor(Math.random() * shown.length)].id);
  });

  function route() {
    const hash = window.location.hash;
    const r = data.find((x) => '#dish-' + x.id === hash);
    homeEl.hidden = !!r;
    recipeEl.hidden = !r;

    if (!r) {
      document.title = pageTitle;
      render();
      window.scrollTo(0, savedScroll);
      return;
    }

    document.title = r.name + ' • ' + pageTitle;
    const [who, lic, url, src] = r.credit || [];
    const credit = who
      ? (r.id==='152'?'Harissa paste · ':'') + '<a href="' + esc(src) + '">Photo by ' + esc(who) + '</a> · ' + (url ? '<a href="' + esc(url) + '">' + esc(lic) + '</a>' : esc(lic)) + ' · cropped for display'
      : 'AI illustration';

    const rankPill = r.rank != null
      ? '<a class="rank-pill" href="ranking.html">NYT #' + Number(r.rank) + '</a>'
      : '';
    const inspHtml = r.inspiration
      ? '<p class="insp">' + esc(r.inspiration) + '</p>'
      : '';

    const rawIngs = r.ing.replace(/\.$/, '').split(', ');
    const checked = new Set();
    let servings = 4;

    const ingMarkup = () => rawIngs.map((item, i) => {
      const prefix = !isExtras && servings === 8 ? '<b class="mult">2 ×</b> ' : '';
      const ck = checked.has(i) ? ' checked' : '';
      return '<label><input type="checkbox" data-i="' + i + '"' + ck + '><span>' + prefix + esc(item) + '</span></label>';
    }).join('');

    const yieldLine = () => {
      if (isExtras) return r.yieldText ? ' · ' + esc(r.yieldText) : '';
      return servings === 8 ? ' · Serves 8 (2 batches)' : ' · Serves 4';
    };

    const toggleHtml = isExtras
      ? ''
      : '<div class="seg" role="group" aria-label="Servings">' +
        '<button type="button" id="srv4" aria-pressed="true">4 servings</button>' +
        '<button type="button" id="srv8" aria-pressed="false">8 servings</button>' +
        '</div>';

    const batchIngNote = isExtras
      ? ''
      : '<p class="batch-note" id="batch-ing-note" hidden><b>Shopping for 8:</b> Quantities are shown as 2 × each ingredient. Cook two batches — directions and times are per batch.</p>';
    const batchDirNote = isExtras
      ? ''
      : '<p class="batch-note" id="batch-dir-note" hidden><b>Two batches:</b> Follow each step and time per batch of 4.</p>';

    const dinnerExtras = (() => {
      if (isExtras) return '';
      const nd = nextDayInfo(r);
      return '<aside class="nextday-box"><b>' + esc(nd.heading) + '</b><br>' + esc(nd.body) + '</aside>' +
        '<p class="meta">Season to taste. Check doneness with a thermometer. Rest whole cuts of pork, lamb and beef for at least 3 minutes.</p>';
    })();

    recipeEl.innerHTML =
      '<nav class="controls" aria-label="Recipe actions">' +
      '<button type="button" id="back">‹ ' + backLabel + '</button>' +
      '<button type="button" id="save"></button>' +
      '<button type="button" class="green" id="share">Share</button>' +
      '</nav>' +
      photoHtml(r) +
      '<div id="credit">' + credit + '</div>' +
      '<div class="eyebrow"><small>' + esc(r.cuisine) + '</small>' + rankPill + '</div>' +
      '<h2>' + esc(r.name) + '</h2>' +
      inspHtml +
      '<div class="meta" id="detail-meta">' + esc(fmtTime(r.time)) + ' · ' + esc(r.level) + yieldLine() + '</div>' +
      nutritionHtml(r) +
      '<div class="sec-head"><h3>Ingredients</h3>' + toggleHtml + '</div>' +
      batchIngNote +
      '<div id="ing-list">' + ingMarkup() + '</div>' +
      '<h3>Directions</h3>' +
      batchDirNote +
      '<ol>' + r.method.split(/(?<=\.) (?=[A-Z])/).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
      '<aside><b>Try this</b><br>' + esc(r.tip) + '</aside>' +
      dinnerExtras;

    const backBtn = el('back');
    const saveBtn = el('save');
    const shareBtn = el('share');
    const ingList = el('ing-list');
    const detailMeta = el('detail-meta');

    ingList.addEventListener('change', (e) => {
      const target = e.target;
      if (target && target.type === 'checkbox') {
        const idx = Number(target.dataset.i);
        if (target.checked) checked.add(idx);
        else checked.delete(idx);
      }
    });

    if (!isExtras) {
      const srv4 = el('srv4');
      const srv8 = el('srv8');
      const bIng = el('batch-ing-note');
      const bDir = el('batch-dir-note');
      const setServings = (n) => {
        servings = n;
        srv4.setAttribute('aria-pressed', String(n === 4));
        srv8.setAttribute('aria-pressed', String(n === 8));
        bIng.hidden = n !== 8;
        bDir.hidden = n !== 8;
        detailMeta.innerHTML = esc(fmtTime(r.time)) + ' · ' + esc(r.level) + yieldLine();
        ingList.innerHTML = ingMarkup();
      };
      srv4.addEventListener('click', () => setServings(4));
      srv8.addEventListener('click', () => setServings(8));
    }

    backBtn.addEventListener('click', () => {
      if (window.history.state && window.history.state.dish) window.history.back();
      else {
        window.history.replaceState(null, '', window.location.pathname);
        route();
      }
    });

    const syncHeart = () => {
      const isFav = fav.has(r.id);
      saveBtn.textContent = isFav ? '♥ Saved' : '♡ Save';
      saveBtn.setAttribute('aria-pressed', String(isFav));
    };
    syncHeart();
    saveBtn.addEventListener('click', () => {
      if (fav.has(r.id)) fav.delete(r.id);
      else fav.add(r.id);
      syncHeart();
      try {
        window.localStorage.setItem('dinners', JSON.stringify([...fav]));
      } catch {}
    });

    shareBtn.addEventListener('click', async () => {
      try {
        if (navigator.share) {
          await navigator.share({ title: r.name, url: window.location.href });
        } else {
          await navigator.clipboard.writeText(window.location.href);
          shareBtn.textContent = 'Copied';
        }
      } catch (err) {
        if (!err || err.name !== 'AbortError') {
          window.prompt('Recipe link', window.location.href);
        }
      }
    });

    window.scrollTo(0, 0);
  }

  window.history.scrollRestoration = 'manual';
  window.addEventListener('popstate', route);
  route();
})();
