/**
 * i18n — DE/EN im MVP (Spec §15). Struktur von Beginn an mehrsprachenfähig,
 * keine fest verdrahteten Zeichenketten. Ein Namensraum-freier flacher
 * Schlüsselraum genügt für den MVP; Pluralisierung/Formate über Intl.
 */

export type Lang = 'de' | 'en';

type Dict = Record<string, string>;

const de: Dict = {
  'app.title': 'Zeitgeber',
  'app.tagline': '12 Uhr ist fast nie Mittag.',

  'object.sun': 'Sonne',
  'object.moon': 'Mond',
  'object.mercury': 'Merkur',
  'object.venus': 'Venus',
  'object.mars': 'Mars',
  'object.jupiter': 'Jupiter',
  'object.saturn': 'Saturn',
  'object.uranus': 'Uranus',
  'object.neptune': 'Neptun',
  'object.star': 'Stern',
  'object.dso': 'Deep-Sky-Objekt',
  'object.satellite': 'Satellit',

  'layer.planets': 'Planeten',
  'layer.stars': 'Sterne',
  'layer.deepsky': 'Deep Sky',
  'layer.satellites': 'Satelliten',

  'sat.button': 'ISS & Satelliten',
  'sat.title': 'ISS & Satelliten',
  'sat.iss': 'ISS',
  'sat.css': 'Chin. Raumstation',
  'sat.hst': 'Hubble',
  'sat.issNow': 'ISS jetzt',
  'sat.visible': 'Über dem Horizont, {elev}° hoch.',
  'sat.below': 'Unter dem Horizont.',
  'sat.nextPass': 'Nächster Überflug',
  'sat.rise': 'Aufgang',
  'sat.max': 'Höchststand',
  'sat.set': 'Untergang',
  'sat.noPass': 'In den nächsten 48 Stunden kein hoher Überflug.',
  'sat.stale':
    'Bahndaten sind {days} Tage alt – reduzierte Genauigkeit. Für exakte Überflüge werden online frische TLEs geladen.',
  'sat.note':
    'Berechnung per SGP4 aus TLE-Bahndaten. Aktuelle Daten von CelesTrak, lokal auf dem Gerät gerechnet.',
  'sat.close': 'Schließen',
  'view.dial': 'Zifferblatt',
  'view.list': 'Liste',
  'view.map': 'Karte',

  'time.now': 'Jetzt',
  'time.travel': 'Zeitreise',
  'time.dayBack': '−1 T',
  'time.hourBack': '−1 h',
  'time.hourFwd': '+1 h',
  'time.dayFwd': '+1 T',
  'share.button': 'Teilen',
  'share.brand': 'Zeitgeber · 12 Uhr ist fast nie Mittag',

  'solar.button': 'Solar',
  'solar.title': 'Solarertrag (Geometrie)',
  'solar.azimuth': 'Ausrichtung',
  'solar.tilt': 'Neigung',
  'solar.window': 'Ertragsfenster',
  'solar.peak': 'Bestes Zeitfenster',
  'solar.summerWinter': 'Sommer/Winter',
  'solar.note':
    'Reine Geometrie- und Einstrahlungsberechnung, keine Ertragsangabe in kWh (hängt von Modul, Wechselrichter, Verschmutzung und Wetter ab).',
  'solar.curveAlt':
    'Tageskurve des Einstrahlungs-Geometriefaktors, mit hervorgehobenem Ertragsfenster.',
  'solar.close': 'Schließen',

  'prayer.button': 'Gebetszeiten',
  'prayer.title': 'Gebetszeiten',
  'prayer.method': 'Berechnungsmethode',
  'prayer.madhab': 'Asr-Rechtsschule',
  'prayer.standard': 'Standard (Schāfiʿī u. a.)',
  'prayer.hanafi': 'Hanafitisch',
  'prayer.fajr': 'Fadschr',
  'prayer.sunrise': 'Schurūq (Aufgang)',
  'prayer.dhuhr': 'Dhuhr',
  'prayer.asr': 'ʿAsr',
  'prayer.maghrib': 'Maghrib',
  'prayer.isha': 'ʿIschāʾ',
  'prayer.ramadan': 'Ramadan: Suhur bis {suhur}, Iftar um {iftar}.',
  'prayer.sourceLine': 'Methode: {source}.',
  'prayer.disclaimer':
    'Reine Zeitangabe, keine Deutung. Berechnete Zeiten vor verbindlicher Nutzung mit einem lokalen Gebetszeitenplan abgleichen.',
  'prayer.close': 'Schließen',

  'chrono.button': 'Rhythmus',
  'chrono.title': 'Dein Rhythmus',
  'chrono.intro': 'Alles bleibt lokal auf dem Gerät.',
  'chrono.onset': 'Einschlafen',
  'chrono.wake': 'Aufwachen',
  'chrono.workdays': 'Arbeitstage',
  'chrono.freedays': 'Freie Tage',
  'chrono.chronotype': 'Chronotyp',
  'chrono.socialJetlag': 'Sozialer Jetlag',
  'chrono.combined': 'Gesamtversatz',
  'chrono.explain':
    'Sonnenzeit-Versatz {solar} und sozialer Jetlag {sjl} addieren sich. Dein Körper-Schlaffenster liegt bei {ideal}.',
  'chrono.disclaimer':
    'Beschreibende Werte nach dem Munich Chronotype Questionnaire (Roenneberg/Wittmann). Keine Diagnose, keine Empfehlung.',
  'chrono.delete': 'Löschen',
  'chrono.export': 'Export',
  'chrono.close': 'Schließen',
  'chrono.type.extremeEarly': 'Extremer Frühtyp',
  'chrono.type.early': 'Frühtyp',
  'chrono.type.slightEarly': 'Leichter Frühtyp',
  'chrono.type.intermediate': 'Normaltyp',
  'chrono.type.slightLate': 'Leichter Spättyp',
  'chrono.type.late': 'Spättyp',
  'chrono.type.extremeLate': 'Extremer Spättyp',
  'chrono.cycles.title': 'Äußere Zyklen',
  'chrono.moon.illuminated': '{p} % beleuchtet',
  'chrono.moon.fullToday': 'heute Vollmond',
  'chrono.moon.dayToFull': 'morgen Vollmond',
  'chrono.moon.daysToFull': 'noch {d} Tage bis Vollmond',
  'chrono.moon.daySinceFull': 'Vollmond war gestern',
  'chrono.moon.daysSinceFull': 'Vollmond war vor {d} Tagen',
  'chrono.pressure.title': 'Luftdruck',
  'chrono.pressure.rising': 'steigend, {d} hPa in 3 h',
  'chrono.pressure.falling': 'fallend, {d} hPa in 3 h',
  'chrono.pressure.stable': 'stabil',
  'chrono.moon.disclaimer':
    'Mondphase und Luftdruck stehen hier als äußere Zyklen neben deinem Rhythmus. Ein Zusammenhang mit Schlaf oder Befinden ist wissenschaftlich nicht belegt; die App zeigt die Werte, ohne sie zu bewerten.',

  'outdoor.button': 'Outdoor',
  'outdoor.title': 'Outdoor & Survival',
  'outdoor.usableLight': 'Restlicht',
  'outdoor.remaining': 'Noch {dur} brauchbares Licht',
  'outdoor.dark': 'Kein Tageslicht mehr',
  'outdoor.polarDay': 'Polartag – durchgehend hell',
  'outdoor.polarNight': 'Polarnacht – kein Tageslicht',
  'outdoor.morningGolden': 'Goldene Stunde morgens',
  'outdoor.eveningGolden': 'Goldene Stunde abends',
  'outdoor.morningBlue': 'Blaue Stunde morgens',
  'outdoor.eveningBlue': 'Blaue Stunde abends',
  'outdoor.moonlight': 'Mondlicht',
  'outdoor.moon.dark': 'dunkel',
  'outdoor.moon.dim': 'gedämpft',
  'outdoor.moon.bright': 'hell',
  'outdoor.direction': 'Himmelsrichtung',
  'outdoor.sunIn': 'Sonne im',
  'outdoor.sunDown': 'Sonne unter dem Horizont',
  'outdoor.note':
    'Alle Werte funktionieren offline und ohne Kompass. Die Himmelsrichtung ergibt sich aus dem Sonnenstand.',
  'outdoor.close': 'Schließen',
  'outdoor.goldenHour': 'Goldene Stunde',
  'outdoor.blueHour': 'Blaue Stunde',
  'outdoor.lightEnds': 'Restlicht endet',

  'overlay.pin': 'Aufs Zifferblatt heften',

  'remind.button': 'Erinnerungen',
  'remind.title': 'Erinnerungen',
  'remind.intro':
    'Zeitgeber kann sich melden, wenn ein guter Moment kommt – etwa die Südfassade zu verschatten oder abends zu lüften, sowie bei neuen amtlichen Zivilschutz-Warnungen für deinen Landkreis. Immer als freundlicher Hinweis, nie als Befehl.',
  'remind.enable': 'Erinnerungen aktivieren',
  'remind.note':
    'Funktioniert, solange die App geöffnet ist – ideal im Wandmodus. Ohne Server gibt es keine Zustellung, wenn die App ganz geschlossen ist. Alles bleibt auf dem Gerät.',
  'remind.denied':
    'Benachrichtigungen sind im Browser blockiert. In den Website-Einstellungen kannst du sie wieder erlauben – sonst erscheinen Hinweise nur in der geöffneten App.',
  'remind.test': 'Test-Erinnerung',
  'remind.close': 'Schließen',
  'remind.stateOn': 'An',
  'remind.stateOff': 'Aus',
  'remind.appTitle': 'Zeitgeber',
  'remind.comfort.south':
    'Die Sonne wandert auf die Südseite. Wenn du magst, lass dort bald die Rolläden runter – dann bleibt es drinnen angenehm kühl.',
  'remind.comfort.west':
    'Gleich brennt die Nachmittagssonne auf die Westfassade. Vielleicht magst du dort verschatten?',
  'remind.comfort.ventilate':
    'Die Hitze lässt langsam nach. Jetzt wäre ein guter Moment zum Lüften.',
  'remind.outdoor.golden':
    'In einer Viertelstunde beginnt die goldene Stunde. Schönes Licht draußen, falls du magst.',
  'remind.outdoor.lastlight': 'Das Tageslicht wird bald knapp. Magst du langsam zusammenpacken?',
  'remind.test.body': 'So melde ich mich – freundlich und nur, wenn es gerade passt.',
  'remind.status.push': 'Hintergrund-Push aktiv – Hinweise kommen auch bei geschlossener App.',
  'remind.status.foreground': 'Aktiv, solange die App geöffnet ist (z. B. im Wandmodus).',
  'remind.status.denied': 'Benachrichtigungen sind blockiert – bitte im Browser erlauben.',
  'remind.status.unsupported':
    'Dieser Browser kennt keine Benachrichtigungen – Hinweise erscheinen nur in der App.',

  'warn.button': 'Warnungen',
  'warn.badge': 'Aktive Warnungen: {n}',
  'warn.title': 'Zivilschutz-Warnungen',
  'group.outdoor': 'Draußen',
  'group.sky': 'Himmel & Jahr',
  'lights.title': 'Lichtereignisse heute',
  'lights.civilDawn': 'Bürgerliche Dämmerung beginnt',
  'lights.noon': 'Sonnenhöchststand',
  'lights.civilDusk': 'Bürgerliche Dämmerung endet',
  'bodies.title': 'Am Himmel · jetzt',
  'elev.title': 'Sonnenhöhe',
  'elev.horizon': 'Horizont 0°',
  'timeline.title': 'Zeitachse · 24 h',
  'warn.empty': 'Keine aktiven Warnungen.',
  'warn.outsideDe': 'Zivilschutz-Warnungen des Bundes gibt es nur für Deutschland.',
  'warn.close': 'Schließen',
  'warn.severity.minor': 'Gering',
  'warn.severity.moderate': 'Mittel',
  'warn.severity.severe': 'Schwer',
  'warn.severity.extreme': 'Extrem',
  'warn.disclaimer':
    'Amtliche Warnungen des Bundes für deinen Landkreis. Ersetzt keine offiziellen Kanäle, Sirenen oder Anweisungen vor Ort. Der zugeordnete Landkreis basiert auf einer groben Standort-Näherung.',

  'about.button': 'Info',
  'about.opensource':
    'Open Source und werbefrei. Finanziert ausschließlich über freiwillige Spenden – kein Paywall, keine In-App-Käufe.',
  'about.support': 'Unterstützen',
  'about.repo': 'Quellcode auf GitHub',
  'about.close': 'Schließen',

  'wheel.button': 'Jahreskreis',
  'wheel.title': 'Jahreskreis',
  'wheel.subtitle': 'Exakte astronomische Zeitpunkte {year}',
  'wheel.note':
    'Reine Zeitangabe des astronomischen Zeitpunkts, keine Deutung. Das nächste Ereignis ist hervorgehoben.',
  'wheel.close': 'Schließen',
  'wheel.springEquinox': 'Frühlings-Tagundnachtgleiche',
  'wheel.summerSolstice': 'Sommersonnenwende',
  'wheel.autumnEquinox': 'Herbst-Tagundnachtgleiche',
  'wheel.winterSolstice': 'Wintersonnenwende',
  'wheel.imbolc': 'Imbolc (Frühlingsanfang)',
  'wheel.beltane': 'Beltane (Maifeuer)',
  'wheel.lughnasadh': 'Lughnasadh (Erntebeginn)',
  'wheel.samhain': 'Samhain (Herbstende)',

  'modules.button': 'Module',
  'modules.title': 'Module',
  'modules.close': 'Schließen',

  'menu.open': 'Menü',
  'menu.close': 'Menü schließen',
  'menu.title': 'Menü',
  'menu.layers': 'Am Himmel',
  'menu.modules': 'Module',
  'menu.tools': 'Werkzeuge',
  'menu.settings': 'Einstellungen',

  'sunhours.close': 'Schließen',
  'sunhours.season': 'Sommer: {summer} · Winter: {winter}',
  'arch.button': 'Fassade',
  'arch.title': 'Fassade & Tageslicht',
  'arch.facade': 'Fassadenausrichtung',
  'arch.total': 'Sonne heute',
  'arch.morning': 'Vormittag',
  'arch.afternoon': 'Nachmittag',
  'arch.note':
    'Direkte Besonnung der Fassade über den Tag. Macht „Wohnung mit Nachmittagssonne" überprüfbar.',
  'garden.button': 'Garten',
  'garden.title': 'Garten & Verschattung',
  'garden.direction': 'Hindernis-Richtung',
  'garden.height': 'Höhe',
  'garden.distance': 'Abstand',
  'garden.open': 'Sonne mit Hindernis',
  'garden.shaded': 'Verlust durch Schatten',
  'garden.note':
    'Sonnenstunden am Standort und Verschattung durch Gebäude oder Baum (Höhe und Abstand im selben Maß).',

  'comfort.button': 'Hitze & Lüften',
  'comfort.title': 'Hitze & Lüften',
  'comfort.ventilate': 'Lüften',
  'comfort.ventGeometry': 'Am kühlsten ohne Sonne: abends ab {evening}, morgens bis {morning}.',
  'comfort.ventTemp': 'Bestes Lüftfenster {window} (um {min} °C).',
  'comfort.today': 'Heute bis {max} °C, am heißesten gegen {peak}.',
  'comfort.shutters': 'Rolläden / Verschattung',
  'comfort.facadeSouth': 'Südfassade schließen',
  'comfort.facadeWest': 'Westfassade schließen',
  'comfort.note':
    'Empfehlung aus Sonnenstand und (falls online) Außentemperatur. Komfort- und Energiehinweis, keine Gesundheitsaussage.',
  'comfort.close': 'Schließen',

  'wildlife.button': 'Wildtiere',
  'wildlife.title': 'Dämmerungsaktivität',
  'wildlife.dawn': 'Morgendämmerung',
  'wildlife.dusk': 'Abenddämmerung',
  'wildlife.moonlight': 'Mondlicht',
  'wildlife.hint': 'Viele Arten sind in der Dämmerung am aktivsten.',
  'wildlife.note':
    'Nur die gut dokumentierte Dämmerungsaktivität. Die Solunar-Theorie (Mondphasen bestimmen Tieraktivität) ist wissenschaftlich schwach belegt und wird nicht dargestellt.',
  'wildlife.close': 'Schließen',

  'drone.button': 'Drohne',
  'drone.title': 'Flugfenster',
  'drone.status': 'Jetzt',
  'drone.open': 'Im Lichtfenster',
  'drone.night': 'Außerhalb des Lichtfensters',
  'drone.remaining': 'noch {dur}',
  'drone.lightWindow': 'Lichtfenster (bürgerl. Dämmerung)',
  'drone.daylight': 'Tageslicht',
  'drone.legal':
    'Zeigt nur Lichtverhältnisse, keine Rechtsauskunft. Die Rechtslage hängt von Land und Betriebskategorie ab – vor dem Flug die geltenden Regeln prüfen.',
  'drone.close': 'Schließen',

  'meteor.button': 'Meteore',
  'meteor.title': 'Meteorschauer',
  'meteor.active': 'aktiv',
  'meteor.radiant': 'Radiant',
  'meteor.radiantDown': 'unter Horizont',
  'meteor.peakToday': 'Peak heute',
  'meteor.peakIn': 'Peak in {days} Tagen',
  'meteor.peakPast': 'Peak vor {days} Tagen',
  'meteor.moon': 'Mondlicht: {level} · {pct} % – heller Mond überstrahlt schwache Meteore.',
  'meteor.note':
    'Beste Sicht bei hohem Radiant, dunklem Himmel und wenig Mond. Zeiten und Raten sind typische Richtwerte.',
  'meteor.close': 'Schließen',
  'meteor.quadrantids': 'Quadrantiden',
  'meteor.lyrids': 'Lyriden',
  'meteor.etaAquariids': 'Eta-Aquariiden',
  'meteor.perseids': 'Perseiden',
  'meteor.orionids': 'Orioniden',
  'meteor.leonids': 'Leoniden',
  'meteor.geminids': 'Geminiden',
  'meteor.ursids': 'Ursiden',

  'kids.button': 'Für Kinder',
  'kids.why': 'Warum?',
  'kids.next': 'Nächste Frage',
  'kids.close': 'Schließen',
  'kids.aboutHours': 'etwa {n} Stunden',
  'kids.aboutMinutes': 'etwa {n} Minuten',
  'kids.q.sun': 'Wo ist die Sonne gerade?',
  'kids.a.sunUp': 'Die Sonne steht im {dir}.',
  'kids.a.sunDown': 'Die Sonne ist gerade nicht zu sehen – sie ist untergegangen.',
  'kids.exp.sun':
    'Die Erde dreht sich. Deshalb wandert die Sonne über den Himmel – morgens im Osten, abends im Westen.',
  'kids.q.light': 'Wie lange ist es noch hell?',
  'kids.a.lightHours': 'Noch {dur} hell.',
  'kids.a.lightDark': 'Es ist schon dunkel.',
  'kids.exp.light': 'Wenn die Sonne untergeht, wird es langsam dunkel. Das nennt man Dämmerung.',
  'kids.q.moonDay': 'Ist der Mond gerade da?',
  'kids.a.moonUp': 'Ja, der Mond ist am Himmel.',
  'kids.a.moonDown': 'Gerade nicht – der Mond ist unter dem Horizont.',
  'kids.exp.moonDay':
    'Der Mond leuchtet nicht selbst – die Sonne bestrahlt ihn. Manchmal steht er auch am Tag am Himmel.',
  'kids.q.moonShape': 'Welche Form hat der Mond?',
  'kids.a.moonShape': '{phase} – {pct} % leuchten.',
  'kids.exp.moonShape':
    'Der Mond zeigt uns jeden Tag ein bisschen mehr oder weniger. In vier Wochen macht er das einmal ganz herum.',
  'kids.q.sunset': 'Wann geht die Sonne heute unter?',
  'kids.a.sunset': 'Heute um {time} Uhr.',
  'kids.a.sunsetNone':
    'Heute geht sie gar nicht unter – so weit oben oder unten auf der Erde bleibt es manchmal tagelang hell.',
  'kids.exp.sunset':
    'Die Erde dreht sich einmal am Tag um sich selbst. Deshalb geht die Sonne jeden Tag auf und wieder unter.',
  'kids.q.sky': 'Warum ist der Himmel blau?',
  'kids.a.skyBlue': 'Genau – schau mal hoch, jetzt gerade ist er blau!',
  'kids.a.skyDark': 'Gerade ist es dunkel. Aber tagsüber ist der Himmel blau.',
  'kids.exp.sky':
    'Sonnenlicht sieht weiß aus, besteht aber aus vielen Farben. Blaues Licht wird von der Luft am stärksten in alle Richtungen gestreut – deshalb sehen wir überall am Himmel Blau.',
  'kids.q.sameSize': 'Warum sehen Sonne und Mond am Himmel gleich groß aus?',
  'kids.a.sameSize': 'Reiner Zufall! Die Sonne ist viel größer, aber auch viel weiter weg.',
  'kids.exp.sameSize':
    'Die Sonne ist etwa 400-mal so groß wie der Mond – aber auch etwa 400-mal so weit entfernt. Deshalb gleicht sich das am Himmel genau aus.',
  'kids.q.sleep': 'Warum werden wir abends müde?',
  'kids.a.sleepDay': 'Jetzt ist es hell – da sagt dir dein Körper meistens: wach bleiben!',
  'kids.a.sleepNight': 'Jetzt ist es dunkel – da schüttet dein Körper einen Müde-Stoff aus.',
  'kids.exp.sleep':
    'In dir tickt eine innere Uhr. Wenn es dunkel wird, schüttet dein Körper den Stoff Melatonin aus – der macht müde und hilft beim Einschlafen.',
  'kids.task': 'Schau heute nach {dir} – findest du einen hellen Punkt? Das ist {planet}!',
  'kids.taskNone': 'Schau, wo die Sonne untergeht – das ist immer der Westen.',

  'map.a11y':
    'Himmelskarte: {count} Objekte über dem Horizont, darunter {objects}. Hellster Stern: {star}.',

  'list.empty': 'Gerade ist nichts über dem Horizont.',
  'list.optics': 'nur mit Optik',

  'weather.title': 'Beobachtung',
  'weather.good': 'gut',
  'weather.fair': 'mäßig',
  'weather.poor': 'schlecht',
  'weather.clouds': 'Bewölkung',
  'weather.stamp': 'Stand {time}',
  'weather.offline': 'Wetter offline',
  'weather.sky': 'Wetterhimmel',
  'weatherAlert.sun': 'Die Sonne kommt raus.',
  'weatherAlert.wind': 'Achtung, es wird windig – Böen bis {n} km/h.',
  'weatherAlert.storm': 'Ein Sturm zieht auf.',
  'weatherAlert.rain': 'Gleich fängt es an zu regnen (ab {time}).',
  'remind.weather': 'Wetter-Hinweise (Sonne, Wind, Sturm, Regen)',
  'remind.weather.note':
    'Kommen per Hintergrund-Push. Nachts zwischen 23 und 6 Uhr melde ich nur Stürme.',

  'weather.now': 'Aktuelles Wetter',
  'weather.cond.clear': 'Klar',
  'weather.cond.partlyCloudy': 'Leicht bewölkt',
  'weather.cond.overcast': 'Bedeckt',
  'weather.cond.fog': 'Nebel',
  'weather.cond.drizzle': 'Nieselregen',
  'weather.cond.rain': 'Regen',
  'weather.cond.snow': 'Schnee',
  'weather.cond.thunderstorm': 'Gewitter',

  'zone.day': 'Tag',
  'zone.goldenHour': 'Goldene Stunde',
  'zone.civil': 'Bürgerliche Dämmerung',
  'zone.nautical': 'Nautische Dämmerung',
  'zone.astronomical': 'Astronomische Dämmerung',
  'zone.night': 'Nacht',

  'moon.new': 'Neumond',
  'moon.waxingCrescent': 'Zunehmende Sichel',
  'moon.firstQuarter': 'Erstes Viertel',
  'moon.waxingGibbous': 'Zunehmender Mond',
  'moon.full': 'Vollmond',
  'moon.waningGibbous': 'Abnehmender Mond',
  'moon.lastQuarter': 'Letztes Viertel',
  'moon.waningCrescent': 'Abnehmende Sichel',

  'dial.legalTime': 'Gesetzliche Zeit',
  'dial.solarTime': 'Sonnenzeit',
  'dial.solarNoon': 'Sonnenhöchststand um {time}',
  'dial.legalNoon': 'Gesetzlicher Mittag, 12:00',
  'dial.sunrise': 'Aufgang',
  'dial.sunset': 'Untergang',
  'dial.elevation': 'Höhe',
  'dial.azimuth': 'Azimut',
  'dial.polarDay': 'Polartag – die Sonne geht nicht unter',
  'dial.polarNight': 'Polarnacht – die Sonne geht nicht auf',
  'dial.hourHand': 'Stundenzeiger',
  'dial.minuteHand': 'Minutenzeiger',
  'dial.secondHand': 'Sekundenzeiger',
  'dial.sleepWindow': 'Ideales Schlaffenster (persönlicher Rhythmus)',

  'offset.title': 'Sonnenzeit-Versatz',
  'offset.ahead': 'Deine Uhr geht der Sonne {m} voraus.',
  'offset.behind': 'Deine Uhr liegt {m} hinter der Sonne.',
  'offset.exact': 'Deine Uhr trifft die Sonne fast genau.',
  'offset.explain': 'Gesetzlicher Mittag um 12:00, tatsächlicher Sonnenhöchststand um {noon}.',

  'a11y.dialState': 'Sonne bei {elev}° Höhe, {dir}, {time}. {zone}.',

  'loc.current': 'Standort',
  'loc.useGps': 'Standort ermitteln',
  'loc.manual': 'Ort suchen',
  'loc.placeholder': 'Stadt eingeben …',
  'loc.denied': 'Kein Standort – bitte Ort manuell wählen. Die Uhr läuft weiter.',
  'loc.notFound': 'Ort nicht gefunden.',
  'loc.unset': 'Standort wählen',

  'onboard.skip': 'Überspringen',
  'onboard.next': 'Weiter',
  'onboard.start': 'Los geht’s',
  'onboard.profile.title': 'Was interessiert dich am meisten?',
  'onboard.profile.body':
    'Wir schalten dir die passenden Module direkt frei — du kannst das jederzeit im Menü ändern.',
  'onboard.profile.outdoor': 'Outdoor-Abenteuer',
  'onboard.profile.space': 'Weltraum & Sterne',
  'onboard.profile.solar': 'Solarstrom',
  'onboard.profile.sleep': 'Schlaf & Rhythmus',
  'onboard.1.title': 'Diese Uhr zeigt die echte Sonne',
  'onboard.1.body':
    'Keine gewohnte Uhr — das Zifferblatt folgt dem tatsächlichen Sonnenstand an deinem Ort.',
  'onboard.2.title': '12 Uhr ist selten echter Mittag',
  'onboard.2.body':
    'Die Sonne steht je nach Ort und Datum deutlich vor oder nach 12:00 am höchsten. Genau das zeigt diese Uhr.',
  'onboard.3.title': 'Dein Standort bestimmt dein Zifferblatt',
  'onboard.3.body':
    'Aus deinem Ort berechnen wir Auf- und Untergang, Dämmerung und den Sonnenzeit-Versatz — alles lokal auf dem Gerät.',
  'onboard.location.pending': 'Standort wird ermittelt …',
  'onboard.location.granted': 'Standort erkannt',
  'onboard.4.title': 'Was du sehen wirst',
  'onboard.4.body':
    'Sonne und Mond, die Dämmerungszonen als Farbringe und den Versatz zwischen deiner Uhr und der Sonne.',

  'wall.enter': 'Wandmodus',
  'wall.exit': 'Wandmodus beenden',

  'settings.language': 'Sprache',
  'unit.min': 'Min',
  'unit.hour': 'h',

  'dir.N': 'Norden',
  'dir.NE': 'Nordosten',
  'dir.E': 'Osten',
  'dir.SE': 'Südosten',
  'dir.S': 'Süden',
  'dir.SW': 'Südwesten',
  'dir.W': 'Westen',
  'dir.NW': 'Nordwesten',
};

const en: Dict = {
  'app.title': 'Zeitgeber',
  'app.tagline': '12 o’clock is almost never noon.',

  'object.sun': 'Sun',
  'object.moon': 'Moon',
  'object.mercury': 'Mercury',
  'object.venus': 'Venus',
  'object.mars': 'Mars',
  'object.jupiter': 'Jupiter',
  'object.saturn': 'Saturn',
  'object.uranus': 'Uranus',
  'object.neptune': 'Neptune',
  'object.star': 'Star',
  'object.dso': 'Deep-sky object',
  'object.satellite': 'Satellite',

  'layer.planets': 'Planets',
  'layer.stars': 'Stars',
  'layer.deepsky': 'Deep sky',
  'layer.satellites': 'Satellites',

  'sat.button': 'ISS & satellites',
  'sat.title': 'ISS & satellites',
  'sat.iss': 'ISS',
  'sat.css': 'Chinese Space Station',
  'sat.hst': 'Hubble',
  'sat.issNow': 'ISS now',
  'sat.visible': 'Above the horizon, {elev}° high.',
  'sat.below': 'Below the horizon.',
  'sat.nextPass': 'Next pass',
  'sat.rise': 'Rise',
  'sat.max': 'Peak',
  'sat.set': 'Set',
  'sat.noPass': 'No high pass in the next 48 hours.',
  'sat.stale':
    'Orbit data is {days} days old – reduced accuracy. Fresh TLEs are fetched online for exact passes.',
  'sat.note':
    'Computed via SGP4 from TLE orbit data. Current data from CelesTrak, computed locally on the device.',
  'sat.close': 'Close',
  'view.dial': 'Dial',
  'view.list': 'List',
  'view.map': 'Map',

  'time.now': 'Now',
  'time.travel': 'Time travel',
  'time.dayBack': '−1 d',
  'time.hourBack': '−1 h',
  'time.hourFwd': '+1 h',
  'time.dayFwd': '+1 d',
  'share.button': 'Share',
  'share.brand': 'Zeitgeber · 12 o’clock is almost never noon',

  'solar.button': 'Solar',
  'solar.title': 'Solar yield (geometry)',
  'solar.azimuth': 'Orientation',
  'solar.tilt': 'Tilt',
  'solar.window': 'Yield window',
  'solar.peak': 'Best window',
  'solar.summerWinter': 'Summer/winter',
  'solar.note':
    'Pure geometry and incidence calculation — no yield in kWh (depends on module, inverter, soiling and weather).',
  'solar.curveAlt':
    'Daily curve of the irradiance geometry factor, with the yield window highlighted.',
  'solar.close': 'Close',

  'prayer.button': 'Prayer times',
  'prayer.title': 'Prayer times',
  'prayer.method': 'Calculation method',
  'prayer.madhab': 'Asr school',
  'prayer.standard': 'Standard (Shafiʿi et al.)',
  'prayer.hanafi': 'Hanafi',
  'prayer.fajr': 'Fajr',
  'prayer.sunrise': 'Sunrise (Shuruq)',
  'prayer.dhuhr': 'Dhuhr',
  'prayer.asr': 'Asr',
  'prayer.maghrib': 'Maghrib',
  'prayer.isha': 'Isha',
  'prayer.ramadan': 'Ramadan: Suhur until {suhur}, Iftar at {iftar}.',
  'prayer.sourceLine': 'Method: {source}.',
  'prayer.disclaimer':
    'Times only, no interpretation. Verify computed times against a local prayer timetable before relying on them.',
  'prayer.close': 'Close',

  'chrono.button': 'Rhythm',
  'chrono.title': 'Your rhythm',
  'chrono.intro': 'Everything stays local on the device.',
  'chrono.onset': 'Fall asleep',
  'chrono.wake': 'Wake up',
  'chrono.workdays': 'Work days',
  'chrono.freedays': 'Free days',
  'chrono.chronotype': 'Chronotype',
  'chrono.socialJetlag': 'Social jetlag',
  'chrono.combined': 'Total offset',
  'chrono.explain':
    'Solar-time offset {solar} and social jetlag {sjl} add up. Your body’s sleep window is {ideal}.',
  'chrono.disclaimer':
    'Descriptive values per the Munich Chronotype Questionnaire (Roenneberg/Wittmann). No diagnosis, no recommendation.',
  'chrono.delete': 'Delete',
  'chrono.export': 'Export',
  'chrono.close': 'Close',
  'chrono.type.extremeEarly': 'Extreme early type',
  'chrono.type.early': 'Early type',
  'chrono.type.slightEarly': 'Slight early type',
  'chrono.type.intermediate': 'Intermediate type',
  'chrono.type.slightLate': 'Slight late type',
  'chrono.type.late': 'Late type',
  'chrono.type.extremeLate': 'Extreme late type',
  'chrono.cycles.title': 'External cycles',
  'chrono.moon.illuminated': '{p} % illuminated',
  'chrono.moon.fullToday': 'full moon today',
  'chrono.moon.dayToFull': 'full moon tomorrow',
  'chrono.moon.daysToFull': '{d} days to full moon',
  'chrono.moon.daySinceFull': 'full moon was yesterday',
  'chrono.moon.daysSinceFull': 'full moon was {d} days ago',
  'chrono.pressure.title': 'Air pressure',
  'chrono.pressure.rising': 'rising, {d} hPa over 3 h',
  'chrono.pressure.falling': 'falling, {d} hPa over 3 h',
  'chrono.pressure.stable': 'steady',
  'chrono.moon.disclaimer':
    'Moon phase and air pressure appear here as external cycles alongside your rhythm. A link to sleep or wellbeing is not scientifically established; the app shows the values without judging them.',

  'outdoor.button': 'Outdoor',
  'outdoor.title': 'Outdoor & survival',
  'outdoor.usableLight': 'Usable light',
  'outdoor.remaining': '{dur} of usable light left',
  'outdoor.dark': 'No more daylight',
  'outdoor.polarDay': 'Polar day – daylight around the clock',
  'outdoor.polarNight': 'Polar night – no daylight',
  'outdoor.morningGolden': 'Golden hour, morning',
  'outdoor.eveningGolden': 'Golden hour, evening',
  'outdoor.morningBlue': 'Blue hour, morning',
  'outdoor.eveningBlue': 'Blue hour, evening',
  'outdoor.moonlight': 'Moonlight',
  'outdoor.moon.dark': 'dark',
  'outdoor.moon.dim': 'dim',
  'outdoor.moon.bright': 'bright',
  'outdoor.direction': 'Direction',
  'outdoor.sunIn': 'Sun in the',
  'outdoor.sunDown': 'Sun below the horizon',
  'outdoor.note':
    'All values work offline and without a compass. Direction is derived from the sun’s position.',
  'outdoor.close': 'Close',
  'outdoor.goldenHour': 'Golden hour',
  'outdoor.blueHour': 'Blue hour',
  'outdoor.lightEnds': 'Usable light ends',

  'overlay.pin': 'Show on the dial',

  'remind.button': 'Reminders',
  'remind.title': 'Reminders',
  'remind.intro':
    'Zeitgeber can nudge you when a good moment arrives – like shading the south facade, airing out in the evening, or a new official civil protection warning for your district. Always a gentle suggestion, never an order.',
  'remind.enable': 'Turn on reminders',
  'remind.note':
    'Works while the app is open – ideal in wall mode. Without a server there is no delivery once the app is fully closed. Everything stays on the device.',
  'remind.denied':
    'Notifications are blocked in the browser. You can allow them again in the site settings – otherwise nudges only show inside the open app.',
  'remind.test': 'Test reminder',
  'remind.close': 'Close',
  'remind.stateOn': 'On',
  'remind.stateOff': 'Off',
  'remind.appTitle': 'Zeitgeber',
  'remind.comfort.south':
    'The sun is swinging round to the south. If you like, lower the shutters there soon – it keeps things pleasantly cool inside.',
  'remind.comfort.west':
    'The afternoon sun will soon hit the west facade. You might want to shade it.',
  'remind.comfort.ventilate':
    'The heat is easing off. Now would be a good moment to air the place out.',
  'remind.outdoor.golden':
    'Golden hour starts in about fifteen minutes. Lovely light outside, if you fancy it.',
  'remind.outdoor.lastlight': 'Daylight is running low. You might want to start packing up.',
  'remind.test.body': 'This is how I’ll reach out – friendly, and only when it fits.',
  'remind.status.push': 'Background push active – nudges arrive even when the app is closed.',
  'remind.status.foreground': 'Active while the app is open (e.g. in wall mode).',
  'remind.status.denied': 'Notifications are blocked – please allow them in the browser.',
  'remind.status.unsupported':
    'This browser has no notifications – nudges only show inside the app.',

  'warn.button': 'Warnings',
  'warn.badge': 'Active warnings: {n}',
  'warn.title': 'Civil protection warnings',
  'group.outdoor': 'Outdoors',
  'group.sky': 'Sky & year',
  'lights.title': 'Light events today',
  'lights.civilDawn': 'Civil twilight begins',
  'lights.noon': 'Solar noon',
  'lights.civilDusk': 'Civil twilight ends',
  'bodies.title': 'In the sky · now',
  'elev.title': 'Sun elevation',
  'elev.horizon': 'Horizon 0°',
  'timeline.title': 'Timeline · 24 h',
  'warn.empty': 'No active warnings.',
  'warn.outsideDe': 'Federal civil protection warnings are only available for Germany.',
  'warn.close': 'Close',
  'warn.severity.minor': 'Minor',
  'warn.severity.moderate': 'Moderate',
  'warn.severity.severe': 'Severe',
  'warn.severity.extreme': 'Extreme',
  'warn.disclaimer':
    'Official federal warnings for your district. Does not replace official channels, sirens, or on-site instructions. The assigned district is based on a rough location approximation.',

  'about.button': 'Info',
  'about.opensource':
    'Open source and ad-free. Funded solely by voluntary donations – no paywall, no in-app purchases.',
  'about.support': 'Support',
  'about.repo': 'Source on GitHub',
  'about.close': 'Close',

  'wheel.button': 'Wheel of the Year',
  'wheel.title': 'Wheel of the Year',
  'wheel.subtitle': 'Exact astronomical moments in {year}',
  'wheel.note':
    'The exact astronomical moment only, no interpretation. The next event is highlighted.',
  'wheel.close': 'Close',
  'wheel.springEquinox': 'Spring equinox',
  'wheel.summerSolstice': 'Summer solstice',
  'wheel.autumnEquinox': 'Autumn equinox',
  'wheel.winterSolstice': 'Winter solstice',
  'wheel.imbolc': 'Imbolc (early spring)',
  'wheel.beltane': 'Beltane (May Day)',
  'wheel.lughnasadh': 'Lughnasadh (early harvest)',
  'wheel.samhain': 'Samhain (late autumn)',

  'modules.button': 'Modules',
  'modules.title': 'Modules',
  'modules.close': 'Close',

  'menu.open': 'Menu',
  'menu.close': 'Close menu',
  'menu.title': 'Menu',
  'menu.layers': 'In the sky',
  'menu.modules': 'Modules',
  'menu.tools': 'Tools',
  'menu.settings': 'Settings',

  'sunhours.close': 'Close',
  'sunhours.season': 'Summer: {summer} · Winter: {winter}',
  'arch.button': 'Facade',
  'arch.title': 'Facade & daylight',
  'arch.facade': 'Facade orientation',
  'arch.total': 'Sun today',
  'arch.morning': 'Morning',
  'arch.afternoon': 'Afternoon',
  'arch.note': 'Direct sun on the facade over the day. Makes “flat with afternoon sun” verifiable.',
  'garden.button': 'Garden',
  'garden.title': 'Garden & shading',
  'garden.direction': 'Obstacle direction',
  'garden.height': 'Height',
  'garden.distance': 'Distance',
  'garden.open': 'Sun with obstacle',
  'garden.shaded': 'Lost to shade',
  'garden.note':
    'Sun hours at the spot and shading from a building or tree (height and distance in the same unit).',

  'comfort.button': 'Heat & airing',
  'comfort.title': 'Heat & airing',
  'comfort.ventilate': 'Airing',
  'comfort.ventGeometry':
    'Coolest without sun: from {evening} in the evening, until {morning} in the morning.',
  'comfort.ventTemp': 'Best airing window {window} (around {min} °C).',
  'comfort.today': 'Up to {max} °C today, hottest around {peak}.',
  'comfort.shutters': 'Shutters / shading',
  'comfort.facadeSouth': 'Close south facade',
  'comfort.facadeWest': 'Close west facade',
  'comfort.note':
    'Advice from sun position and (if online) outside temperature. Comfort and energy hint, not a health statement.',
  'comfort.close': 'Close',

  'wildlife.button': 'Wildlife',
  'wildlife.title': 'Crepuscular activity',
  'wildlife.dawn': 'Dawn twilight',
  'wildlife.dusk': 'Dusk twilight',
  'wildlife.moonlight': 'Moonlight',
  'wildlife.hint': 'Many species are most active at dawn and dusk.',
  'wildlife.note':
    'Only the well-documented crepuscular activity. Solunar theory (moon phases drive animal activity) is weakly supported and is not shown.',
  'wildlife.close': 'Close',

  'drone.button': 'Drone',
  'drone.title': 'Flight window',
  'drone.status': 'Now',
  'drone.open': 'Within the light window',
  'drone.night': 'Outside the light window',
  'drone.remaining': '{dur} left',
  'drone.lightWindow': 'Light window (civil twilight)',
  'drone.daylight': 'Daylight',
  'drone.legal':
    'Shows light conditions only, not legal advice. Rules depend on country and operating category – check the applicable rules before flying.',
  'drone.close': 'Close',

  'meteor.button': 'Meteors',
  'meteor.title': 'Meteor showers',
  'meteor.active': 'active',
  'meteor.radiant': 'Radiant',
  'meteor.radiantDown': 'below horizon',
  'meteor.peakToday': 'Peak today',
  'meteor.peakIn': 'Peak in {days} days',
  'meteor.peakPast': 'Peak {days} days ago',
  'meteor.moon': 'Moonlight: {level} · {pct} % – a bright moon washes out faint meteors.',
  'meteor.note':
    'Best seen with a high radiant, dark sky and little moon. Dates and rates are typical guide values.',
  'meteor.close': 'Close',
  'meteor.quadrantids': 'Quadrantids',
  'meteor.lyrids': 'Lyrids',
  'meteor.etaAquariids': 'Eta Aquariids',
  'meteor.perseids': 'Perseids',
  'meteor.orionids': 'Orionids',
  'meteor.leonids': 'Leonids',
  'meteor.geminids': 'Geminids',
  'meteor.ursids': 'Ursids',

  'kids.button': 'For kids',
  'kids.why': 'Why?',
  'kids.next': 'Next question',
  'kids.close': 'Close',
  'kids.aboutHours': 'about {n} hours',
  'kids.aboutMinutes': 'about {n} minutes',
  'kids.q.sun': 'Where is the sun right now?',
  'kids.a.sunUp': 'The sun is in the {dir}.',
  'kids.a.sunDown': 'The sun is out of sight right now – it has set.',
  'kids.exp.sun':
    'The Earth turns. That’s why the sun moves across the sky – east in the morning, west in the evening.',
  'kids.q.light': 'How long will it stay light?',
  'kids.a.lightHours': '{dur} of light left.',
  'kids.a.lightDark': 'It is already dark.',
  'kids.exp.light':
    'When the sun sets, it slowly gets dark. That in-between time is called twilight.',
  'kids.q.moonDay': 'Is the moon out right now?',
  'kids.a.moonUp': 'Yes, the moon is in the sky.',
  'kids.a.moonDown': 'Not right now – the moon is below the horizon.',
  'kids.exp.moonDay':
    'The moon does not shine by itself – the sun lights it up. Sometimes it is even up during the day.',
  'kids.q.moonShape': 'What shape is the moon?',
  'kids.a.moonShape': '{phase} – {pct} % is lit.',
  'kids.exp.moonShape':
    'The moon shows us a little more or less each day. It goes all the way around once in about four weeks.',
  'kids.q.sunset': 'When does the sun set today?',
  'kids.a.sunset': 'Today at {time}.',
  'kids.a.sunsetNone':
    "Today it doesn't set at all – far up or down on Earth it can stay light for days at a time.",
  'kids.exp.sunset':
    'The Earth spins around once a day. That’s why the sun rises and sets every single day.',
  'kids.q.sky': 'Why is the sky blue?',
  'kids.a.skyBlue': 'Exactly – look up, it’s blue right now!',
  'kids.a.skyDark': 'It’s dark right now. But during the day, the sky is blue.',
  'kids.exp.sky':
    'Sunlight looks white, but it’s made of many colors. Blue light gets scattered in all directions by the air the most – that’s why we see blue everywhere in the sky.',
  'kids.q.sameSize': 'Why do the sun and moon look the same size in the sky?',
  'kids.a.sameSize': 'Pure coincidence! The sun is much bigger, but also much farther away.',
  'kids.exp.sameSize':
    'The sun is about 400 times bigger than the moon – but also about 400 times farther away. That balances out exactly in the sky.',
  'kids.q.sleep': 'Why do we get sleepy in the evening?',
  'kids.a.sleepDay': "It's light out right now – your body usually says: stay awake!",
  'kids.a.sleepNight': "It's dark right now – your body releases a sleepy substance.",
  'kids.exp.sleep':
    'You have an inner clock inside you. When it gets dark, your body releases melatonin – it makes you sleepy and helps you fall asleep.',
  'kids.task': 'Look {dir} today – can you find a bright dot? That is {planet}!',
  'kids.taskNone': 'Look where the sun sets – that is always west.',

  'map.a11y':
    'Sky map: {count} objects above the horizon, including {objects}. Brightest star: {star}.',

  'list.empty': 'Nothing above the horizon right now.',
  'list.optics': 'optics only',

  'weather.title': 'Observing',
  'weather.good': 'good',
  'weather.fair': 'fair',
  'weather.poor': 'poor',
  'weather.clouds': 'Cloud cover',
  'weather.stamp': 'as of {time}',
  'weather.offline': 'Weather offline',
  'weather.sky': 'Weather sky',
  'weatherAlert.sun': 'The sun is coming out.',
  'weatherAlert.wind': 'Heads up, it is getting windy – gusts up to {n} km/h.',
  'weatherAlert.storm': 'A storm is approaching.',
  'weatherAlert.rain': 'Rain is about to start (from {time}).',
  'remind.weather': 'Weather alerts (sun, wind, storm, rain)',
  'remind.weather.note':
    'Delivered by background push. Between 11 pm and 6 am only storms are reported.',

  'weather.now': 'Current weather',
  'weather.cond.clear': 'Clear',
  'weather.cond.partlyCloudy': 'Partly cloudy',
  'weather.cond.overcast': 'Overcast',
  'weather.cond.fog': 'Fog',
  'weather.cond.drizzle': 'Drizzle',
  'weather.cond.rain': 'Rain',
  'weather.cond.snow': 'Snow',
  'weather.cond.thunderstorm': 'Thunderstorm',

  'zone.day': 'Day',
  'zone.goldenHour': 'Golden hour',
  'zone.civil': 'Civil twilight',
  'zone.nautical': 'Nautical twilight',
  'zone.astronomical': 'Astronomical twilight',
  'zone.night': 'Night',

  'moon.new': 'New moon',
  'moon.waxingCrescent': 'Waxing crescent',
  'moon.firstQuarter': 'First quarter',
  'moon.waxingGibbous': 'Waxing gibbous',
  'moon.full': 'Full moon',
  'moon.waningGibbous': 'Waning gibbous',
  'moon.lastQuarter': 'Last quarter',
  'moon.waningCrescent': 'Waning crescent',

  'dial.legalTime': 'Clock time',
  'dial.solarTime': 'Solar time',
  'dial.solarNoon': 'Solar noon at {time}',
  'dial.legalNoon': 'Legal noon, 12:00',
  'dial.sunrise': 'Sunrise',
  'dial.sunset': 'Sunset',
  'dial.elevation': 'Altitude',
  'dial.azimuth': 'Azimuth',
  'dial.polarDay': 'Polar day – the sun does not set',
  'dial.polarNight': 'Polar night – the sun does not rise',
  'dial.hourHand': 'Hour hand',
  'dial.minuteHand': 'Minute hand',
  'dial.secondHand': 'Second hand',
  'dial.sleepWindow': 'Ideal sleep window (personal rhythm)',

  'offset.title': 'Solar-time offset',
  'offset.ahead': 'Your clock runs {m} ahead of the sun.',
  'offset.behind': 'Your clock runs {m} behind the sun.',
  'offset.exact': 'Your clock matches the sun almost exactly.',
  'offset.explain': 'Clock noon at 12:00, actual solar noon at {noon}.',

  'a11y.dialState': 'Sun at {elev}° altitude, {dir}, {time}. {zone}.',

  'loc.current': 'Location',
  'loc.useGps': 'Detect location',
  'loc.manual': 'Search place',
  'loc.placeholder': 'Enter a city …',
  'loc.denied': 'No location – please pick a place manually. The clock keeps running.',
  'loc.notFound': 'Place not found.',
  'loc.unset': 'Choose location',

  'onboard.skip': 'Skip',
  'onboard.next': 'Next',
  'onboard.start': 'Get started',
  'onboard.profile.title': 'What interests you most?',
  'onboard.profile.body':
    'We switch on the matching modules right away — you can change this any time in the menu.',
  'onboard.profile.outdoor': 'Outdoor adventures',
  'onboard.profile.space': 'Space & stars',
  'onboard.profile.solar': 'Solar power',
  'onboard.profile.sleep': 'Sleep & rhythm',
  'onboard.1.title': 'This clock shows the real sun',
  'onboard.1.body':
    'Not an ordinary clock — the dial follows the actual position of the sun at your location.',
  'onboard.2.title': '12 o’clock is rarely real noon',
  'onboard.2.body':
    'Depending on place and date, the sun peaks well before or after 12:00. That is exactly what this clock reveals.',
  'onboard.3.title': 'Your location shapes your dial',
  'onboard.3.body':
    'From your place we compute sunrise, sunset, twilight and the solar-time offset — all locally on the device.',
  'onboard.location.pending': 'Locating …',
  'onboard.location.granted': 'Location detected',
  'onboard.4.title': 'What you will see',
  'onboard.4.body':
    'Sun and moon, the twilight zones as coloured rings, and the offset between your clock and the sun.',

  'wall.enter': 'Wall mode',
  'wall.exit': 'Exit wall mode',

  'settings.language': 'Language',
  'unit.min': 'min',
  'unit.hour': 'h',

  'dir.N': 'north',
  'dir.NE': 'north-east',
  'dir.E': 'east',
  'dir.SE': 'south-east',
  'dir.S': 'south',
  'dir.SW': 'south-west',
  'dir.W': 'west',
  'dir.NW': 'north-west',
};

const DICTS: Record<Lang, Dict> = { de, en };

const STORAGE_KEY = 'zeitgeber.lang';

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Lang | null;
    if (saved === 'de' || saved === 'en') return saved;
  } catch {
    /* ignore */
  }
  return typeof navigator !== 'undefined' && navigator.language.startsWith('en') ? 'en' : 'de';
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
}

export function createTranslator(lang: Lang) {
  const dict = DICTS[lang];
  return (key: string, params?: Record<string, string | number>): string => {
    let s = dict[key] ?? DICTS.de[key] ?? key;
    if (params) for (const [k, v] of Object.entries(params)) s = s.replace(`{${k}}`, String(v));
    return s;
  };
}

export type Translator = ReturnType<typeof createTranslator>;

/** Kompasspunkt-Schlüssel aus einem Azimut. */
export function azimuthDirKey(azimuth: number): string {
  const dirs = ['dir.N', 'dir.NE', 'dir.E', 'dir.SE', 'dir.S', 'dir.SW', 'dir.W', 'dir.NW'];
  return dirs[Math.round(azimuth / 45) % 8];
}
