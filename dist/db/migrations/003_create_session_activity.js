"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
async function up(knex) {
    return knex.schema.createTable('session_activity', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.uuid('session_id').notNullable().references('id').inTable('sessions').onDelete('CASCADE');
        table.timestamp('last_activity_at').notNullable().defaultTo(knex.fn.now());
        table.timestamps(true, true);
        table.unique('session_id');
    });
}
async function down(knex) {
    return knex.schema.dropTableIfExists('session_activity');
}
