# Neon Assistant

A single-page static web application — a futuristic AI voice assistant UI with a neon cyberpunk aesthetic.

## Project Structure

- `neon-assistant.html` — The entire application in one self-contained HTML file.

## Tech Stack

- Pure HTML/CSS/JavaScript (no build system, no dependencies)
- Served via Python's built-in HTTP server (`python3 -m http.server 5000`)

## Features

- Animated neon UI with orb, grid background, and glowing elements
- Chat interface powered by the Anthropic Claude API (called directly from the browser)
- Web Speech API integration for voice input (mic) and speech output (TTS)
- Simulated smart home controls, music player, weather widget, and system status gauges
- Responsive layout for mobile and desktop

## Running the App

The workflow `Start application` serves the HTML file on port 5000 using:
```
python3 -m http.server 5000
```

## Deployment

Configured as a **static** deployment with `publicDir: "."`.

## Notes

- The Claude API is called directly from the browser — requires an Anthropic API key embedded in the page or provided at runtime. The current code calls the Anthropic API endpoint directly; a CORS proxy or backend may be needed for production use.
