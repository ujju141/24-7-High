import type { ServerResponse } from 'node:http';
import { askAdvisorQuestion, readJsonBody, sendJson, ServerlessRequest } from '../../server/aiService';

export default async function handler(req: ServerlessRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = await askAdvisorQuestion(body);
    sendJson(res, result.status, result.payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request payload';
    sendJson(res, 400, { error: message });
  }
}
