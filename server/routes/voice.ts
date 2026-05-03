import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import os from 'os';

const router = Router();

// POST /api/voice/transcribe
// Body: { audio: base64string, mimeType: string }
router.post('/transcribe', async (req: Request, res: Response) => {
  const { audio } = req.body;
  if (!audio) return res.status(400).json({ error: 'No audio data' });

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      error: 'Voice transcription requires OPENAI_API_KEY. Please set it in Secrets.',
    });
  }

  try {
    const { default: OpenAI } = await import('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const buffer = Buffer.from(audio, 'base64');
    const tmpFile = path.join(os.tmpdir(), `neon_voice_${Date.now()}.m4a`);
    fs.writeFileSync(tmpFile, buffer);

    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(tmpFile) as any,
      model: 'whisper-1',
    });

    fs.unlinkSync(tmpFile);
    res.json({ transcript: transcription.text });
  } catch (err: any) {
    console.error('Transcription error:', err.message);
    res.status(500).json({ error: err.message || 'Transcription failed' });
  }
});

// POST /api/voice/command
// Body: { text: string }
router.post('/command', async (req: Request, res: Response) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'No text provided' });

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const Anthropic = (await import('@anthropic-ai/sdk')).default;
      const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const msg = await client.messages.create({
        model: 'claude-haiku-4-5',
        max_tokens: 256,
        messages: [
          {
            role: 'user',
            content: `Parse this voice command into a JSON action. Return ONLY valid JSON, no explanation.

Command: "${text}"

Actions:
- { "type": "play_music", "query": "song or artist" }
- { "type": "pause_music" }
- { "type": "resume_music" }
- { "type": "next_track" }
- { "type": "prev_track" }
- { "type": "set_alarm", "time": "HH:MM", "label": "string" }
- { "type": "get_weather" }
- { "type": "open_music" }
- { "type": "open_alarms" }
- { "type": "unknown", "response": "helpful message" }`,
          },
        ],
      });
      const txt = msg.content[0].type === 'text' ? msg.content[0].text : '';
      const match = txt.match(/\{[\s\S]*\}/);
      if (match) {
        return res.json(JSON.parse(match[0]));
      }
    } catch (err: any) {
      console.error('Claude error:', err.message);
    }
  }

  // Fallback rule-based parser
  res.json(parseCommandSimple(text));
});

function parseCommandSimple(text: string): Record<string, unknown> {
  const lower = text.toLowerCase().trim();

  if (/\b(play|put on|start playing|listen to)\b/.test(lower) && !/alarm/.test(lower)) {
    const query = lower.replace(/^(play|put on|start playing|listen to)\s*/i, '').trim();
    return { type: 'play_music', query: query || 'top hits' };
  }
  if (/\b(pause|stop music|mute)\b/.test(lower)) return { type: 'pause_music' };
  if (/\b(resume|continue|unpause)\b/.test(lower)) return { type: 'resume_music' };
  if (/\b(next|skip|forward)\b/.test(lower)) return { type: 'next_track' };
  if (/\b(previous|prev|back|last song)\b/.test(lower)) return { type: 'prev_track' };

  if (/\b(alarm|wake me|remind me|set a reminder)\b/.test(lower)) {
    const tm = text.match(/(\d{1,2})[:\s]?(\d{2})?\s*(am|pm|AM|PM)?/i);
    if (tm) {
      let h = parseInt(tm[1]);
      const m = tm[2] ? parseInt(tm[2]) : 0;
      const ap = (tm[3] || '').toLowerCase();
      if (ap === 'pm' && h !== 12) h += 12;
      if (ap === 'am' && h === 12) h = 0;
      return {
        type: 'set_alarm',
        time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
        label: 'Alarm',
      };
    }
    return { type: 'open_alarms' };
  }

  if (/weather|temperature|forecast/.test(lower)) return { type: 'get_weather' };
  if (/\bmusic\b/.test(lower)) return { type: 'open_music' };

  return {
    type: 'unknown',
    response: `I heard: "${text}". Try: "Play Arijit Singh", "Set alarm for 7 AM", or "What's the weather?"`,
  };
}

export default router;
