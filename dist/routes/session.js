"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSessionRoutes = registerSessionRoutes;
const session_manager_1 = require("../services/session-manager");
const connection_1 = require("../db/connection");
const client_1 = require("../redis/client");
const manager = new session_manager_1.SessionManager(connection_1.db, client_1.redisClient);
async function registerSessionRoutes(app) {
    app.post('/session/start', { onRequest: [app.authenticate] }, async (req, reply) => {
        try {
            const body = req.body;
            const session = await manager.createSession({
                userId: req.user?.sub,
                gameId: body.gameId,
                platformId: body.platformId,
                tier: body.tier,
            });
            reply.code(201).send({
                sessionId: session.id,
                status: session.status,
                estimatedWaitSeconds: 300,
            });
        }
        catch (error) {
            console.error('Failed to create session:', error);
            reply.code(500).send({ error: 'Failed to create session' });
        }
    });
    app.get('/session/:sessionId', { onRequest: [app.authenticate] }, async (req, reply) => {
        try {
            const params = req.params;
            const session = await manager.getSession(params.sessionId);
            if (!session) {
                return reply.code(404).send({ error: 'Session not found' });
            }
            reply.send({
                sessionId: session.id,
                status: session.status,
                sunshineIp: session.instance_ip,
                sunshinePort: 47989,
                gameName: session.game_id,
                platformId: session.platform_id,
            });
        }
        catch (error) {
            console.error('Failed to get session:', error);
            reply.code(500).send({ error: 'Failed to get session' });
        }
    });
    app.post('/session/:sessionId/activity', { onRequest: [app.authenticate] }, async (req, reply) => {
        try {
            const params = req.params;
            await manager.recordActivity(params.sessionId);
            reply.send({ ok: true });
        }
        catch (error) {
            console.error('Failed to record activity:', error);
            reply.code(500).send({ error: 'Failed to record activity' });
        }
    });
    app.post('/session/:sessionId/end', { onRequest: [app.authenticate] }, async (req, reply) => {
        try {
            const params = req.params;
            await manager.endSession(params.sessionId);
            reply.send({ ok: true });
        }
        catch (error) {
            console.error('Failed to end session:', error);
            reply.code(500).send({ error: 'Failed to end session' });
        }
    });
}
