# Calendario – Istituto Belluzzi da Vinci
PWA (HTML/CSS/JS puri, nessuna build) per consultare circolari e impegni. Nessuna AI: le date sono estratte con espressioni regolari.

## Funzioni
Calendario mensile, filtri per tipo, ricerca, impegni manuali, import da PDF/DOCX/TXT/testo mail (revisione manuale), export .ics (Google Calendar), backup JSON, uso offline.

## Pubblicazione
1. Crea un repo GitHub e carica il contenuto di questa cartella nella radice.
2. Su vercel.com: Add New → Project → importa il repo → Framework "Other" → Deploy.
3. Apri l'URL https e usa "Installa app" nel browser.

## Test in locale
`python3 -m http.server 8080` poi http://localhost:8080 (il service worker richiede https o localhost).
## Autore
Matteo Renzi, classe 5I
