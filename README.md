# ehoser labs

Web-Oberfläche und Bastelblatt-System für **ehoser labs** mit serverseitiger Mitarbeiter-ID-Prüfung und Nutzer-Erstellung über Supabase.

## Features

- **Start-Gate (`index.html`)**: Mitarbeiter-ID-Prüfung über die Supabase Edge Function `ehoser-auth` (keine IDs im Frontend-Code hinterlegt).
- **Nutzer-Erstellung (`createuser`)**:
  1. `createuser` im Login-Feld eingeben → Verifizierung ohne Fehler → Vorname eingeben.
  2. Persönlichen Erstellungs-Link (`?create=<token>`) kopieren oder direkt öffnen.
  3. Profil vervollständigen (Nachname, Geburtsdatum ≤ 2020, sexuelle Orientierung `aro`/`bis`/`homo` oder `Tab` → `safe`, Geschlecht, Bereich, Kontakt).
  4. Generierte Mitarbeiter-ID direkt kopieren oder als `.txt`-Datei herunterladen; alle Daten werden dauerhaft in Supabase gespeichert.
- **Bastelblätter & 3D-Tutorial**: Armband mit Strichcode, Tisch-Namensschild, Badges, Ausweis-Halter, Lanyard und Mitarbeiter-Karte.

## Backend (Supabase)

- Projekt: `ehoser-labs` (`eu-central-1`)
- Tabellen (mit aktiviertem RLS): `public.ehoser_users`, `public.create_sessions`
- Edge Function: [`supabase/functions/ehoser-auth/index.ts`](supabase/functions/ehoser-auth/index.ts)

## Auf GitHub hochladen

```powershell
gh auth login
gh repo create ehoser-labs --public --source=. --remote=origin --push
```
