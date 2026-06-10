"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisClient = void 0;
exports.initRedis = initRedis;
exports.cacheSession = cacheSession;
exports.getCachedSession = getCachedSession;
exports.deleteSession = deleteSession;
const redis_1 = require("redis");
const config_1 = require("../config");
const client = (0, redis_1.createClient)({ url: config_1.config.REDIS_URL });
exports.redisClient = client;
client.on('error', (err) => console.error('Redis Error', err));
client.on('connect', () => console.log('✓ Redis connected'));
async function initRedis() {
    await client.connect();
}
async function cacheSession(sessionId, session) {
    await client.setEx(`session:${sessionId}`, 3600, JSON.stringify(session));
}
async function getCachedSession(sessionId) {
    const data = await client.get(`session:${sessionId}`);
    return data ? JSON.parse(data) : null;
}
async function deleteSession(sessionId) {
    await client.del(`session:${sessionId}`);
}
