import Fastify from 'fastify';
import { analyzePrompt } from '@copilotguard/prompt-engine';
import { analyzeContext } from '@copilotguard/context-engine';
import path from 'path';

const server = Fastify({ logger: true });
const PORT = Number(process.env.PORT || 5478);

server.get('/api/health', async () => ({ status: 'ok' }));

server.post('/api/prompt/analyze', async (req, reply) => {
  const body = req.body as any;
  if (!body || typeof body.prompt !== 'string') return reply.code(400).send({ error: 'prompt required' });
  const res = analyzePrompt(body.prompt);
  return res;
});

server.post('/api/context/analyze', async (req, reply) => {
  const body = req.body as any;
  if (!body || typeof body.workspacePath !== 'string') return reply.code(400).send({ error: 'workspacePath required' });
  const maxTokens = typeof body.maxTokens === 'number' ? body.maxTokens : 4000;
  const res = analyzeContext(path.resolve(body.workspacePath), maxTokens);
  return res;
});

const start = async () => {
  try {
    await server.listen({ port: PORT, host: '127.0.0.1' });
    server.log.info(`API Server listening on ${PORT}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();