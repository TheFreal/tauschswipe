# TauschSwipe

Tinder-artige Web-App, um per Swipe durch die Filme/Serien eines gemeinsamen Jellyfin-Servers zu blättern.
Rechts wischen = gefällt mir, links = nicht interessiert. Liken zwei Personen denselben Titel, ist es ein **Match**.

Es gibt zwei Swipe-Modi (oben umschaltbar): nur bereits begonnene Serien, oder der komplette Katalog.
Über den **Reset**-Button kann jede Person ihre eigene Swipe-Historie jederzeit löschen und von vorne beginnen.
Unter **Matches** wählt man aus, mit wem man die eigenen Matches vergleichen möchte — jede:r Jellyfin-Nutzer:in
kann sich einloggen, es gibt keine feste Zwei-Personen-Zuordnung.

## Architektur

Keine eigene Datenbank: Alle Likes/Dislikes werden direkt in Jellyfin gespeichert (dem klassischen
Thumbs-up/down-Rating-Feld pro Nutzer:in/Titel). Das Frontend ist eine Vite/React-SPA, das Backend besteht aus
schlanken Vercel-Serverless-Functions unter `api/`, die nur als Proxy zu Jellyfin dienen.

Login läuft komplett über die Seite: Beim Einloggen wird das Passwort live gegen Jellyfin geprüft und der dabei
erhaltene persönliche Zugriffstoken in die eigene (signierte) Session eingebettet. Es ist **kein** manueller
Setup-Schritt pro Person nötig, und es gibt keine Login-Beschränkung auf bestimmte Accounts — jede:r mit einem
gültigen Jellyfin-Account kann sich anmelden.

Für den Matches-Abgleich und die Nutzer:innen-Liste (die einzigen Punkte, an denen Einblick in fremde Accounts
nötig ist) wird ein einmalig vom Server-Admin erzeugter Jellyfin-API-Key verwendet.

## Setup

1. **Jellyfin-API-Key erzeugen** (einmalig, als Admin): Jellyfin-Weboberfläche → Dashboard → API-Schlüssel →
   Neuer API-Schlüssel. Kein Terminal nötig.
2. **Environment-Variablen setzen** (lokal in `.env.local`, in Produktion im Vercel-Dashboard) — siehe
   [.env.local.example](.env.local.example):
   - `JELLYFIN_URL`
   - `JWT_SECRET` (z.B. `openssl rand -hex 32`)
   - `JELLYFIN_API_KEY`
3. **Abhängigkeiten installieren**: `npm install`
4. **Lokal starten**: `vercel dev` (startet Frontend + `/api`-Functions zusammen) oder alternativ `npm run dev`
   für nur das Frontend (dann laufen `/api`-Aufrufe ins Leere, außer ein separates `vercel dev` läuft parallel
   auf Port 3000, siehe `server.proxy` in [vite.config.ts](vite.config.ts)).
5. **Deployen**: `vercel deploy` (Preview), Env Vars im Vercel-Dashboard hinterlegen, danach `vercel deploy --prod`.

## Wichtig für den Jellyfin-Server

Der Server muss aus dem Internet erreichbar sein (z.B. via Reverse Proxy), da die Vercel-Functions
server-to-server mit ihm sprechen. Der Browser selbst hat nie direkten Kontakt zu Jellyfin — dadurch entfällt
auch jede CORS-Konfiguration auf Jellyfin-Seite.
