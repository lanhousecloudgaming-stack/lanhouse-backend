"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const config_1 = require("./config");
const connection_1 = require("./db/connection");
const client_1 = require("./redis/client");
const auth_1 = require("./middleware/auth");
const auth_2 = require("./routes/auth");
const session_1 = require("./routes/session");
const session_manager_1 = require("./services/session-manager");
const connection_2 = require("./db/connection");
const client_2 = require("./redis/client");
async function start() {
    const app = (0, fastify_1.default)({ logger: true });
    try {
        // Register CORS
        await app.register(require('@fastify/cors'));
        await (0, auth_1.registerAuth)(app);
        await (0, connection_1.initDatabase)();
        await (0, client_1.initRedis)();
        await (0, auth_2.registerAuthRoutes)(app, connection_2.db);
        await (0, session_1.registerSessionRoutes)(app);
        app.get('/health', async () => ({ status: 'ok' }));
        // Background cleanup a cada minuto
        setInterval(async () => {
            const mgr = new session_manager_1.SessionManager(connection_2.db, client_2.redisClient);
            await mgr.cleanupInactive().catch(console.error);
        }, 60 * 1000);
        await app.listen({ port: config_1.config.PORT, host: '0.0.0.0' });
        console.log(`✓ Server running on port ${config_1.config.PORT}`);
    }
    catch (error) {
        console.error('Start failed:', error);
        process.exit(1);
    }
}
start();
