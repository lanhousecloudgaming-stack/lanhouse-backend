"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.initDatabase = initDatabase;
const knex_1 = __importDefault(require("knex"));
const config_1 = require("../config");
exports.db = (0, knex_1.default)({
    client: 'pg',
    connection: config_1.config.DATABASE_URL,
    pool: { min: 2, max: 10 },
});
async function initDatabase() {
    try {
        await exports.db.raw('SELECT 1');
        console.log('✓ Database connected');
    }
    catch (error) {
        console.error('✗ Database connection failed:', error);
        throw error;
    }
}
