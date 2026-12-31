# Glanzinsel

Offene 3D-Insel im Browser und zugleich Game-Hub: In der Spielhalle der Glasstadt stehen Automaten, an denen weitere Spiele starten.

**Spielen:** https://binzerdiego-dotcom.github.io/Auto-game/

## Automaten

| Spiel | Woher |
| --- | --- |
| Blubb | in Glanzinsel eingebaut |
| Turbo Racer | `spiele/turboracer/` |
| Raidtown | Repo `raidtown` |
| Blue City | Repo `Blue-City-` |
| DigoSky und DigoSky Beta 3 | Repo `Digosky` |

Raidtown, Blue City und DigoSky lädt die Online-Version direkt von ihren eigenen Seiten. Updates dort sind also sofort auch hier drin.

## Neues Spiel dazustellen

1. Ordner mit einer `index.html` nach `spiele/<name>/` legen.
2. In `js/spiele.js` einen Eintrag ergänzen.

Die ersten sechs Einträge stehen als Automat in der Spielhalle, alle zusammen im Menü unter „Spiele“.

## Am PC starten

`Glanzinsel starten.bat` doppelklicken (braucht Python). Für Raidtown, Blue City und DigoSky müssen Kopien in `spiele/raidtown/`, `spiele/bluecity/` und `spiele/digosky/` liegen.
