import { drizzle } from 'drizzle-orm/d1';
import type { D1Database } from '@cloudflare/workers-types';
import type { H3Event } from 'h3';
import * as schema from '#shared/database/schema';

/**
 * 从请求上下文中提取 Cloudflare D1 绑定并返回 Drizzle 实例。
 * 这是所有服务端接口访问数据库的统一入口。
 */
export const useDb = (event: H3Event) => {
  // Cloudflare Workers 注入 DB 绑定；本地由 Wrangler/Miniflare 提供。
  const dbBinding = event.context.cloudflare?.env?.DB as D1Database | undefined;

  if (!dbBinding) {
    throw new Error('Database binding (DB) not found. Ensure Wrangler is configured.');
  }
  
  return drizzle(dbBinding, { schema });
};
