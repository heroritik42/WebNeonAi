import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';
import voiceRouter from './routes/voice';
import weatherRouter from './routes/weather';
import musicRouter from './routes/music';

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);
const EXPO_PORT = 8081;

app.use(cors({ origin: '*', methods: ['GET', 'POST', 'OPTIONS'] }));
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

app.use('/api/voice', voiceRouter);
app.use('/api/weather', weatherRouter);
app.use('/api/music', musicRouter);
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use(
  createProxyMiddleware({
    target: `http://localhost:${EXPO_PORT}`,
    changeOrigin: true,
    ws: true,
    on: {
      proxyReq: (proxyReq) => {
        proxyReq.setHeader('origin', `http://localhost:${EXPO_PORT}`);
        proxyReq.setHeader('host', `localhost:${EXPO_PORT}`);
      },
      error: (_err, _req, res: any) => {
        if (res.writeHead) {
          res.writeHead(502);
          res.end('Expo Metro bundler not ready yet — please wait a moment and refresh.');
        }
      },
    },
  })
);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Neon Assistant running on port ${PORT} (API + Expo proxy → :${EXPO_PORT})`);
});

export default app;
