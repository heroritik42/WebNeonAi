import { Router, Request, Response } from 'express';
import axios from 'axios';

const router = Router();

const WMO: Record<number, string> = {
  0: 'Clear Sky', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Icy Fog', 51: 'Light Drizzle', 53: 'Drizzle', 55: 'Heavy Drizzle',
  61: 'Light Rain', 63: 'Rain', 65: 'Heavy Rain',
  71: 'Light Snow', 73: 'Snow', 75: 'Heavy Snow',
  80: 'Rain Showers', 81: 'Rain Showers', 82: 'Violent Rain',
  95: 'Thunderstorm', 96: 'Thunderstorm + Hail', 99: 'Heavy Thunderstorm',
};

function getCondition(code: number): string {
  const keys = Object.keys(WMO).map(Number).sort((a, b) => b - a);
  for (const k of keys) {
    if (code >= k) return WMO[k];
  }
  return 'Unknown';
}

router.get('/', async (req: Request, res: Response) => {
  const lat = (req.query.lat as string) || '20.5937';
  const lon = (req.query.lon as string) || '78.9629';

  try {
    const [weatherRes, geoRes] = await Promise.allSettled([
      axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`
      ),
      axios.get(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
        { headers: { 'User-Agent': 'NeonAssistant/1.0' }, timeout: 4000 }
      ),
    ]);

    if (weatherRes.status === 'rejected') throw weatherRes.reason;
    const current = weatherRes.value.data.current;

    let city = 'Your Location';
    if (geoRes.status === 'fulfilled') {
      const addr = geoRes.value.data?.address;
      city = addr?.city || addr?.town || addr?.county || addr?.state || 'Your Location';
    }

    res.json({
      temperature: Math.round(current.temperature_2m),
      feelsLike: Math.round(current.apparent_temperature),
      humidity: current.relative_humidity_2m,
      windSpeed: Math.round(current.wind_speed_10m),
      condition: getCondition(current.weather_code),
      weatherCode: current.weather_code,
      city,
    });
  } catch (err: any) {
    console.error('Weather error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
