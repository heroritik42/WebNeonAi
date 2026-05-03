import express from 'express';
import cors from 'cors';
import path from 'path';
import voiceRouter from './routes/voice';
import weatherRouter from './routes/weather';
import musicRouter from './routes/music';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

app.use(cors({ origin: '*', methods: ['GET', 'POST', 'OPTIONS'] }));
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

app.use('/api/voice', voiceRouter);
app.use('/api/weather', weatherRouter);
app.use('/api/music', musicRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use(express.static(path.join(__dirname, 'templates')));
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'templates', 'landing-page.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Neon Assistant backend running on port ${PORT}`);
});

export default app;
