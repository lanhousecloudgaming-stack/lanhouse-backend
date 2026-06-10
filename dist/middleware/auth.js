"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerAuth = registerAuth;
const fastify_jwt_1 = __importDefault(require("fastify-jwt"));
const config_1 = require("../config");
async function registerAuth(app) {
    await app.register(fastify_jwt_1.default, { secret: config_1.config.JWT_SECRET });
    app.decorate('authenticate', async (req, reply) => {
        try {
            await req.jwtVerify();
        }
        catch (error) {
            reply.code(401).send({ error: 'Unauthorized' });
        }
    });
}
