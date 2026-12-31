import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { connectDB } from './config/db.js';
import leadRoutes from './routes/leadRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.length === 0) {
                return callback(null, true);
            }
            const normalized = origin.replace(/\/+$/, '');
            if (allowedOrigins.includes(normalized)) {
                return callback(null, true);
            }
            return callback(new Error('Not allowed by CORS'));
        },
    })
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'fuatilia-api' });
});

app.use('/api/leads', leadRoutes);

app.use((err, _req, res, _next) => {
    console.error(err);
    if (err.message === 'Not allowed by CORS') {
        return res.status(403).json({ message: err.message });
    }
    return res.status(err.status || 500).json({
        message: err.message || 'Internal server error.',
    });
});

async function start() {
    await connectDB(process.env.MONGO_URI);
    app.listen(PORT, () => {
        console.log(`Fuatilia API listening on port ${PORT}`);
    });
}

start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});