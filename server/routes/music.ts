import { Router, Request, Response } from 'express';
import axios from 'axios';

const router = Router();

router.get('/search', async (req: Request, res: Response) => {
  const { q, limit = '20' } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });

  try {
    const { data } = await axios.get<{ results: any[] }>(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q as string)}&media=music&limit=${limit}&entity=song`
    );

    const tracks = data.results
      .filter((r) => r.previewUrl)
      .map((r) => ({
        id: (r.trackId || Date.now()).toString(),
        title: r.trackName || 'Unknown',
        artist: r.artistName || 'Unknown',
        album: r.collectionName || '',
        albumArt: r.artworkUrl100
          ? r.artworkUrl100.replace('100x100bb', '300x300bb')
          : '',
        previewUrl: r.previewUrl,
        duration: r.trackTimeMillis ? r.trackTimeMillis / 1000 : 30,
      }));

    res.json({ tracks });
  } catch (err: any) {
    console.error('Music search error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
