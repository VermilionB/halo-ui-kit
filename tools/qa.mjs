#!/usr/bin/env node
/* ui-kit · qa — визуальная и функциональная проверка витрины и демо (dev-only, Playwright + системный Chrome).
   Запуск: node tools/qa.mjs [папка_для_скриншотов]
   Оркестратор: стенд и пул модулей — tools/qa/harness.mjs, сценарии — tools/qa/*.mjs (идут параллельно, QA_JOBS=3).
   Сам поднимает статический сервер на 4179, гоняет сценарии в тёмной/светлой темах, на 1440/390,
   проверяет контраст, overflow, консоль. Скриншоты — для глазной проверки. */
import { runSuite } from './qa/harness.mjs';
import * as core from './qa/core.mjs';
import * as wave1 from './qa/wave1.mjs';
import * as wave2 from './qa/wave2.mjs';
import * as demo from './qa/demo.mjs';
import * as wave4Overlays from './qa/wave4-overlays.mjs';
import * as wave4Content from './qa/wave4-content.mjs';
import * as wave4Nav from './qa/wave4-nav.mjs';
import * as wave4Forms from './qa/wave4-forms.mjs';
import * as glass from './qa/glass.mjs';
import * as i18n from './qa/i18n.mjs';
import * as wave6 from './qa/wave6.mjs';
import * as wave7 from './qa/wave7.mjs';
import * as rtl from './qa/rtl.mjs';
import * as search from './qa/search.mjs';
import * as wave5 from './qa/wave5.mjs';
import * as pages from './qa/pages.mjs';
import * as fileReduced from './qa/file-reduced.mjs';
import * as sandbox from './qa/sandbox.mjs';
import * as wave8 from './qa/wave8.mjs';

await runSuite([
  core, wave1, wave2, demo,
  wave4Overlays, wave4Content, wave4Nav, wave4Forms,
  glass, i18n, wave6, wave7, rtl, search,
  wave5, pages, fileReduced, sandbox, wave8
]);
