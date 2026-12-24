/* ui-kit · qa · Волна 5: контраст и a11y-смоук */
export const name = 'wave5';
export const weight = 133;
export async function run(t) {
  const { sleep, fail, ok, newPage, goto, shot, noOverflow, BASE, log } = t;
  /* ══ Волна 5 — контраст токенов (WCAG AA) и a11y-смоук ═══════════════ */
  log('▸ Волна 5 — контраст токенов (WCAG AA) и a11y-смоук (все страницы + демо)');
  {
    const { context, page, errors } = await newPage({ width: 1440, height: 1000 });
    await goto(page, '/showcase/#/intro');
    await sleep(650);
    const contrast = await page.evaluate(() => {
      const root = document.documentElement;
      function lum(c) {
        const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
      }
      function blend(fg, bg) { const a = fg.a === undefined ? 1 : fg.a; return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 }; }
      function ratio(fg, bg) { const l1 = lum(fg), l2 = lum(bg); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
      const pairs = [
        ['text', 'bg'], ['text', 'surface'], ['text-muted', 'bg'], ['text-muted', 'surface'], ['text-dim', 'bg'], ['text-dim', 'surface'],
        ['accent', 'bg'], ['accent', 'surface'], ['accent-contrast', 'accent'],
        ['success', 'surface'], ['warning', 'surface'], ['danger', 'surface'], ['info', 'surface'],
        ['success', 'success-soft'], ['warning', 'warning-soft'], ['danger', 'danger-soft'], ['info', 'info-soft']
      ];
      const bad = [];
      let min = { ratio: 99, key: '' };
      let checked = 0;
      for (const theme of ['dark', 'light']) for (const accent of ['violet', 'mint', 'mono']) {
        root.setAttribute('data-ui-theme', theme);
        root.setAttribute('data-ui-accent', accent);
        const col = (n) => UIKit.color('--ui-' + n, root);
        for (const [fgN, bgN] of pairs) {
          const bgRaw = col(bgN);
          const bg = bgN.endsWith('-soft') ? blend(bgRaw, col('bg')) : bgRaw;
          const fg = blend(col(fgN), bg);
          const r = ratio(fg, bg);
          checked++;
          const key = theme + '/' + accent + ' ' + fgN + ' on ' + bgN;
          if (r < 4.5) bad.push(key + ' = ' + r.toFixed(2));
          if (r < min.ratio) min = { ratio: +r.toFixed(2), key };
        }
        /* стекло: текст поверх полупрозрачных слоёв, скомпозитенных на --ui-bg */
        for (const glass of ['surface-glass-strong', 'surface-glass']) {
          const bgG = blend(col(glass), col('bg'));
          for (const fgN of ['text', 'text-muted', 'text-dim']) {
            const fg = blend(col(fgN), bgG);
            const r = ratio(fg, bgG);
            checked++;
            const key = theme + '/' + accent + ' ' + fgN + ' on glass(' + glass + ')';
            if (r < 4.5) bad.push(key + ' = ' + r.toFixed(2));
            if (r < min.ratio) min = { ratio: +r.toFixed(2), key };
          }
        }
      }
      root.setAttribute('data-ui-theme', 'dark');
      root.removeAttribute('data-ui-accent');
      return { checked, bad, min };
    });
    if (contrast.bad.length) fail('контраст токенов (AA ≥ 4.5): ' + contrast.bad.join('; '));
    else ok(`контраст: ${contrast.checked} пар (2 темы × 3 акцента; 17 базовых + 6 пар «текст на стекле») ≥ 4.5, минимум ${contrast.min.ratio} (${contrast.min.key})`);

    /* A11y-смоук: доступные имена, метки полей, alt, дубли id, tabindex, lang, viewport */
    const audit = () => {
      const vis = (el) => {
        if (el.closest('[hidden]')) return false;
        if (el.closest('[aria-hidden="true"]')) return false;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        return el.getClientRects().length > 0;
      };
      const accName = (el) => {
        const al = el.getAttribute('aria-label');
        if (al && al.trim()) return true;
        const lb = el.getAttribute('aria-labelledby');
        if (lb) {
          const ok = lb.split(/\s+/).some((x) => { const n = document.getElementById(x); return n && (n.textContent || '').trim(); });
          if (ok) return true;
        }
        const t = el.getAttribute('title');
        if (t && t.trim()) return true;
        if (el.closest('label')) return true;
        const clone = el.cloneNode(true);
        clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
        if ((clone.textContent || '').trim()) return true;
        if (el.tagName === 'INPUT' && ['submit', 'button', 'reset'].indexOf(el.type) !== -1 && (el.value || '').trim()) return true;
        return false;
      };
      const out = { noName: [], noLabel: [], noAlt: 0, dupIds: [], tabPos: 0, h1: document.querySelectorAll('h1').length, lang: document.documentElement.getAttribute('lang') || '', viewport: !!document.querySelector('meta[name="viewport"]') };
      document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="radio"], [role="slider"], [role="switch"], [role="combobox"], [role="menuitem"], [role="option"]').forEach((el) => {
        if (!vis(el) || el.disabled) return;
        if (!accName(el)) out.noName.push(el.tagName.toLowerCase() + '.' + String(el.className || '').split(' ')[0] + (el.getAttribute('role') ? '[' + el.getAttribute('role') + ']' : ''));
      });
      document.querySelectorAll('input:not([type="hidden"]), select, textarea').forEach((el) => {
        if (!vis(el) || el.disabled) return;
        if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) return;
        if (el.id && document.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]')) return;
        if (el.closest('label')) return;
        out.noLabel.push(el.tagName.toLowerCase() + '.' + String(el.className || '').split(' ')[0] + ':' + (el.getAttribute('type') || '') + ':' + String(el.getAttribute('placeholder') || '').slice(0, 22));
      });
      document.querySelectorAll('img').forEach((img) => { if (!img.hasAttribute('alt')) out.noAlt++; });
      const seen = {};
      document.querySelectorAll('[id]').forEach((el) => { const id = el.getAttribute('id'); if (seen[id]) out.dupIds.push(id); seen[id] = 1; });
      out.tabPos = document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length;
      return out;
    };
    const verdict = (res) => {
      const probs = [];
      if (res.noName.length) probs.push('без доступного имени: ' + res.noName.slice(0, 5).join(', '));
      if (res.noLabel.length) probs.push('поля без метки: ' + res.noLabel.slice(0, 5).join(', '));
      if (res.noAlt) probs.push('img без alt: ' + res.noAlt);
      if (res.dupIds.length) probs.push('дубли id: ' + res.dupIds.slice(0, 5).join(', '));
      if (res.tabPos) probs.push('tabindex > 0: ' + res.tabPos);
      if (res.h1 > 1) probs.push('h1: ' + res.h1);
      if (res.lang !== 'ru') probs.push('lang: ' + JSON.stringify(res.lang));
      if (!res.viewport) probs.push('нет meta viewport');
      return probs;
    };
    const pagesList = await page.evaluate(() => (window.UIKIT_MANIFEST.groups || []).reduce((acc, g) => acc.concat((g.items || []).map((it) => it.id)), []));
    const issues = [];
    for (const id of pagesList) {
      await goto(page, '/showcase/#/' + id);
      await sleep(240);
      const probs = verdict(await page.evaluate(audit));
      if (probs.length) issues.push(id + ' → ' + probs.join('; '));
    }
    if (issues.length) fail('a11y-смоук (витрина):\n    ' + issues.slice(0, 12).join('\n    '));
    else ok(`a11y-смоук: все ${pagesList.length} страниц витрины — доступные имена, метки полей, alt, уникальные id, lang="ru", viewport`);

    await goto(page, '/demo/');
    await sleep(900);
    const demoProbs = verdict(await page.evaluate(audit));
    if (demoProbs.length) fail('a11y-смоук (демо): ' + demoProbs.join('; '));
    else ok('a11y-смоук: демо «Halo» — доступные имена, метки полей, уникальные id, lang="ru", viewport');
    if (errors.length) fail('волна 5 (a11y/контраст): ошибки консоли →\n    ' + errors.join('\n    '));
    else ok('волна 5: консоль чистая');
    await context.close();
  }
}
