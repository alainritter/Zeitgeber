/**
 * main — App-Shell (Web-Target). Verdrahtet Core, Provider (Achse A),
 * Zifferblatt-Ansicht (Achse B) und Fähigkeiten (Achse C) über die Registry.
 *
 * Phase-1-MVP (Spec §37): Core + object-bus + Registry, UI-freie Astro-Engine,
 * Provider Sonne/Mond, Zifferblatt mit Dämmerungszonen, Tag/Nacht-Theme,
 * Standort, DE/EN, Sonnenzeit-Versatz, Onboarding, Barrierefreiheit,
 * Fehlerzustände, Wandmodus-Grundfunktion.
 */

import './styles.css';

import { ObjectBus } from './core/object-bus';
import { mixHex, paletteForElevation, zoneForElevation, type Palette } from './core/theme-engine';
import { solarOffset, utcOffsetMinutes } from './core/time-engine';
import {
  DEFAULT_LOCATION,
  findCity,
  geolocationGranted,
  loadLocation,
  placeLabel,
  requestGeolocation,
  saveLocation,
  type LocationSource,
  type StoredLocation,
} from './core/location';
import type { GeoLocation, SunTimes } from './core/astro-engine';
import {
  dayAnchor,
  moonElongation,
  moonInfo,
  nextMoonPhases,
  sunPosition,
  sunTimes,
} from './core/astro-engine';
import { BODY_IDS, bodyStates, nextHorizonEvent, type BodyState } from './core/bodies';
import { lightBands, type LightBand } from './core/light-bands';
import { moonlightForecast } from './core/outdoor';
import { skyDirection } from './core/sky-vector';
import type { CelestialObject } from './core/types';
import { sunProvider } from './providers/sun';
import { moonProvider } from './providers/moon';
import { planetsProvider } from './providers/planets';
import { starsProvider } from './providers/stars';
import { deepSkyProvider } from './providers/deep-sky';
import { satellitesProvider } from './providers/satellites';
import { satCard, refreshTles } from './features/satellites';
import { renderCard, type Card, type CardContext } from './views/card';
import { renderDial } from './views/dial';
import type { Globe } from './views/globe';
import { moonDiscSvg } from './views/moon-disc';
import type { MoonSphere } from './views/moon-sphere';
import { renderObjectList } from './views/object-list';
import { renderSkyMap } from './views/sky-map';
import { buildOverlay, type DialOverlay, type OverlayId } from './core/dial-overlay';
import { showOnboarding, hasOnboarded, type OnboardProfile } from './features/onboarding';
import { WallMode } from './features/wallmode';
import {
  fetchNowcast,
  fetchWeather,
  weatherCard,
  weatherCondition,
  type WeatherNow,
} from './features/weather';
import { WeatherSky } from './features/weather-sky';
import {
  applyQuietPolicy,
  detectWeatherAlerts,
  topAlert,
  type Nowcast,
  type WeatherAlert,
} from './core/weather-alerts';
import { sceneForCode, WEATHER_SCENES, type WeatherScene } from './core/weather-scene';
import { fetchCivilWarnings, warnCard } from './features/civil-warnings';
import { nearestKreis, type CivilWarning } from './core/civil-warnings';
import { renderViewToBlob, shareOrDownload } from './features/share';
import { openSolarYield } from './features/solar-yield';
import { openPrayerTimes } from './features/prayer-times';
import { openChronobiology, currentChrono } from './features/chronobiology';
import { outdoorCard } from './features/outdoor';
import { openAbout } from './features/about';
import { wheelCard } from './features/wheel-of-year';
import { openGarden, openArchitecture } from './features/sun-hours-panels';
import { comfortCard, refreshComfortTemps } from './features/comfort';
import { wildlifeCard } from './features/wildlife';
import { droneCard } from './features/drone';
import { meteorCard } from './features/meteor-showers';
import { openKids } from './features/kids';
import {
  initReminders,
  openReminders,
  refreshReminderMeta,
  remindersEnabled,
} from './features/reminders';
import { icon, type IconName } from './icons';
import {
  azimuthDirKey,
  createTranslator,
  detectLang,
  saveLang,
  type Lang,
  type Translator,
} from './i18n';

// --- Zustand ----------------------------------------------------------------

let lang: Lang = detectLang();
let t: Translator = createTranslator(lang);
let location: StoredLocation = loadLocation() ?? DEFAULT_LOCATION;

const bus = new ObjectBus();
bus.register(sunProvider);
bus.register(moonProvider);
bus.register(planetsProvider); // optional, standardmäßig deaktiviert (§7.4)
bus.register(starsProvider); // optional, standardmäßig deaktiviert (§7.4)
bus.register(deepSkyProvider); // optional, standardmäßig deaktiviert (§7.4)
bus.register(satellitesProvider); // optional, standardmäßig deaktiviert (§7.4)

const app = document.getElementById('app') as HTMLElement;
let wall: WallMode;
type ViewId = 'globe' | 'dial' | 'list' | 'map';
type LayerId = 'planets' | 'stars' | 'deep-sky' | 'satellites';
let currentView: ViewId = 'globe';
let weather: WeatherNow | null = null;
// Der Abruf dauert spürbar; ohne eigenes Flag ist "lädt noch" von "kein Wetter
// am Ort verfügbar" nicht zu unterscheiden — beides wäre sonst `weather === null`.
let weatherLoading = true;
let civilWarnings: CivilWarning[] = [];
let nowcast: Nowcast | null = null;

// Wetterhimmel (§28): abschaltbare Hintergrundebene, persistiert, Default aus.
const SKY_KEY = 'zeitgeber.weatherSky';
let skyOn = ((): boolean => {
  try {
    return localStorage.getItem(SKY_KEY) === '1';
  } catch {
    return false;
  }
})();
let sky: WeatherSky;

/** Nur im Dev-Server: `?sky=storm&skyElev=-8` erzwingt Szene und Sonnenhöhe zum Durchklicken. */
function devSky(): { scene?: WeatherScene; elevation?: number } {
  if (!import.meta.env.DEV) return {};
  const q = new URLSearchParams(window.location.search);
  const scene = WEATHER_SCENES.find(s => s === q.get('sky'));
  const elev = q.get('skyElev');
  return { scene, elevation: elev === null ? undefined : Number(elev) };
}

// Zeitreise (§24): null = Live (jetzt), sonst eingefrorener Zeitpunkt.
let frozenTime: Date | null = null;
const currentTime = (): Date => frozenTime ?? new Date();
const rerender = (): void => render(currentTime());

// Ans Zifferblatt geheftetes Modul-Overlay (§22, §29). Persistiert, Default aus.
const OVERLAY_KEY = 'zeitgeber.dialOverlay';
const loadOverlay = (): OverlayId | null => {
  try {
    return localStorage.getItem(OVERLAY_KEY) === 'outdoor' ? 'outdoor' : null;
  } catch {
    return null;
  }
};
let dialOverlay: OverlayId | null = loadOverlay();

function setDialOverlay(id: OverlayId | null): void {
  dialOverlay = id;
  try {
    if (id) localStorage.setItem(OVERLAY_KEY, id);
    else localStorage.removeItem(OVERLAY_KEY);
  } catch {
    /* ignore */
  }
  rerender();
}

// Ab 900px sitzt der Ansicht-Umschalter in der Kopfzeile, darunter in einer eigenen Zeile.
const DESKTOP_LAYOUT_QUERY = window.matchMedia('(min-width: 900px)');

function applyDesktopLayout(): void {
  const columns = DESKTOP_LAYOUT_QUERY.matches;
  const target = columns ? $('.topbar__mid') : $('.controls');
  target.appendChild($('.seg'));
}

DESKTOP_LAYOUT_QUERY.addEventListener('change', applyDesktopLayout);

// --- Formatierung -----------------------------------------------------------

// Ohne timeZone bilden alle Zeit-Readouts immer die Geräte-Zeitzone ab, auch
// wenn ein anderer Ort ausgewählt ist (§7.1: Sonnenzeit-Versatz ist ortsbezogen,
// die gesetzliche Zeit muss deshalb konsequent in derselben Ortszeitzone
// stehen wie der verglichene Sonnenhöchststand — sonst passen beide Zahlen
// nicht zueinander).
const fmtTime = (d: Date, withSeconds = false, timeZone?: string): string =>
  new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
  }).format(d);

function fmtDuration(totalMin: number): string {
  const m = Math.abs(totalMin);
  const h = Math.floor(m / 60);
  const min = m % 60;
  if (h === 0) return `${min} ${t('unit.min')}`;
  return `${h} ${t('unit.hour')} ${min} ${t('unit.min')}`;
}

// --- Menü-Inhalte (Ebenen + Module) -----------------------------------------
// Lucide-Icons statt Emojis, je Modul in einer eigenen, ruhigen Farbe (§11).

interface LayerDef {
  id: LayerId;
  labelKey: string;
  icon: IconName;
  color: string;
}

const LAYERS: LayerDef[] = [
  { id: 'planets', labelKey: 'layer.planets', icon: 'globe', color: '#C97A4A' },
  { id: 'stars', labelKey: 'layer.stars', icon: 'star', color: '#E0C24E' },
  { id: 'deep-sky', labelKey: 'layer.deepsky', icon: 'telescope', color: '#8D6FE7' },
  { id: 'satellites', labelKey: 'layer.satellites', icon: 'satellite', color: '#4FB6A0' },
];

const LAYERS_KEY = 'zeitgeber.layers';
const loadEnabledLayers = (): LayerId[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(LAYERS_KEY) ?? '[]') as string[];
    return raw.filter((k): k is LayerId => LAYERS.some(l => l.id === k));
  } catch {
    return [];
  }
};

function saveEnabledLayers(): void {
  try {
    localStorage.setItem(
      LAYERS_KEY,
      JSON.stringify(LAYERS.filter(l => bus.isEnabled(l.id)).map(l => l.id))
    );
  } catch {
    /* Auswahl ist Komfort, kein Zustand, ohne den die Uhr scheitert. */
  }
}

/** Schaltet eine Himmels-Ebene an/aus und persistiert (§7.4) — analog zu setInfoModuleEnabled. */
function setLayerEnabled(id: LayerId, on: boolean): void {
  bus.setEnabled(id, on);
  saveEnabledLayers();
  // Frische Netzdaten nur beim Einschalten (§20).
  if (on && id === 'satellites') void refreshTles().then(() => rerender());
}

for (const id of loadEnabledLayers()) bus.setEnabled(id, true);

interface ToolModuleDef {
  key: string;
  labelKey: string;
  icon: IconName;
  color: string;
  open: (now: Date) => void;
}

// Werkzeuge — Formulare/Rechner, öffnen als Bottom-Sheet, auf Zuruf (§7.4).
const TOOL_MODULES: ToolModuleDef[] = [
  {
    key: 'chrono',
    labelKey: 'chrono.button',
    icon: 'moon',
    color: '#8D6FE7',
    open: now =>
      openChronobiology(
        solarOffset(now, location, location.timeZone).minutes,
        location,
        now,
        t,
        () => rerender()
      ),
  },
  {
    key: 'solar',
    labelKey: 'solar.button',
    icon: 'zap',
    color: '#E0A93C',
    open: now => openSolarYield(location, now, t),
  },
  {
    key: 'arch',
    labelKey: 'arch.button',
    icon: 'building-2',
    color: '#7C93B0',
    open: now => openArchitecture(location, now, t),
  },
  {
    key: 'garden',
    labelKey: 'garden.button',
    icon: 'sprout',
    color: '#5FA968',
    open: now => openGarden(location, now, t),
  },
  {
    key: 'prayer',
    labelKey: 'prayer.button',
    icon: 'moon-star',
    color: '#8FA6D8',
    open: now => openPrayerTimes(location, now, t),
  },
  {
    key: 'kids',
    labelKey: 'kids.button',
    icon: 'baby',
    color: '#E56B9B',
    open: now => openKids(location, now, t),
  },
];

type InfoModuleKey =
  'outdoor' | 'wildlife' | 'drone' | 'comfort' | 'weather' | 'warn' | 'wheel' | 'sat' | 'meteor';

type GroupId = 'outdoor' | 'home' | 'sky';

interface InfoModuleDef {
  key: InfoModuleKey;
  labelKey: string;
  titleKey: string;
  icon: IconName;
  color: string;
  group: GroupId;
  card: (ctx: CardContext) => Card;
  /** Einmaliges Nachladen von Netzdaten, wenn die Karte eingeschaltet wird (§20). */
  onEnable?: () => void;
  /** Kurzer Zusatztext unter dem Label im Menü, z. B. eine Länder-Einschränkung. */
  hintKey?: string;
}

// Info-Module — reine Anzeige, bleiben als Dauer-Karte sichtbar, solange eingeschaltet (§7.4,
// persistiert). Die Reihenfolge bestimmt die Nummer der Karte (01–09).
const INFO_MODULES: InfoModuleDef[] = [
  {
    key: 'outdoor',
    labelKey: 'outdoor.button',
    titleKey: 'outdoor.title',
    icon: 'compass',
    color: '#4F9E8C',
    group: 'outdoor',
    card: ctx => outdoorCard(ctx, dialOverlay === 'outdoor'),
  },
  {
    key: 'wildlife',
    labelKey: 'wildlife.button',
    titleKey: 'wildlife.title',
    icon: 'bird',
    color: '#C98A5E',
    group: 'outdoor',
    card: wildlifeCard,
  },
  {
    key: 'drone',
    labelKey: 'drone.button',
    titleKey: 'drone.title',
    icon: 'radar',
    color: '#5AA0D6',
    group: 'outdoor',
    card: droneCard,
  },
  {
    key: 'comfort',
    labelKey: 'comfort.button',
    titleKey: 'comfort.title',
    icon: 'thermometer-sun',
    color: '#E8794A',
    group: 'home',
    card: comfortCard,
    onEnable: () => void refreshComfortTemps(location).then(() => rerender()),
  },
  {
    key: 'weather',
    labelKey: 'weather.card',
    titleKey: 'weather.card',
    icon: 'cloud-sun',
    color: '#6FA3C7',
    group: 'home',
    card: ctx => weatherCard(ctx, weather, weatherLoading, weatherAlertText()),
  },
  {
    key: 'warn',
    labelKey: 'warn.button',
    titleKey: 'warn.title',
    icon: 'triangle-alert',
    color: '#C94F3D',
    group: 'home',
    card: ctx => warnCard(ctx, civilWarnings, nearestKreis(location)?.name ?? null),
    hintKey: 'warn.outsideDe',
  },
  {
    key: 'wheel',
    labelKey: 'wheel.button',
    titleKey: 'wheel.title',
    icon: 'orbit',
    color: '#C77FA8',
    group: 'sky',
    card: wheelCard,
  },
  {
    key: 'sat',
    labelKey: 'sat.button',
    titleKey: 'sat.title',
    icon: 'satellite',
    color: '#9AA0AD',
    group: 'sky',
    card: satCard,
    onEnable: () => void refreshTles().then(() => rerender()),
  },
  {
    key: 'meteor',
    labelKey: 'meteor.button',
    titleKey: 'meteor.title',
    icon: 'sparkles',
    color: '#C9A94B',
    group: 'sky',
    card: meteorCard,
  },
];

const INFO_MODULES_KEY = 'zeitgeber.infoModules';
/** Ohne gespeicherte Auswahl sind alle Karten an (Redesign, Karte 769). */
const loadEnabledInfoModules = (): Set<InfoModuleKey> => {
  const all = INFO_MODULES.map(m => m.key);
  try {
    const raw = localStorage.getItem(INFO_MODULES_KEY);
    if (raw === null) return new Set(all);
    const saved = JSON.parse(raw) as string[];
    return new Set(all.filter(k => saved.includes(k)));
  } catch {
    return new Set(all);
  }
};
let enabledInfoModules: Set<InfoModuleKey> = loadEnabledInfoModules();

function saveEnabledInfoModules(): void {
  try {
    localStorage.setItem(INFO_MODULES_KEY, JSON.stringify([...enabledInfoModules]));
  } catch {
    /* Auswahl ist Komfort, kein Zustand, ohne den die Uhr scheitert. */
  }
}

/** Schaltet eine Info-Karte an/aus, persistiert und lädt bei Bedarf nach (§20). */
function setInfoModuleEnabled(key: InfoModuleKey, on: boolean): void {
  if (on === enabledInfoModules.has(key)) return;
  if (on) enabledInfoModules.add(key);
  else enabledInfoModules.delete(key);
  saveEnabledInfoModules();
  if (on) INFO_MODULES.find(m => m.key === key)?.onEnable?.();
}

function toggleInfoModule(key: InfoModuleKey, row: HTMLElement): void {
  const on = !enabledInfoModules.has(key);
  setInfoModuleEnabled(key, on);
  row.setAttribute('aria-checked', String(on));
  rerender();
}

/** Auswahl komplett ersetzen (Onboarding). */
function setInfoModules(keys: InfoModuleKey[]): void {
  for (const m of INFO_MODULES) setInfoModuleEnabled(m.key, keys.includes(m.key));
}

// Bedürfnis-Profil aus dem Onboarding (§14-Erweiterung) → nur die passenden Karten zeigen.
// solar/sleep enthalten zusätzlich ein Werkzeug ohne An/Aus-Zustand (TOOL_MODULES) —
// statt es zu „aktivieren“, öffnen wir es einmalig als Kennenlern-Moment.
function applyOnboardProfile(profile: OnboardProfile | null): void {
  if (!profile) return;
  switch (profile) {
    case 'outdoor':
      setInfoModules(['outdoor', 'wildlife', 'drone', 'comfort', 'weather', 'warn']);
      break;
    case 'space':
      setInfoModules(['weather', 'wheel', 'sat', 'meteor']);
      (['stars', 'planets', 'deep-sky', 'satellites'] as const).forEach(id =>
        setLayerEnabled(id, true)
      );
      break;
    case 'solar':
      setInfoModules(['outdoor', 'comfort', 'weather', 'wheel']);
      TOOL_MODULES.find(m => m.key === 'solar')?.open(currentTime());
      break;
    case 'sleep':
      setInfoModules(['outdoor', 'wildlife', 'comfort', 'weather']);
      TOOL_MODULES.find(m => m.key === 'chrono')?.open(currentTime());
      break;
  }
  buildDrawer(); // Menü zeigt sonst noch den vor-onboarding Stand (§11)
  rerender();
}

// --- App-Gerüst -------------------------------------------------------------

app.innerHTML = `
  <div class="frame">
    <header class="topbar">
      <div class="topbar__row">
        <div class="brand">
          <svg class="brand__mark" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13"/><circle cx="15" cy="15" r="7" stroke-dasharray="2 2"/><path d="M15 0v8M15 22v8M0 15h8M22 15h8"/><circle class="brand__dot" cx="21.5" cy="8.5" r="2.6"/></svg>
          <div>
            <div class="brand__name" data-i18n="app.title"></div>
            <div class="brand__tag" data-i18n="app.tagline"></div>
          </div>
        </div>
        <div class="topbar__mid"></div>
        <div class="topbar__actions">
          <span class="topbar__coords" id="coords"></span>
          <button class="iconbtn iconbtn--warn" id="warn-badge" hidden>${icon('triangle-alert')}</button>
          <button class="iconbtn" id="t-share">${icon('share')}</button>
          <button class="iconbtn" id="burger" aria-haspopup="dialog" aria-expanded="false">${icon('menu')}</button>
        </div>
      </div>
      <div class="ruler"></div>
    </header>

    <div class="controls">
      <div class="seg" role="tablist" aria-label="Ansicht">
        <button class="seg__btn is-active" id="view-globe" role="tab" aria-selected="true" aria-controls="view-wrap" data-i18n="view.globe"></button>
        <button class="seg__btn" id="view-dial" role="tab" aria-selected="false" aria-controls="view-wrap" data-i18n="view.dial"></button>
        <button class="seg__btn" id="view-map" role="tab" aria-selected="false" aria-controls="view-wrap" data-i18n="view.map"></button>
        <button class="seg__btn" id="view-list" role="tab" aria-selected="false" aria-controls="view-wrap" data-i18n="view.list"></button>
      </div>
    </div>

    <main class="stage">
      <div class="col col--read">
        <form class="where" id="loc-search">
          <span class="where__pin" aria-hidden="true">${icon('map-pin')}</span>
          <input id="loc-input" type="text" autocomplete="off" />
          <span class="where__date" id="where-date"></span>
          <button class="where__submit" type="submit" data-i18n="loc.manual"></button>
          <span class="where__msg" id="loc-msg" role="status" hidden></span>
        </form>

        <section class="times" id="readout">
          <div class="times__legal">
            <span class="micro" id="legal-label"></span>
            <span class="times__big" id="legal-time">–</span>
          </div>
          <div class="times__solar">
            <span class="micro"><span data-i18n="dial.solarTime"></span><span class="times__long"> · <span data-i18n="dial.trueSolar"></span></span></span>
            <span class="times__sun" id="solar-time">–</span>
          </div>
        </section>

        <section class="offset">
          <span class="offset__delta" id="delta">–</span>
          <p class="offset__line" id="offset-line"></p>
          <p class="offset__explain" id="offset-explain"></p>
        </section>

        <section class="elev" aria-labelledby="elev-h">
          <div class="elev__head">
            <h2 class="micro" id="elev-h" data-i18n="elev.title"></h2>
            <span class="elev__v" id="elev-v">–</span>
          </div>
          <div class="elev__bar" aria-hidden="true"><i style="left:40%"></i><i style="left:43.33%"></i><i style="left:46.67%"></i><i class="is-zero" style="left:50%"></i><span class="elev__mark" id="elev-mark"></span></div>
          <div class="elev__ticks" aria-hidden="true"><span>−90°</span><span data-i18n="elev.horizon"></span><span>+90°</span></div>
        </section>

        <section class="panel lights" aria-labelledby="lights-h">
          <h2 class="micro panel__h" id="lights-h" data-i18n="lights.title"></h2>
          <ul class="lights__list" id="lights-list"></ul>
        </section>
      </div>

      <div class="col col--dial">
        <div class="view-wrap" id="view-wrap">
          <div class="view" id="view"></div>
          <div class="globe" id="globe" role="img" tabindex="0"></div>
          <button class="globe__play" id="t-play" type="button"></button>
        </div>
        <div class="dial-tip" id="dial-tip" role="tooltip" hidden></div>
        <div class="overlay-key" id="overlay-key" hidden></div>

        <section class="facts">
          <div class="facts__cell">
            <span class="micro" data-i18n="facts.outside"></span>
            <span class="facts__v" id="fact-temp">–</span>
            <span class="facts__sub" id="fact-weather"></span>
          </div>
          <div class="facts__cell">
            <span class="micro" data-i18n="facts.day"></span>
            <span class="facts__v" id="fact-day">–</span>
            <span class="facts__sub" id="fact-sun"></span>
          </div>
        </section>
      </div>

      <div class="col col--sky">
        <section class="panel moon" aria-labelledby="moon-h">
          <div class="card__head">
            <h2 class="micro" id="moon-h" data-i18n="moonp.title"></h2>
            <span class="tag tag--moon" id="moon-chip"></span>
          </div>
          <div class="moon__stage">
            <div class="moon__view" id="moon-view" role="img"></div>
            <svg class="moon__rings" id="moon-rings" viewBox="0 0 200 200" aria-hidden="true"></svg>
          </div>
          <div class="moon__lit"><span class="facts__v" id="moon-illum">–</span><span class="micro" data-i18n="moonp.lit"></span></div>
          <dl class="card__rows" id="moon-rows"></dl>
        </section>

        <section class="panel bodies" aria-labelledby="bodies-h">
          <h2 class="micro panel__h" id="bodies-h" data-i18n="bodies.title"></h2>
          <ul class="bodies__list" id="bodies-list"></ul>
        </section>
      </div>

      <section class="panel timeline" aria-labelledby="timeline-h">
        <div class="timeline__head">
          <h2 class="micro" id="timeline-h" data-i18n="timeline.title"></h2>
          <div class="timeline__key">
            <span><i data-band="day"></i><b data-i18n="band.day"></b></span>
            <span><i data-band="golden"></i><b data-i18n="band.golden"></b></span>
            <span><i data-band="blue"></i><b data-i18n="band.blue"></b></span>
            <span><i data-band="twilight"></i><b data-i18n="band.twilight"></b></span>
          </div>
        </div>
        <div class="timeline__track">
          <span class="timeline__now" id="timeline-now"></span>
          <span class="timeline__mark" id="timeline-mark"></span>
          <div class="timeline__bands" id="timeline-bands" aria-hidden="true"></div>
          <div class="ruler" aria-hidden="true"></div>
          <input class="timeline__range" id="timeline-bar" type="range" min="0" max="1439" step="1" />
          <div class="timeline__ticks" aria-hidden="true"><span>00</span><span>03</span><span>06</span><span>09</span><span>12</span><span>15</span><span>18</span><span>21</span><span>24</span></div>
        </div>
        <div class="timebar">
          <button class="chip" id="t-day-back" data-i18n="time.dayBack"></button>
          <button class="chip" id="t-hr-back" data-i18n="time.hourBack"></button>
          <input class="t-input" id="t-input" type="datetime-local" />
          <button class="chip" id="t-hr-fwd" data-i18n="time.hourFwd"></button>
          <button class="chip" id="t-day-fwd" data-i18n="time.dayFwd"></button>
          <button class="chip chip--solid" id="t-now" data-i18n="time.now"></button>
        </div>
      </section>
    </main>

    <div class="modules" id="modules"></div>

    <footer class="foot">
      <div class="ruler"></div>
      <div class="foot__row">
        <span class="micro" data-i18n="footer.local"></span>
        <button class="foot__link" id="foot-modules" type="button"><span data-i18n="footer.modules"></span> →</button>
      </div>
    </footer>
  </div>

  <div class="drawer" id="drawer" hidden>
    <div class="drawer__scrim" id="drawer-scrim"></div>
    <aside class="drawer__panel" id="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div class="drawer__head">
        <span class="drawer__title" id="drawer-title" data-i18n="menu.title"></span>
        <button class="iconbtn" id="drawer-close" aria-label="Menü schließen">${icon('x')}</button>
      </div>
      <div class="drawer__body" id="drawer-body">
        <section class="drawer__section">
          <h3 class="drawer__h" data-i18n="menu.layers"></h3>
          <div class="mlist" id="drawer-layers"></div>
        </section>
        <section class="drawer__section">
          <h3 class="drawer__h" data-i18n="menu.modules"></h3>
          <div class="mlist" id="drawer-modules"></div>
        </section>
        <section class="drawer__section">
          <h3 class="drawer__h" data-i18n="menu.tools"></h3>
          <div class="mlist" id="drawer-tools"></div>
        </section>
        <section class="drawer__section">
          <h3 class="drawer__h" data-i18n="menu.settings"></h3>
          <div class="mlist" id="drawer-settings"></div>
        </section>
      </div>
    </aside>
  </div>
`;

const $ = <T extends HTMLElement = HTMLElement>(sel: string): T => app.querySelector(sel) as T;

function applyStaticI18n(): void {
  document.documentElement.lang = lang; // WCAG 3.1.1
  app.querySelectorAll<HTMLElement>('[data-i18n]').forEach(node => {
    node.textContent = t(node.dataset.i18n as string);
  });
  for (const [sel, key] of [
    ['#burger', 'menu.open'],
    ['#t-share', 'share.button'],
    ['#globe', 'globe.a11y'],
    ['#timeline-bar', 'timeline.slider'],
    ['#t-input', 'time.point'],
    ['#t-day-back', 'time.dayBackLong'],
    ['#t-hr-back', 'time.hourBackLong'],
    ['#t-hr-fwd', 'time.hourFwdLong'],
    ['#t-day-fwd', 'time.dayFwdLong'],
  ])
    $(sel).setAttribute('aria-label', t(key));
  $('#drawer-close').setAttribute('aria-label', t('menu.close'));
  renderWarnBadge();
  const locInput = $('#loc-input') as HTMLInputElement;
  locInput.placeholder = t('loc.placeholder');
  locInput.setAttribute('aria-label', t('loc.manual'));
  buildDrawer();
}

// --- Menü-Drawer (§11) ------------------------------------------------------

const iconSpan = (name: IconName, color: string): string =>
  `<span class="mrow__ic" style="color:${color}">${icon(name)}</span>`;

function buildDrawer(): void {
  // Ebenen — Kippschalter je Himmels-Provider.
  $('#drawer-layers').innerHTML =
    LAYERS.map(
      l => `
    <button class="mrow" data-layer="${l.id}" role="switch" aria-checked="${bus.isEnabled(l.id)}">
      ${iconSpan(l.icon, l.color)}
      <span class="mrow__label">${t(l.labelKey)}</span>
      <span class="mrow__switch" aria-hidden="true"></span>
    </button>`
    ).join('') +
    `
    <button class="mrow" data-set="sky" role="switch" aria-checked="${skyOn}">
      ${iconSpan('cloud-sun', '#6FA3C7')}
      <span class="mrow__label">${t('weather.sky')}</span>
      <span class="mrow__switch" aria-hidden="true"></span>
    </button>`;

  // Info-Module — Kippschalter, Karte erscheint/verschwindet im Content-Bereich.
  $('#drawer-modules').innerHTML = INFO_MODULES.map(
    m => `
    <button class="mrow" data-info="${m.key}" role="switch" aria-checked="${enabledInfoModules.has(m.key)}">
      ${iconSpan(m.icon, m.color)}
      <span class="mrow__label">
        ${t(m.labelKey)}
        ${m.hintKey ? `<span class="mrow__sub">${t(m.hintKey)}</span>` : ''}
      </span>
      <span class="mrow__switch" aria-hidden="true"></span>
    </button>`
  ).join('');

  // Werkzeuge — öffnen jeweils ein Bottom-Sheet.
  $('#drawer-tools').innerHTML = TOOL_MODULES.map(
    m => `
    <button class="mrow" data-mod="${m.key}">
      ${iconSpan(m.icon, m.color)}
      <span class="mrow__label">${t(m.labelKey)}</span>
      <span class="mrow__chev">${icon('chevron-right')}</span>
    </button>`
  ).join('');

  // Einstellungen — Sprache, Wandmodus, Info.
  const langName = lang === 'de' ? 'Deutsch' : 'English';
  $('#drawer-settings').innerHTML = `
    <button class="mrow" data-set="lang">
      ${iconSpan('languages', '#6C8ED6')}
      <span class="mrow__label">${t('settings.language')}</span>
      <span class="mrow__val">${langName}</span>
    </button>
    <button class="mrow" data-set="reminders">
      ${iconSpan('bell', '#E0A93C')}
      <span class="mrow__label">${t('remind.button')}</span>
      <span class="mrow__val">${remindersEnabled() ? t('remind.stateOn') : t('remind.stateOff')}</span>
    </button>
    <button class="mrow" data-set="wall" aria-pressed="${wall?.isActive ? 'true' : 'false'}">
      ${iconSpan('monitor', '#8D7BC0')}
      <span class="mrow__label">${t(wall?.isActive ? 'wall.exit' : 'wall.enter')}</span>
      <span class="mrow__chev">${icon('chevron-right')}</span>
    </button>
    <button class="mrow" data-set="about">
      ${iconSpan('info', '#4F9E8C')}
      <span class="mrow__label">${t('about.button')}</span>
      <span class="mrow__chev">${icon('chevron-right')}</span>
    </button>`;
}

let lastFocus: HTMLElement | null = null;

function openDrawer(): void {
  lastFocus = document.activeElement as HTMLElement;
  const drawer = $('#drawer');
  drawer.hidden = false;
  // Reflow, dann is-open für die Slide-in-Animation.
  void drawer.offsetWidth;
  drawer.classList.add('is-open');
  $('#burger').setAttribute('aria-expanded', 'true');
  ($('#drawer-close') as HTMLButtonElement).focus();
}

function closeDrawer(): void {
  const drawer = $('#drawer');
  if (drawer.hidden) return;
  drawer.classList.remove('is-open');
  $('#burger').setAttribute('aria-expanded', 'false');
  window.setTimeout(() => {
    drawer.hidden = true;
  }, 280);
  lastFocus?.focus();
}

// --- Haupt-Render -----------------------------------------------------------

/** Mitternacht am Ort als Epoch-Millisekunden. */
const localMidnight = (now: Date, tz: number): number => {
  const local = now.getTime() + tz * 60_000;
  return local - (((local % 86_400_000) + 86_400_000) % 86_400_000) - tz * 60_000;
};

const signed = (v: number, digits = 1): string =>
  `${v < 0 ? '−' : '+'}${Math.abs(v)
    .toFixed(digits)
    .replace('.', lang === 'de' ? ',' : '.')}°`;

const height = (h: { elevation: number; azimuth: number }): string =>
  `${signed(h.elevation)} · ${t(azimuthDirKey(h.azimuth, 'dirShort'))}`;

/** Lichtabschnitte des Tages, je Tag und Ort einmal berechnet. */
let bandsCache: { key: string; bands: LightBand[] } | null = null;
function bandsFor(dayStart: number): LightBand[] {
  const key = `${dayStart}|${location.latitude}|${location.longitude}`;
  if (bandsCache?.key !== key) bandsCache = { key, bands: lightBands(dayStart, location) };
  return bandsCache.bands;
}

/** Nächster Wechsel zwischen Hell und Dunkel: nachts der Beginn der Morgendämmerung. */
function nextLightChange(now: Date, day: Date, times: SunTimes): Date | null {
  const tomorrow = sunTimes(new Date(day.getTime() + 86_400_000), location);
  return (
    [times.civilDawn, times.sunrise, times.sunset, times.civilDusk, tomorrow.civilDawn].find(
      (d): d is Date => d !== null && d > now
    ) ?? null
  );
}

/** `cards: false` lässt die Modul-Karten stehen (Tageslauf: viele Bilder je Sekunde). */
function render(now: Date, { cards = true } = {}): void {
  const objects = bus.collect({ time: now, location });
  const sun = sunPosition(now, location);
  const tz = utcOffsetMinutes(now, location.timeZone);
  const day = dayAnchor(now, tz);
  const times = sunTimes(day, location);
  const dayStart = localMidnight(now, tz);
  const bands = bandsFor(dayStart);
  const bodies = bodyStates(now, location);
  const off = solarOffset(now, location, location.timeZone);

  const {
    palette,
    nightness,
    sky: gradient,
  } = paletteForElevation(devSky().elevation ?? sun.elevation);
  applyPalette(palette, gradient, nightness);
  wall?.setNightness(nightness);
  updateSky(sun.elevation, palette);

  renderView(now, objects, { tz, day, times, bands, palette, sun, offset: off.minutes });
  renderGlobe(sun, bodies, palette);

  // Ablesung — konsequent in der Zeitzone des ausgewählten Ortes, sonst widerspricht sich die
  // gesetzliche Zeit mit dem verglichenen Sonnenstand.
  renderSeconds(now);
  $('#legal-label').textContent = `${t('dial.legalTime')} · ${zoneName(now).split(' · ')[0]}`;
  const solarClock = new Date(now.getTime() - off.minutes * 60_000);
  $('#solar-time').textContent = fmtTime(solarClock, false, location.timeZone);
  $('#delta').textContent =
    `Δ ${off.minutes < 0 ? '−' : '+'}${fmtDuration(off.minutes).toUpperCase()}`;
  $('#offset-line').textContent =
    Math.abs(off.minutes) < 2
      ? t('offset.exact')
      : t(off.minutes > 0 ? 'offset.ahead' : 'offset.behind', { m: fmtDuration(off.minutes) });
  $('#offset-explain').textContent = t('offset.explain', {
    noon: fmtTime(off.solarNoon, false, location.timeZone),
  });
  $('#coords').textContent = coordinates();
  $('#where-date').textContent = `· ${dateLabel(now)}`;

  $('#elev-v').textContent = height(sun);
  $('#elev-mark').style.left = `${((sun.elevation + 90) / 180) * 100}%`;

  renderLights(now, day, times);
  renderMoon(now, bodies);
  renderBodies(now, bodies);
  renderFacts(times);
  renderTimeline(now, dayStart, bands);
  renderLocbar();
  if (cards) renderCards(now);
  updateTimebar(now);
  sky?.adaptZones();
}

/** Ansicht (Achse B): Kugel, Zifferblatt, Himmelskarte oder Objektliste. */
let viewKey = '';
function renderView(
  now: Date,
  objects: CelestialObject[],
  d: {
    tz: number;
    day: Date;
    times: SunTimes;
    bands: LightBand[];
    palette: Palette;
    sun: { elevation: number; azimuth: number };
    offset: number;
  }
): void {
  const view = $('#view');
  $('#view-wrap').dataset.view = currentView;
  $('#t-play').textContent = `${playing ? 'II' : '▶'} ${fmtTime(now, false, location.timeZone)}`;
  $('#t-play').setAttribute('aria-label', t(playing ? 'time.pause' : 'time.play'));
  if (currentView !== 'dial') {
    viewKey = '';
    if (currentView === 'map') view.replaceChildren(renderSkyMap(objects, t).svg);
    else if (currentView === 'list') view.replaceChildren(renderObjectList(objects, t));
    else view.replaceChildren(); // die Kugel hat ihre eigene Ebene (renderGlobe)
    renderOverlayKey(null);
    return;
  }

  const chr = currentChrono();
  // Das Zifferblatt zeigt Minuten: nur neu zeichnen, wenn sich sichtbar etwas ändert.
  const key = [
    Math.floor(now.getTime() / 60_000),
    location.latitude,
    location.longitude,
    lang,
    dialOverlay,
    frozenTime === null,
    d.palette.bg,
    d.palette.text,
    chr?.idealOnsetMin,
    chr?.idealWakeMin,
  ].join('|');
  if (key === viewKey) return;
  viewKey = key;

  const overlay = buildOverlay(dialOverlay, d.day, location);
  view.replaceChildren(
    renderDial({
      time: now,
      tzOffsetMinutes: d.tz,
      zone: zoneName(now),
      place: placeLabel(location),
      dateLabel: dateLabel(now),
      coordinates: coordinates(),
      live: frozenTime === null,
      times: d.times,
      bands: d.bands,
      offsetMinutes: d.offset,
      nextLight: nextLightChange(now, d.day, d.times),
      palette: d.palette,
      a11yLabel: t('a11y.dialState', {
        elev: Math.round(d.sun.elevation),
        dir: t(azimuthDirKey(d.sun.azimuth)),
        time: fmtTime(now, false, location.timeZone),
        zone: t(zoneForElevation(d.sun.elevation).nameKey),
      }),
      t,
      chrono: chr,
      overlay,
    })
  );
  renderOverlayKey(overlay);
}

// --- 3D (three.js): Standort-Kugel und Mond -----------------------------------
// Eigenes Paket, nach dem ersten Bild geladen. Ohne WebGL entfällt die Kugel-Ansicht
// zugunsten des Zifferblatts, und der Mond erscheint als gezeichnete Scheibe.

let globe: Globe | null = null;
let moonSphere: MoonSphere | null = null;

async function load3D(): Promise<void> {
  try {
    const [g, m] = await Promise.all([import('./views/globe'), import('./views/moon-sphere')]);
    globe = new g.Globe($('#globe'));
    $('#moon-view').replaceChildren();
    moonSphere = new m.MoonSphere($('#moon-view'));
  } catch (err) {
    console.warn('3D-Ansicht nicht verfügbar:', err);
  }
  if (!globe) {
    $('#view-globe').hidden = true;
    if (currentView === 'globe') setView('dial');
  }
  rerender();
}

function renderGlobe(
  sun: { elevation: number; azimuth: number },
  bodies: BodyState[],
  p: Palette
): void {
  globe?.update({
    sun: skyDirection(sun, location),
    sunLabel: t('object.sun'),
    bodies: bodies.map(b => ({
      id: b.id,
      dir: skyDirection(b, location),
      label: t(`object.${b.id}`),
      altitude: signed(b.elevation, 0),
      up: b.up,
    })),
    location,
    place: placeLabel(location),
    colors: {
      bg: p.bg,
      ink: p.text,
      dim: p.textDim,
      faint: mixHex(p.textDim, p.bg, 0.3),
      accent: p.accent,
      bodies: p,
    },
  });
}

/** Mond-Feld: Gestalt, Beleuchtung, nächster Horizontdurchgang und Hauptphasen. */
function renderMoon(now: Date, bodies: BodyState[]): void {
  const elongation = moonElongation(now);
  const waxing = elongation < 180;
  const southern = location.latitude < 0;
  const info = moonInfo(now, location);
  const pct = Math.round(info.illumination * 100);
  $('#moon-chip').textContent = t(waxing ? 'moonp.waxing' : 'moonp.waning');
  $('#moon-illum').textContent = `${pct} %`;
  $('#moon-view').setAttribute('aria-label', t('moonp.a11y', { phase: t(info.phaseKey), pct }));
  if (moonSphere) moonSphere.update(elongation, southern);
  else $('#moon-view').innerHTML = moonDiscSvg(elongation / 360, southern);

  // Terminator als Ellipse; `side` = beleuchtete Seite im Bild (1 rechts, −1 links).
  const side = waxing !== southern ? 1 : -1;
  const bulge = Math.cos((elongation * Math.PI) / 180) * side;
  const x = 100 + side * 84;
  $('#moon-rings').innerHTML =
    `<circle class="g-dim" cx="100" cy="100" r="94" stroke-dasharray="1 4"/><circle class="g-hair" cx="100" cy="100" r="84"/>` +
    `<path class="g-ink" d="M100 4v9M100 187v9M4 100h9M187 100h9"/>` +
    `<path class="g-acc" stroke-dasharray="2 4" d="M100 28A${(Math.abs(bulge) * 72).toFixed(1)} 72 0 0 ${bulge > 0 ? 1 : 0} 100 172"/>` +
    `<path class="g-fill-acc" d="M${x} 100l${side * 9} -5v10z"/>` +
    `<text class="moon__sun" x="${100 + side * 98}" y="88" text-anchor="${side > 0 ? 'end' : 'start'}">${t('object.sun')}</text>`;

  const moon = bodies.find(b => b.id === 'moon') as BodyState;
  const shortDate = (d: Date): string =>
    new Intl.DateTimeFormat(lang, {
      timeZone: location.timeZone,
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    }).format(d);
  const rows: [string, string][] = [
    [t('moonp.height'), height(moon)],
    horizonRow(moon, now),
    ...nextMoonPhases(now, 2).map((p): [string, string] => [t(p.key), shortDate(p.at)]),
    [t('moonp.night'), t(`outdoor.moon.${moonlightForecast(now, location).level}`)],
  ];
  $('#moon-rows').innerHTML = rows
    .map(([k, v]) => `<div class="card__row"><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('');
}

/** „Untergang 00:04“ für sichtbare, „Aufgang 22:22“ für nicht sichtbare Körper. */
function horizonRow(b: BodyState, now: Date): [string, string] {
  const ev = nextHorizonEvent(b.id, now, location);
  return ev
    ? [
        t(ev.kind === 'rise' ? 'dial.sunrise' : 'dial.sunset'),
        fmtTime(ev.at, false, location.timeZone),
      ]
    : [t(b.up ? 'dial.sunset' : 'dial.sunrise'), '—'];
}

function renderBodies(now: Date, bodies: BodyState[]): void {
  $('#bodies-list').innerHTML = bodies
    .map(
      b => `<li class="bodies__row${b.up ? '' : ' is-down'}" style="--body:var(--${b.id})">
        <i></i><span>${t(`object.${b.id}`)}<small>${horizonRow(b, now).join(' ')}</small></span><b>${height(b)}</b>
      </li>`
    )
    .join('');
}

/** Außentemperatur und Tageslänge unter dem Zifferblatt. */
function renderFacts(times: SunTimes): void {
  $('#fact-temp').textContent = weather ? `${Math.round(weather.temperatureC)} °C` : '—';
  $('#fact-weather').textContent = weather
    ? (weatherAlertText() ?? t(weatherCondition(weather.weatherCode, weather.isDay).labelKey))
    : t(weatherLoading ? 'weather.loading' : 'weather.offline');
  const { sunrise, sunset } = times;
  if (sunrise && sunset) {
    const m = Math.round((sunset.getTime() - sunrise.getTime()) / 60_000);
    $('#fact-day').textContent = `${Math.floor(m / 60)}:${pad2(m % 60)} h`;
    $('#fact-sun').textContent =
      `${fmtTime(sunrise, false, location.timeZone)} – ${fmtTime(sunset, false, location.timeZone)}`;
  } else {
    const polarDay = times.noonElevation > 0;
    $('#fact-day').textContent = polarDay ? '24:00 h' : '0:00 h';
    $('#fact-sun').textContent = t(polarDay ? 'dial.polarDay' : 'dial.polarNight');
  }
}

/** Zeitachse über den Kalendertag am Ort; der Schieber springt in die Zeitreise. */
function renderTimeline(now: Date, dayStart: number, bands: LightBand[]): void {
  const minutes = Math.min(1439, Math.floor((now.getTime() - dayStart) / 60_000));
  const bar = $('#timeline-bar') as HTMLInputElement;
  bar.value = String(minutes);
  bar.dataset.dayStart = String(dayStart);
  bar.setAttribute('aria-valuetext', fmtTime(now, false, location.timeZone));
  $('#timeline-bands').innerHTML = bands
    .map(b => `<i data-band="${b.id}" style="flex:${b.to - b.from} 1 0"></i>`)
    .join('');
  const pos = `${(minutes / 1440) * 100}%`;
  $('#timeline-mark').style.left = pos;
  const label = $('#timeline-now');
  label.style.left = pos;
  label.classList.toggle('is-right', minutes < 240);
  const time = fmtTime(now, false, location.timeZone);
  label.textContent = frozenTime === null ? `${t('time.now')} ${time}` : time;
}

const zoneName = (now: Date): string => {
  const name =
    new Intl.DateTimeFormat(lang, { timeZone: location.timeZone, timeZoneName: 'short' })
      .formatToParts(now)
      .find(p => p.type === 'timeZoneName')?.value ?? '';
  const off = utcOffsetMinutes(now, location.timeZone) / 60;
  const utc = `UTC${off >= 0 ? '+' : '−'}${Math.abs(off)}`;
  // Ohne eigenen Kurznamen nennt Intl selbst nur den Versatz („GMT+9“).
  return /^(GMT|UTC)/.test(name) ? utc : `${name} · ${utc}`;
};

const coordinates = (): string => {
  const part = (v: number, pos: string, neg: string): string =>
    `${Math.abs(v)
      .toFixed(2)
      .replace('.', lang === 'de' ? ',' : '.')}° ${v >= 0 ? pos : neg}`;
  return `${part(location.latitude, 'N', 'S')} · ${part(location.longitude, t('dirShort.E'), 'W')}`;
};

const dateLabel = (now: Date): string =>
  new Intl.DateTimeFormat(lang, {
    timeZone: location.timeZone,
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
    .format(now)
    .replace(/[.,]+ /, ' ');

/** Lichtereignisse des Tages: vergangene zurückgenommen, das nächste hervorgehoben. */
function renderLights(now: Date, day: Date, times: SunTimes): void {
  const events: [string, Date | null][] = [
    [t('lights.blueStart'), times.civilDawn],
    [t('lights.sunrise'), times.sunrise],
    [t('lights.noon'), times.solarNoon],
    [t('lights.sunset'), times.sunset],
    [t('lights.civilDusk'), times.civilDusk],
  ];
  if (times.civilDusk && now > times.civilDusk) {
    const next = sunTimes(new Date(day.getTime() + 86_400_000), location).civilDawn;
    const weekday = next
      ? new Intl.DateTimeFormat(lang, { timeZone: location.timeZone, weekday: 'short' }).format(
          next
        )
      : '';
    events.push([t('lights.next', { day: weekday }), next]);
  }
  const upcoming = events.find(([, d]) => d && d > now)?.[1];
  $('#lights-list').innerHTML = events
    .filter((e): e is [string, Date] => e[1] !== null)
    .map(([label, d]) => {
      const state = d === upcoming ? ' is-next' : d <= now ? ' is-past' : '';
      return `<li class="lights__row${state}"><i></i><time>${fmtTime(d, false, location.timeZone)}</time><span>${label}</span></li>`;
    })
    .join('');
}

/** Dauer-Karten der eingeschalteten Info-Module (§7.4) — reine Ableitung aus bereits
 * vorhandenen Daten, kein Netz-Zugriff. */
function renderCards(now: Date): void {
  const ctx: CardContext = { location, now, t, lang };
  const groups: [GroupId, string][] = [
    ['outdoor', 'A'],
    ['home', 'B'],
    ['sky', 'C'],
  ];
  $('#modules').innerHTML = groups
    .map(([group, letter]) => {
      const cards = INFO_MODULES.map((m, i) =>
        m.group === group && enabledInfoModules.has(m.key)
          ? renderCard(m.key, i + 1, t(m.titleKey), m.card(ctx))
          : ''
      ).join('');
      if (!cards) return '';
      return `<section class="group">
        <div class="group__head"><span class="micro">${letter}</span><h2>${t(`group.${group}`)}</h2></div>
        <div class="group__cards">${cards}</div>
      </section>`;
    })
    .join('');
}

/** Sekundentakt: nur die Sekunden; alles andere ändert sich im Minutentakt (§8). */
function renderSeconds(now: Date): void {
  const [hm, sec] = [
    fmtTime(now, false, location.timeZone),
    pad2(Math.floor(now.getTime() / 1000) % 60),
  ];
  $('#legal-time').innerHTML = `${hm}<span class="times__sec">:${sec}</span>`;
}

let renderedMinute = -1;
function tick(): void {
  if (playing) return;
  const now = currentTime();
  const minute = Math.floor(now.getTime() / 60_000);
  // Karte und Liste zeigen auch schnelle Objekte (Satelliten).
  if (minute !== renderedMinute || currentView === 'map' || currentView === 'list') {
    renderedMinute = minute;
    rerender();
  } else renderSeconds(now);
}

// --- Tageslauf: 24 Stunden in 14 Sekunden --------------------------------------

let playing = false;

function stopPlay(): void {
  if (!playing) return;
  playing = false;
  rerender();
}

function startPlay(): void {
  playing = true;
  let last = performance.now();
  let time = currentTime().getTime();
  let drawn = 0;
  const step = (at: number): void => {
    if (!playing) return;
    time += Math.min(100, at - last) * (86_400_000 / 14_000);
    last = at;
    frozenTime = new Date(time);
    if (at - drawn > 40) {
      drawn = at;
      render(frozenTime, { cards: false });
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
function toLocalInputValue(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function updateTimebar(now: Date): void {
  const input = $('#t-input') as HTMLInputElement;
  // Wie alle Anzeigen in der Zeitzone des Ortes, nicht des Geräts.
  if (document.activeElement !== input)
    input.value = toLocalInputValue(new Date(now.getTime() + deviceShift(now)));
  app.classList.toggle('is-travelling', frozenTime !== null);
}

/** Abstand der Ortszeit zur Gerätezeit in Millisekunden. */
const deviceShift = (at: Date): number =>
  (utcOffsetMinutes(at, location.timeZone) - utcOffsetMinutes(at)) * 60_000;

/** Wichtigster Hinweis der nächsten 2 Stunden als Text, sonst null. */
function weatherAlertText(): string | null {
  const alert = currentWeatherAlert();
  return (
    alert &&
    t(alert.msgKey, {
      n: Math.round(alert.gustKmh ?? 0),
      time: fmtTime(alert.at, false, location.timeZone),
    })
  );
}

function renderOverlayKey(overlay: DialOverlay | null): void {
  const box = $('#overlay-key');
  if (!overlay) {
    box.hidden = true;
    box.replaceChildren();
    return;
  }
  // Legende: Bögen und Marker nach Label zusammenfassen (gleiche Farbe/Bedeutung).
  const seen = new Set<string>();
  const items: { color: string; label: string; hollow: boolean }[] = [];
  for (const a of overlay.arcs) {
    if (!a.from || !a.to || seen.has(a.labelKey)) continue;
    seen.add(a.labelKey);
    items.push({ color: a.color, label: t(a.labelKey), hollow: false });
  }
  for (const m of overlay.markers) {
    if (!m.at || seen.has(m.labelKey)) continue;
    seen.add(m.labelKey);
    items.push({ color: m.color, label: t(m.labelKey), hollow: !!m.hollow });
  }
  box.replaceChildren();
  for (const it of items) {
    const chip = document.createElement('span');
    chip.className = 'overlay-key__item';
    const sw = document.createElement('span');
    sw.className = it.hollow ? 'overlay-key__dot overlay-key__dot--hollow' : 'overlay-key__dot';
    sw.style.setProperty('--k', it.color);
    chip.append(sw, document.createTextNode(it.label));
    box.appendChild(chip);
  }
  box.hidden = items.length === 0;
}

async function refreshWeather(): Promise<void> {
  [weather, nowcast] = await Promise.all([fetchWeather(location), fetchNowcast(location)]);
  weatherLoading = false;
  rerender();
}

function renderWarnBadge(): void {
  const btn = $('#warn-badge');
  btn.hidden = civilWarnings.length === 0;
  btn.setAttribute('aria-label', t('warn.badge', { n: civilWarnings.length }));
}

async function refreshCivilWarnings(): Promise<void> {
  civilWarnings = await fetchCivilWarnings(location);
  renderWarnBadge();
  rerender();
}

async function exportCurrentView(): Promise<void> {
  const source = currentView === 'globe' ? globe?.snapshot() : $('#view').querySelector('svg');
  if (!source) return; // Listenansicht hat kein Bild
  const now = currentTime();
  const css = getComputedStyle(document.documentElement);
  const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const place = placeLabel(location);
  try {
    const blob = await renderViewToBlob(source, {
      title: t('app.title'),
      caption: `${fmt.format(now)} · ${place}`,
      brand: t('share.brand'),
      bg: css.getPropertyValue('--bg').trim() || '#0B0D12',
      text: css.getPropertyValue('--text').trim() || '#E8E8E8',
      textDim: css.getPropertyValue('--text-dim').trim() || '#8A8F9C',
    });
    await shareOrDownload(
      blob,
      `zeitgeber-${toLocalInputValue(now).replace(/[:T-]/g, '')}.png`,
      t('app.title')
    );
  } catch (err) {
    console.warn('Export fehlgeschlagen:', err);
  }
}

function applyPalette(
  p: ReturnType<typeof paletteForElevation>['palette'],
  sky: ReturnType<typeof paletteForElevation>['sky'],
  nightness: number
): void {
  const r = document.documentElement.style;
  r.setProperty('--bg', p.bg);
  r.setProperty('--bg-top', sky.top);
  r.setProperty('--bg-bottom', sky.bottom);
  r.setProperty('--surface', p.surface);
  r.setProperty('--accent', p.accent);
  r.setProperty('--secondary', p.secondary);
  r.setProperty('--text', p.text);
  r.setProperty('--text-dim', p.textDim);
  r.setProperty('--good', p.good);
  r.setProperty('--fair', p.fair);
  r.setProperty('--on-accent', p.onAccent);
  for (const id of BODY_IDS) r.setProperty(`--${id}`, p[id]);
  // Das Datumsfeld ist ein natives <input>; sein Kalender-Icon zeichnet der
  // Browser nach `color-scheme`, nicht nach unseren Palette-Variablen. Die
  // App wechselt Tag/Nacht nach Sonnenstand, nicht nach OS-Einstellung —
  // ohne diese Zeile bliebe das Icon bei Nacht dunkel auf dunklem Grund.
  r.colorScheme = nightness > 0.5 ? 'dark' : 'light';
}

// --- Interaktion ------------------------------------------------------------

function setLang(next: Lang): void {
  lang = next;
  t = createTranslator(lang);
  saveLang(lang);
  document.documentElement.lang = lang; // WCAG 3.1.1
  applyStaticI18n();
  rerender();
}

/**
 * Standortleiste. Ein bloss angenommener Ort wird sichtbar als solcher
 * ausgewiesen — sonst könnte der Nutzer nicht erkennen, ob die angezeigten
 * Zeiten überhaupt für ihn gelten. Das Eingabefeld dient zugleich als Anzeige
 * und als manuelle Ortssuche (§10) — die GPS-Abfrage selbst läuft nur noch im
 * Onboarding.
 */
function renderLocbar(): void {
  const guessed = location.source === 'default';
  const form = $('#loc-search');
  form.classList.toggle('is-guess', guessed);
  const input = $('#loc-input') as HTMLInputElement;
  // Tippt der Nutzer gerade oder klickt gleich auf "Ort suchen", darf das
  // Sekundentakt-Rerender den Eingabewert nicht überschreiben — sonst reißt
  // ein Klick auf den Button (der den Fokus vom Feld nimmt) die Eingabe weg,
  // bevor die Fehlermeldung überhaupt gelesen werden kann.
  if (!form.contains(document.activeElement)) {
    input.value = guessed ? '' : placeLabel(location);
    input.size = Math.max(6, (input.value || input.placeholder).length); // ohne `field-sizing`
  }
}

/**
 * Nur die Koordinaten wandern in den Zustand — der Name wird stets neu abgeleitet.
 * `timeZone` kommt nur mit, wenn die Quelle sie kennt (Städteliste); bei GPS
 * fehlt sie bewusst — dort gilt die Geräte-Zeitzone (§time-engine), weil man
 * ja tatsächlich dort steht.
 */
function setLocation(loc: GeoLocation & { timeZone?: string }, source: LocationSource): void {
  weatherLoading = true;
  weather = null; // Werte des alten Ortes nicht unter neuem Namen zeigen
  nowcast = null;
  civilWarnings = [];
  location = { latitude: loc.latitude, longitude: loc.longitude, source, timeZone: loc.timeZone };
  saveLocation(location);
  rerender();
  void refreshWeather(); // §28: Wetter am neuen Ort neu holen
  void refreshCivilWarnings(); // Warnungen sind kreisgebunden, am neuen Ort neu holen
  if (enabledInfoModules.has('comfort')) void refreshComfortTemps(location).then(() => rerender()); // Temperaturprognose ist ortsgebunden
  void refreshReminderMeta(); // §reminders: Push-Abo am neuen Ort aktualisieren
}

function setView(view: ViewId): void {
  currentView = view;
  for (const [id, v] of [
    ['#view-globe', 'globe'],
    ['#view-dial', 'dial'],
    ['#view-map', 'map'],
    ['#view-list', 'list'],
  ] as const) {
    const on = view === v;
    $(id).classList.toggle('is-active', on);
    $(id).setAttribute('aria-selected', String(on));
  }
  rerender();
}

function toggleLayer(id: LayerId, row: HTMLElement): void {
  const on = !bus.isEnabled(id);
  setLayerEnabled(id, on);
  row.setAttribute('aria-checked', String(on));
  rerender();
}

function toggleSky(row: HTMLElement): void {
  skyOn = !skyOn;
  try {
    if (skyOn) localStorage.setItem(SKY_KEY, '1');
    else localStorage.removeItem(SKY_KEY);
  } catch {
    /* Auswahl ist Komfort. */
  }
  sky.setEnabled(skyOn);
  row.setAttribute('aria-checked', String(skyOn));
  rerender();
}

/** Szene und Lichtphase aus aktuellem Wetter und Sonnenhöhe an die Ebene geben. */
function updateSky(
  elevation: number,
  palette: { bg: string; text: string; textDim: string }
): void {
  if (!sky?.enabled) return;
  const dev = devSky();
  const code = nowcast?.now.code ?? weather?.weatherCode;
  const scene = dev.scene ?? (code === undefined ? null : sceneForCode(code));
  if (!scene) return; // ohne Wetterdaten bleibt die Theme-Fläche (§10)
  const wet = scene === 'rain' || scene === 'storm' || scene === 'snow';
  sky.update({
    scene,
    elevation: dev.elevation ?? elevation,
    gustKmh: nowcast?.now.gustKmh ?? (dev.scene === 'storm' ? 60 : 0),
    precipMm: nowcast?.now.precipMm ?? (dev.scene && wet ? 1.5 : 0),
    bg: palette.bg,
    text: palette.text,
    textDim: palette.textDim,
  });
}

/** Wichtigster Hinweis der nächsten 2 Stunden für die Wetterzeile; ohne Ruhezeit, es ist ja Anzeige. */
function currentWeatherAlert(): WeatherAlert | null {
  if (!nowcast) return null;
  return topAlert(
    applyQuietPolicy(detectWeatherAlerts(nowcast.now, nowcast.steps, new Date()), 12)
  );
}

async function toggleWall(): Promise<void> {
  if (wall.isActive) wall.exit();
  else await wall.enter();
  applyStaticI18n();
}

function wireEvents(): void {
  $('#view-globe').addEventListener('click', () => setView('globe'));
  $('#view-dial').addEventListener('click', () => setView('dial'));
  $('#view-map').addEventListener('click', () => setView('map'));
  $('#view-list').addEventListener('click', () => setView('list'));

  // Zifferblatt-Tooltip: Beschriftung für Planeten, Sonne/Mond, Dämmerungs-
  // zonen, Sonnenhöchststand/gesetzlichen Mittag, Analog-Zeiger und
  // Schlaffenster steht nicht dauerhaft am Ring (überlagert sich sonst mit
  // Himmelsrichtungen/anderen Markern), sondern erscheint nur bei Hover/Tap.
  // Delegation auf #view-wrap, weil das SVG bei jedem Tick neu aufgebaut wird.
  const dialTip = $('#dial-tip');
  let tipHideTimer: number | undefined;
  const showTip = (target: Element): void => {
    const name = target.getAttribute('data-name');
    if (!name) return;
    const rect = target.getBoundingClientRect();
    dialTip.textContent = name;
    dialTip.style.left = `${rect.left + rect.width / 2}px`;
    dialTip.style.top = `${rect.top}px`;
    dialTip.hidden = false;
  };
  const hideTip = (): void => {
    dialTip.hidden = true;
  };
  const viewWrap = $('#view-wrap');
  viewWrap.addEventListener('mouseover', e => {
    const hinted = (e.target as Element).closest('.dial__hint');
    if (hinted) showTip(hinted);
  });
  viewWrap.addEventListener('mouseout', e => {
    if ((e.target as Element).closest('.dial__hint')) hideTip();
  });
  viewWrap.addEventListener('click', e => {
    const hinted = (e.target as Element).closest('.dial__hint');
    if (!hinted) return;
    e.stopPropagation();
    window.clearTimeout(tipHideTimer);
    showTip(hinted);
    tipHideTimer = window.setTimeout(hideTip, 2500);
  });
  document.addEventListener('click', hideTip);

  // Burger-Menü + Drawer (§11)
  $('#burger').addEventListener('click', openDrawer);
  $('#drawer-close').addEventListener('click', closeDrawer);
  $('#drawer-scrim').addEventListener('click', closeDrawer);
  $('#warn-badge').addEventListener('click', () => {
    if (!enabledInfoModules.has('warn')) {
      setInfoModuleEnabled('warn', true);
      rerender();
    }
    $('#modules')
      .querySelector('[data-info-card="warn"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#drawer').hidden) closeDrawer();
  });

  // Ein Delegat für alle Drawer-Zeilen; der Drawer-Inhalt wird bei Sprach-/
  // Wandmodus-Wechsel neu aufgebaut, daher keine Handler pro Zeile.
  $('#drawer-body').addEventListener('click', e => {
    const row = (e.target as HTMLElement).closest('.mrow') as HTMLElement | null;
    if (!row) return;
    if (row.dataset.layer) {
      toggleLayer(row.dataset.layer as LayerId, row);
    } else if (row.dataset.info) {
      toggleInfoModule(row.dataset.info as InfoModuleKey, row);
    } else if (row.dataset.mod) {
      const mod = TOOL_MODULES.find(m => m.key === row.dataset.mod);
      closeDrawer();
      mod?.open(currentTime());
    } else if (row.dataset.set === 'sky') {
      toggleSky(row);
    } else if (row.dataset.set === 'lang') {
      setLang(lang === 'de' ? 'en' : 'de'); // baut den Drawer neu auf
    } else if (row.dataset.set === 'reminders') {
      closeDrawer();
      openReminders(t, () => buildDrawer());
    } else if (row.dataset.set === 'wall') {
      closeDrawer();
      void toggleWall();
    } else if (row.dataset.set === 'about') {
      closeDrawer();
      openAbout(t);
    }
  });

  $('#foot-modules').addEventListener('click', openDrawer);

  // Die Karten werden jede Minute neu gebaut — der Pin-Schalter meldet
  // sich daher per Delegation statt per eigenem Listener (§7.4).
  $('#modules').addEventListener('click', e => {
    const el = (e.target as HTMLElement).closest(
      '[data-action="outdoor-pin"]'
    ) as HTMLElement | null;
    if (!el) return;
    const pin = el.getAttribute('aria-checked') !== 'true';
    setDialOverlay(pin ? 'outdoor' : null);
    if (pin) setView('dial'); // nur dort ist das Angeheftete zu sehen
  });

  // Zeitreise (§24)
  const stepBy = (ms: number) => {
    playing = false;
    frozenTime = new Date(currentTime().getTime() + ms);
    rerender();
  };
  $('#t-day-back').addEventListener('click', () => stepBy(-86_400_000));
  $('#t-hr-back').addEventListener('click', () => stepBy(-3_600_000));
  $('#t-hr-fwd').addEventListener('click', () => stepBy(3_600_000));
  $('#t-day-fwd').addEventListener('click', () => stepBy(86_400_000));
  $('#t-now').addEventListener('click', () => {
    playing = false;
    frozenTime = null; // zurück in die Gegenwart
    rerender();
  });
  $('#timeline-bar').addEventListener('input', e => {
    const bar = e.target as HTMLInputElement;
    playing = false;
    frozenTime = new Date(Number(bar.dataset.dayStart) + Number(bar.value) * 60_000);
    rerender();
  });
  ($('#t-input') as HTMLInputElement).addEventListener('change', e => {
    const val = (e.target as HTMLInputElement).value;
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      playing = false;
      frozenTime = new Date(d.getTime() - deviceShift(d));
      rerender();
    }
  });

  $('#t-play').addEventListener('click', () => (playing ? stopPlay() : startPlay()));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPlay();
  });

  // Teilen/Export (§33)
  $('#t-share').addEventListener('click', () => void exportCurrentView());

  const search = $('#loc-search') as HTMLFormElement;
  const input = $('#loc-input') as HTMLInputElement;
  const msg = $('#loc-msg');

  search.addEventListener('submit', e => {
    e.preventDefault();
    const city = findCity(input.value);
    if (city) {
      msg.hidden = true;
      setLocation(city, 'manual');
      // Feld zeigt danach den aufgelösten Namen (§renderLocbar), nicht die Sucheingabe —
      // egal ob per Enter (Fokus im Feld) oder Klick auf den Button (Fokus dort) abgeschickt.
      (document.activeElement as HTMLElement | null)?.blur();
    } else {
      msg.hidden = false;
      msg.textContent = t('loc.notFound');
    }
  });

  // Wandmodus: Tippen blendet die volle Oberfläche kurz ein (§25).
  app.addEventListener('click', e => {
    const el = e.target as HTMLElement;
    if (wall.isActive && !el.closest('#burger') && !el.closest('.drawer')) {
      app.classList.add('wall-peek');
      window.setTimeout(() => app.classList.remove('wall-peek'), 3000);
    }
  });
}

// --- Start ------------------------------------------------------------------

/**
 * Steht die Standortfreigabe bereits, wird sie beim Start still genutzt: eine
 * einmal erteilte Erlaubnis soll nicht ungenutzt liegen bleiben, während die
 * Uhr mit einem geratenen Ort rechnet. Ohne Freigabe wird bewusst kein Dialog
 * ausgelöst — der Berechtigungsdialog gehört an den Standort-Knopf, nicht vor
 * den ersten Blick auf die Uhr. Eine manuell gewählte Stadt bleibt unangetastet.
 */
async function adoptGpsIfAllowed(): Promise<void> {
  if (location.source === 'manual') return;
  if (!(await geolocationGranted())) return;
  try {
    setLocation(await requestGeolocation(), 'gps');
  } catch {
    /* §10: Die Uhr läuft mit dem bisherigen Ort weiter. */
  }
}

async function boot(): Promise<void> {
  applyDesktopLayout();
  wall = new WallMode(app, () => applyStaticI18n());
  wireEvents();
  sky = new WeatherSky(app);
  sky.setEnabled(skyOn || devSky().scene !== undefined);
  applyStaticI18n();
  rerender();
  void load3D();
  await adoptGpsIfAllowed();
  void refreshWeather();
  void refreshCivilWarnings();
  // Info-Karten mit Netzbezug: nur nachladen, wenn beim Start bereits eingeschaltet (§20).
  if (enabledInfoModules.has('sat')) void refreshTles().then(() => rerender());
  if (enabledInfoModules.has('comfort')) void refreshComfortTemps(location).then(() => rerender());
  // Erinnerungen (§reminders): läuft nur, wenn zuvor aktiviert.
  initReminders({ getLocation: () => location, getTranslator: () => t, getLang: () => lang });

  if (!hasOnboarded()) {
    applyOnboardProfile(await showOnboarding(t, geo => setLocation(geo, 'gps')));
  }

  window.setInterval(tick, 1000);
  // Wetter deutlich seltener aktualisieren (§8, §28).
  window.setInterval(() => void refreshWeather(), 15 * 60_000);
  window.setInterval(() => void refreshCivilWarnings(), 15 * 60_000);
  // Info-Karten mit Netzbezug ebenso — nur solange eingeschaltet (§20).
  window.setInterval(() => {
    if (enabledInfoModules.has('sat')) void refreshTles().then(() => rerender());
    if (enabledInfoModules.has('comfort'))
      void refreshComfortTemps(location).then(() => rerender());
  }, 15 * 60_000);
}

void boot();

// PWA: Service Worker registrieren (Offline-Fähigkeit, §9/§35).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* PWA optional — die App läuft auch ohne Service Worker. */
    });
  });
}
