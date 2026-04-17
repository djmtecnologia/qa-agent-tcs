/**
 * API Health Check
 * Verifica status do sistema e conexões
 */

import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const health = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      services: {
        api: 'online',
        database: process.env.DATABASE_URL ? 'configured' : 'not configured',
        oracle: process.env.JEDI_DB_HOST ? 'configured' : 'not configured'
      }
    };

    res.status(200).json(health);
  } catch (error) {
    res.status(500).json({ 
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
