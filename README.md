# Mr. Footballer

**One game. Two identities. Who's the real football fan?**

Mr. Footballer turns a phone into a football party-game host. Pass it around for secret roles, give clues, and vote for the player you think is bluffing. When the group wants a breather, jump into football trivia, quick challenges, a player database, or a club battle.

## Game-night features

- **Three hidden-role modes:** Mr. Footballer, Imposter, and Custom. Set the group, privately reveal roles one person at a time, discuss, and vote through rounds.
- **Player gallery:** Search 358 players and filter by nationality, club, position, or era. Add, edit, import, and export your local database.
- **Football trivia:** Pick from 74 questions across World Cup, Champions League, Ballon d'Or, club history, player records, international football, transfers, and stadiums.
- **Challenges:** Draw a quick prompt, start a round timer, and pass the phone to the next player.
- **Club battle:** Pick two clubs, compare their available players, and play out a local head-to-head.
- **Stats, leaderboards, and history:** Keep game results on the current device and review the group’s records.
- **Settings:** Choose sound, vibration, motion, and local data controls.

## Run locally

Install dependencies with npm install, then start the dev server with npm run dev.

Create a production build with npm run build and preview it with npm run preview.

The app is a static Vite site and can deploy from the repository root on Netlify or Vercel. Both platforms use the included build configuration.

## Project structure

- src/data/ — player database and trivia question bank
- src/features/ — game, gallery, trivia, challenges, battle, and records
- src/lib/ — shared browser storage and UI helpers
- src/main.js — navigation and app shell
- src/style.css — responsive visual system
- public/ — site icon

## Local data

Custom player edits, settings, and game records stay in browser local storage. The app does not need an account or backend. Those records do not sync between devices or browsers. Use the gallery’s export action to keep a copy of a custom database.

## Deploy

The project builds into dist/. netlify.toml and vercel.json are included for static deployments.
