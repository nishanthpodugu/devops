require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const taskRoutes = require('./routes/tasks');

const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('Health check database error:', err.message);
    res.status(503).json({ status: 'db-down', database: 'disconnected' });
  }
});

app.use('/api/tasks', taskRoutes);
app.use((err, req, res, next) => {
  console.error('API error:', err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = Number(process.env.PORT || 5000);
async function start() {
  try {
    await db.query('SELECT 1');
    await db.execute(`
      CREATE TABLE IF NOT EXISTS tasks (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        completed TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
          ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    const server = app.listen(PORT, '0.0.0.0', () => console.log(`Backend listening on port ${PORT}`));
    const shutdown = (signal) => {
      console.log(`${signal} received; shutting down`);
      server.close(async () => { await db.end(); process.exit(0); });
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Backend startup failed:', err.message);
    await db.end().catch(() => {});
    process.exit(1);
  }
}
start();
