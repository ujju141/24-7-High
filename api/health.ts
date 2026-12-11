import type { ServerResponse } from 'node:http';
import { isGeminiConfigured, sendJson, ServerlessRequest } from '../server/aiService';

export default function handler(req: ServerlessRequest, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  sendJson(res, 200, {
    status: 'ok',
    service: '24x7-high-vercel',
    geminiConfigured: isGeminiConfigured(),
  });
}
