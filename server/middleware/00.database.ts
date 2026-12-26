import { defineEventHandler } from 'h3';
import { ensureDatabaseSchema } from '~~/server/utils/db';

export default defineEventHandler(async (event) => {
  await ensureDatabaseSchema(event);
});
