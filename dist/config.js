"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.config = {
    PORT: parseInt(process.env.PORT || '3000', 10),
    NODE_ENV: process.env.NODE_ENV || 'development',
    DATABASE_URL: process.env.DATABASE_URL || '',
    REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
    AWS_REGION: process.env.AWS_REGION || 'sa-east-1',
    INSTANCE_TYPE_PRO: process.env.INSTANCE_TYPE_PRO || 'g4dn.xlarge',
    INSTANCE_TYPE_ULTRA: process.env.INSTANCE_TYPE_ULTRA || 'g5.xlarge',
    AMI_ID: process.env.AMI_ID || '',
    JWT_SECRET: process.env.JWT_SECRET || 'dev-key',
    STEAM_API_KEY: process.env.STEAM_API_KEY || '',
};
