import { drizzle } from 'drizzle-orm/d1';
import type { D1Database } from '@cloudflare/workers-types';
import type { H3Event } from 'h3';
import * as schema from '#shared/database/schema';
import { INITIAL_SCHEMA_SQL } from '#shared/database/bootstrap';

let schemaReady: Promise<void> | undefined;

const getD1Binding = (event: H3Event) => {
  const dbBinding = event.context.cloudflare?.env?.DB as D1Database | undefined;
  if (!dbBinding) {
    throw new Error('D1 binding DB not found. Add a D1 binding named DB in the Cloudflare dashboard.');
  }
  return dbBinding;
};

/**
 * 幂等初始化 D1 表结构。
 * 同一 Worker 实例只执行一次；失败时清除缓存，让后续请求可以重试。
 */
export const ensureDatabaseSchema = async (event: H3Event) => {
  const dbBinding = getD1Binding(event);
  if (!schemaReady) {
    const statements = INITIAL_SCHEMA_SQL
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean)
      .map((statement) => dbBinding.prepare(statement));
    schemaReady = dbBinding.batch(statements)
      .then(() => undefined)
      .catch((error) => {
        schemaReady = undefined;
        throw error;
      });
  }
  await schemaReady;
};

/**
 * 从请求上下文中提取 Cloudflare D1 绑定并返回 Drizzle 实例。
 */
export const useDb = (event: H3Event) => drizzle(getD1Binding(event), { schema });
