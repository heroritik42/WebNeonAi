# Neon Assistant

A full-stack voice-controlled AI assistant app built with Expo React Native (web + Android) and an Express TypeScript backend. Features a cyberpunk/neon dark UI theme.

## Architecture

### Frontend — Expo React Native (port 5000)
- **Framework**: Expo SDK ~52, expo-router ~4.0 (file-based routing)
- **State**: `context/AppContext.tsx` — single context for voice, music, weather, alarms
- **Styling**: Custom neon theme via `constants/colors.ts` + `hooks/useColors.ts`
- **Animations**: react-native-reanimated ~3.16

### Backend — Express TypeScript (port 3001)
- `server/index.ts` — entry point, CORS, routes
- `server/routes/voice.ts` — Whisper STT + Claude/rule-based command parser
- `server/routes/weather.ts` — Open-Meteo API + Nominatim reverse geocoding
- `server/routes/music.ts` — iTunes Search API (free 30s previews)

## Key Files
```
app/
  _layout.tsx          — root layout (fonts, providers, splash screen)
  (tabs)/
    _layout.tsx        — tab bar + floating MusicPlayerBar
    index.tsx          — home: voice orb, weather, quick cmds, command history
    music.tsx          — music player: search, now playing, track list
    alarms.tsx         — alarm manager: list, add/toggle/delete
components/
  VoiceOrb.tsx         — animated mic button (idle/recording/processing states)
  WeatherCard.tsx      — weather widget
  MusicPlayerBar.tsx   — mini now-playing bar above tab bar
  CommandHistory.tsx   — recent commands list
  ErrorBoundary.tsx    — crash fallback with reload button
context/
  AppContext.tsx        — all app state + business logic (571 lines)
hooks/
  useColors.ts          — returns neon color palette
constants/
  colors.ts             — neon dark theme tokens
lib/
  query-client.ts       — API URL helper + fetch wrapper + QueryClient
server/
  index.ts              — Express app (port 3001)
  routes/voice.ts       — /api/voice/transcribe + /api/voice/command
  routes/weather.ts     — GET /api/weather?lat=&lon=
  routes/music.ts       — GET /api/music/search?q=
```

## Workflows
- **Start Backend**: `cd server && node -r ts-node/register index.ts` → port 3001
- **Start Frontend**: `CI=1 npx expo start --port 5000 --web` → port 5000

## Features
1. **Voice Control** — hold mic orb → expo-av records → base64 → Whisper STT → Claude Haiku (or rule-based fallback) command parse → execute action
2. **Music Playback** — iTunes Search API 30s previews via expo-av; queue, skip, seek, mini-player bar
3. **Weather Widget** — Open-Meteo API (free, no key) + GPS location (defaults to India center on web)
4. **Alarm Manager** — expo-notifications CALENDAR trigger; add/toggle/delete; persisted via AsyncStorage
5. **Text Commands** — type commands as an alternative to voice on web

## Neon Color Palette
| Token | Value |
|-------|-------|
| background | `#05060f` |
| primary (purple) | `#b44fff` |
| accent (blue) | `#00d4ff` |
| secondary (pink) | `#ff2d9b` |
| success (green) | `#00ffb3` |
| foreground | `#e8eaf6` |

## Optional Secrets
- `OPENAI_API_KEY` — enables Whisper voice transcription (without it, only text commands work)
- `ANTHROPIC_API_KEY` — enables Claude Haiku for smarter command parsing (falls back to regex rules without it)

## API Endpoints
- `GET  /health` — backend health check
- `POST /api/voice/transcribe` — body: `{ audio: base64 }` → `{ transcript: string }`
- `POST /api/voice/command` — body: `{ text: string }` → `{ type, ...params }`
- `GET  /api/weather?lat=&lon=` — weather + location name
- `GET  /api/music/search?q=&limit=` — iTunes track search

## Notes
- Web preview: voice recording not supported (browser security); use text input instead
- Android via Expo Go: full voice + audio features work
- API URL: `EXPO_PUBLIC_API_URL` env var (defaults to `http://localhost:3001`)
