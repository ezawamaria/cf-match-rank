import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { INITIAL_SCHEMA_SQL } from '#shared/database/bootstrap';

describe('D1 bootstrap schema', () => {
  it('运行时初始化 SQL 与迁移文件保持一致', () => {
    const migration = readFileSync(new URL('../../migrations/0001_initial_schema.sql', import.meta.url), 'utf8');
    const withoutComments = (value: string) => value
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n')
      .replaceAll('`', '')
      .replaceAll('"', '')
      .trim();

    expect(withoutComments(INITIAL_SCHEMA_SQL)).toBe(withoutComments(migration));
  });
});
