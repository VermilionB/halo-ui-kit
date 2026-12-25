#!/usr/bin/env node
/* ui-kit · types — генерация dist/ui-kit.d.ts (TypeScript-декларации для глобала window.UIKit).
   Источник: tools/registry.mjs (реестр компонентов) + ядро src/core/*.js. Пишется в составе build.mjs
   или отдельно: node tools/types.mjs. Синтаксис проверяется tsc в tools/check.mjs (dev-only typescript). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildRegistry } from './registry.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function union(name, values, indent = '  ') {
  const list = values.map((v) => indent + '  | ' + JSON.stringify(v)).join('\n');
  return `${indent}export type ${name} =\n${list};`;
}

export function buildTypes() {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const reg = buildRegistry();
  const localeKeys = [...new Set(reg.components.flatMap((c) => c.localeKeys))].sort((a, b) => a.localeCompare(b, 'en'));
  const coreEvents = ['ui:accentchange', 'ui:motionchange', 'ui:themechange'];
  const events = [...new Set([...coreEvents, ...reg.components.flatMap((c) => c.events)])].sort((a, b) => a.localeCompare(b, 'en'));
  const jsNames = [...new Set(reg.components.flatMap((c) => c.js))].sort((a, b) => a.localeCompare(b, 'en'));
  const compIds = reg.components.map((c) => c.id);

  const dts = `/*! ui-kit v${pkg.version} | TypeScript declarations for dist/ui-kit.js (global window.UIKit)
   Сгенерировано tools/types.mjs из dist/registry.json и ядра; не редактируй вручную.
   Подключение: \`/// <reference types="ui-kit" />\` или \`import 'ui-kit/ui-kit.js'\` (side-effect), затем \`UIKit.*\`.
   Реестр компонентов: dist/registry.json (${reg.counts.components} компонентов, ${reg.counts.localeKeys} ключей локали, ${events.length} событий). */

export as namespace UIKit;
export = UIKit;

declare namespace UIKit {
${union('Theme', ['dark', 'light'])}
${union('ThemePreference', ['auto', 'dark', 'light'])}
${union('Accent', ['violet', 'mint', 'mono'])}
${union('ComponentId', compIds)}
${union('JsComponentName', jsNames)}
${union('EventName', events)}
${union('LocaleKey', localeKeys)}

  /** RGBA-цвет, как его возвращает UIKit.color()/UIKit.parseColor(). */
  interface Color { r: number; g: number; b: number; a: number }
  interface ThemeChangeDetail { theme: ThemePreference; accent: Accent; resolved: Theme }
  interface AccentChangeDetail { accent: Accent }
  interface MotionChangeDetail { reduced: boolean }

  /** Словарь микротекстов (${localeKeys.length} ключей по умолчанию, русский). */
  interface LocaleApi {
    define(map: Record<string, string>): LocaleApi;
    set(map: Record<string, string | null | undefined> | null): LocaleApi;
    reset(): LocaleApi;
    get(key?: undefined, vars?: Record<string, unknown>): Record<string, string>;
    get(key: LocaleKey | string, vars?: Record<string, unknown>): string;
    t(key: LocaleKey | string, vars?: Record<string, unknown>): string;
  }

  interface ThemeApi {
    get(): ThemePreference;
    resolved(): Theme;
    set(value: ThemePreference, opts?: { persist?: boolean }): void;
    toggle(target?: Element): string;
  }

  /** Токены пользовательского акцента: пара light/dark (остальное выводится автоматически) или полный набор. */
  interface AccentTokens {
    light?: string;
    dark?: string;
    accent?: string;
    hover?: string;
    active?: string;
    contrast?: string;
    soft?: string;
    softer?: string;
    glow?: string;
  }

  interface AccentApi {
    readonly options: string[];
    get(): Accent | string;
    set(value: Accent | (string & {}), opts?: { persist?: boolean }): void;
    define(name: string, tokens: { light: string; dark: string } | ({ accent: string } & AccentTokens)): AccentApi;
    undefine(name: string): AccentApi;
  }

  interface MotionApi {
    readonly reduced: boolean;
    onChange(cb: (reduced: boolean) => void): () => void;
    springs: Record<string, unknown>;
    spring(x: number, preset?: string): number;
    kick(x: number, preset?: string): number;
    follow(current: number, target: number, dt: number, k?: number): number;
  }

  interface UtilApi {
    clamp(v: number, min: number, max: number): number;
    lerp(a: number, b: number, t: number): number;
    seg(t: number, a: number, b: number): number;
    easeOut(t: number): number;
    easeOutQuart(t: number): number;
    easeOutQuint(t: number): number;
    easeInOut(t: number): number;
    easeInOutQuint(t: number): number;
    spring(x: number, w?: number, z?: number): number;
    kick(x: number, w?: number, z?: number): number;
    interpolate(text: string, vars?: Record<string, unknown> | null): string;
    pageItems(cur: number, total: number, sib?: number): Array<number | 'gap'>;
    snapValue(v: number, min: number, max: number, step: number): number;
    formatSize(bytes: number, units?: { b?: string; kb?: string; mb?: string }): string;
    pad2(n: number): string;
    toISODate(d: Date): string;
    parseISODate(s: string | null | undefined): Date | null;
    addDays(d: Date, n: number): Date;
    daysInMonth(year: number, monthIndex: number): number;
    normalizeSearch(s: string | null | undefined): string;
    matchesQuery(haystack: string, query: string): boolean;
  }

  interface OverlaysApi {
    FOCUSABLE: string;
    focusables(root: ParentNode): HTMLElement[];
    trapFocus(container: Element, event?: KeyboardEvent): void;
    lockScroll(): void;
    unlockScroll(): void;
    readonly scrollLocks: number;
    inertBackground(exceptEl?: Element | null): () => void;
    readonly inertLayers: number;
    onOutside(root: Element, handler: (event: Event) => void, opts?: Record<string, unknown>): () => void;
    place(floating: HTMLElement, anchor: Element, opts?: { align?: 'start' | 'end' | 'center'; side?: 'top' | 'bottom' | 'left' | 'right' | 'auto'; offset?: number; [key: string]: unknown }): void;
    focus(el: Element | null): void;
    isVisible(el: Element): boolean;
  }

  /* ── API компонентов (UIKit.get(el, name)) ─────────────────────────── */
  interface SelectApi { value: string; open(): void; close(): void; refresh(): void }
  interface SegmentedApi { value: string; index: number; set(valueOrIndex: string | number): void; refresh(): void }
  interface OdometerApi { value: number; set(value: number, opts?: { animate?: boolean; duration?: number; easing?: string }): void; refresh(): void }
  interface GaugeApi { value: number; set(value: number, opts?: { animate?: boolean; duration?: number; easing?: string; silent?: boolean }): void; setLabel(text: string): void; setCaption(text: string): void }
  interface PromptBarApi {
    value: string;
    state: string;
    setValue(text: string): void;
    focus(): void;
    setBusy(busy: boolean): void;
    startRecording(): void;
    stopRecording(): void;
    showPlan(plan: { eyebrow?: string; title?: string; items?: Array<{ meta?: string; text: string; note?: string }> }): void;
    hidePlan(): void;
    refresh(): void;
  }
  interface DashboardApi { period: number; setPeriod(i: number): void; setPeriods(list: unknown[]): void; highlight(zone: 'tvl' | 'chart' | 'health' | 'pools' | 'stake' | 'route' | null): void; layout(): void }
  interface PricingApi { period: 'monthly' | 'yearly'; selected: number; plans: unknown[]; setPeriod(period: 'monthly' | 'yearly'): void; setPlans(list: unknown[]): void; select(i: number): void; refreshZones(): void }
  interface ModalApi { isOpen: boolean; open(trigger?: Element): void; close(reason?: string): void }
  interface DrawerApi { isOpen: boolean; open(trigger?: Element): void; close(reason?: string): void }
  interface TooltipApi { isOpen: boolean; show(): void; hide(): void }
  interface PopoverApi { isOpen: boolean; open(): void; close(): void; toggle(): void }
  interface ProgressApi { value: number; indeterminate: boolean; set(value: number): void; setIndeterminate(flag: boolean): void; refresh(): void }
  interface AccordionApi { openIndexes: number[]; open(i: number): void; close(i: number): void; toggle(i: number): void; refresh(): void }
  interface HeaderApi { isOpen: boolean; open(): void; close(): void; toggle(): void }
  interface SidebarApi { isOpen: boolean; open(): void; close(): void; toggle(): void }
  interface TabsApi { value: string; index: number; select(valueOrIndex: string | number): void; refresh(): void }
  interface PaginationApi { page: number; pages: number; set(n: number): void; next(): void; prev(): void; setPages(n: number): void }
  interface DropdownMenuApi { isOpen: boolean; open(): void; close(): void; toggle(): void }
  interface CommandPaletteApi { isOpen: boolean; open(): void; close(): void; toggle(): void; setCommands(list: unknown[]): void }
  interface SliderApi { value: number; values: number[]; set(v: number | number[], opts?: { silent?: boolean }): void; refresh(): void }
  interface StepperApi { value: number; set(v: number, opts?: { silent?: boolean }): void; stepUp(): void; stepDown(): void; refresh(): void }
  interface FileUploadApi { files: File[]; add(files: FileList | File[]): void; remove(index: number): void; clear(): void; open(): void }
  interface CodeBlockApi { copy(): Promise<boolean>; readonly code: string }
  interface MessageScrollerApi { scrollToBottom(smooth?: boolean): void; scrollTo(top: number): void; refresh(): void }
  interface ChartApi { setData(data: { labels?: string[]; series?: Array<{ name: string; data: number[]; tone?: string }>; type?: string; title?: string; desc?: string; prefix?: string; unit?: string; compact?: boolean; legend?: boolean }): void; refresh(): void }
  interface DataTableApi { selected: number[]; page: number; pages: number; sort: unknown; setPage(n: number): void; setPageSize(n: number): void; setLoading(flag: boolean): void; clearSelection(): void; refresh(): void }
  interface ToggleGroupApi { value: string | string[]; set(value: string | string[]): void; refresh(): void }
  interface CalendarApi { value: string; values: string[]; month: { year: number; month: number }; set(iso: string | string[], opts?: { silent?: boolean }): void; select(iso: string): void; month(delta: number): void; refresh(): void }
  interface DatePickerApi { value: string; values: string[]; open(): void; close(): void; toggle(): void; set(v: string | string[], opts?: { silent?: boolean }): void; clear(opts?: Record<string, unknown>): void; refresh(): void }
  interface ComboboxApi { value: string; open(): void; close(): void; refresh(): void }
  interface ToastHandle { el: HTMLElement; close(reason?: string): void }
  interface ToastGlobal {
    show(opts: { tone?: 'info' | 'success' | 'warning' | 'danger'; title?: string; text?: string; duration?: number; action?: { label: string; onClick?: () => void } }): ToastHandle;
    closeAll(tone?: string): void;
  }

  /** Карта документированных API JS-компонентов: UIKit.get(el, name) возвращает точный тип. */
  interface ComponentApiMap {
    select: SelectApi;
    segmented: SegmentedApi;
    odometer: OdometerApi;
    gauge: GaugeApi;
    'prompt-bar': PromptBarApi;
    dashboard: DashboardApi;
    pricing: PricingApi;
    modal: ModalApi;
    drawer: DrawerApi;
    tooltip: TooltipApi;
    popover: PopoverApi;
    progress: ProgressApi;
    accordion: AccordionApi;
    header: HeaderApi;
    sidebar: SidebarApi;
    tabs: TabsApi;
    pagination: PaginationApi;
    'dropdown-menu': DropdownMenuApi;
    'command-palette': CommandPaletteApi;
    slider: SliderApi;
    stepper: StepperApi;
    'file-upload': FileUploadApi;
    'code-block': CodeBlockApi;
    'message-scroller': MessageScrollerApi;
    chart: ChartApi;
    'data-table': DataTableApi;
    'toggle-group': ToggleGroupApi;
    calendar: CalendarApi;
    'date-picker': DatePickerApi;
    combobox: ComboboxApi;
  }

  interface ComponentDefinition {
    selector: string;
    create(root: HTMLElement, ctx: Record<string, unknown>): Record<string, unknown>;
  }

  const version: string;
  const locale: LocaleApi;
  const theme: ThemeApi;
  const accent: AccentApi;
  const motion: MotionApi;
  const util: UtilApi;
  const overlays: OverlaysApi;
  const toast: ToastGlobal;
  function define(name: string, def: ComponentDefinition): void;
  function mount(el?: Element | Document): Element | Document;
  function destroy(el: Element): Element;
  function has(el: Element | null | undefined, name: string): boolean;
  function get<K extends keyof ComponentApiMap>(el: Element | null | undefined, name: K): ComponentApiMap[K] | null;
  function get<T = Record<string, unknown>>(el: Element | null | undefined, name: string): T | null;
  function get(el: Element | null | undefined): Record<string, unknown>;
  function components(): string[];
  function ready(fn: () => void): void;
  function uid(part?: string): string;
  function raf(fn: (time: number) => void): () => void;
  function emit<T = unknown>(target: EventTarget, type: string, detail?: T, opts?: { cancelable?: boolean }): boolean;
  function on<T = unknown>(target: EventTarget, type: EventName | string, handler: (event: CustomEvent<T>) => void, options?: AddEventListenerOptions | boolean): () => void;
  function color(value: string, el?: Element): Color;
  function rgba(color: Color | null | undefined, alpha?: number): string;
  function parseColor(value: string): Color | null;
  function ticker(fn: (time: number, dt: number) => void): () => void;
  function visible(el: Element, onChange: (visible: boolean) => void, opts?: { rootMargin?: string; threshold?: number | number[] }): () => void;
}

declare global {
  interface Window { UIKit: typeof UIKit }
}
`;
  return dts;
}

export function writeTypes() {
  const dts = buildTypes();
  const out = path.join(rootDir, 'dist', 'ui-kit.d.ts');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, dts, 'utf8');
  return dts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const dts = writeTypes();
  console.log(`ui-kit types: dist/ui-kit.d.ts — ${(Buffer.byteLength(dts, 'utf8') / 1024).toFixed(1)} КБ`);
}
