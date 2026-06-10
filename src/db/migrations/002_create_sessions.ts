import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('sessions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('game_id').notNullable();
    table.enum('platform_id', ['steam', 'epic', 'battlenet']).notNullable();
    table.string('instance_id');
    table.string('instance_ip');
    table.timestamp('started_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('ended_at');
    table.integer('duration_minutes');
    table.enum('status', ['active', 'terminated', 'error']).notNullable().defaultTo('active');
    table.timestamps(true, true);
    table.index(['user_id', 'status']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('sessions');
}
