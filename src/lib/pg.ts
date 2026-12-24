import { Pool, type PoolClient, type QueryResultRow } from 'pg';

let pool: Pool | null = null;
export function postgres() {
  if (!pool) {
    if (!process.env.IDEA_HUNT_DATABASE_URL) throw new Error('Idea Hunt Postgres URL required');
    pool = new Pool({connectionString: process.env.IDEA_HUNT_DATABASE_URL, max: 8,
      options: '-c search_path=ideahunt,pg_catalog -c timezone=UTC', statement_timeout: 10000});
  }
  return pool;
}

export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await postgres().connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

export function pgStatement(template: string) {
  let index = 0;
  // These are the static application templates. All input values are separate bindings.
  const sql = template.replace(/\?/g, () => '$' + ++index)
    .replace(/datetime\('now', '-(1 day|7 days|30 days)'\)/g,
      (_, interval) => "to_char(now() AT TIME ZONE 'UTC' - interval '" + interval + "', 'YYYY-MM-DD HH24:MI:SS')")
    .replace(/datetime\('now'\)/g, "to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS')")
    .replace(/GROUP BY i\.id/g, 'GROUP BY i.id,u.id')
    .replace(/\bLIKE\b/g, 'ILIKE')
    .replace(/\b(username|email) = (\$\d+)/g, 'lower($1) = lower($2)')
    .replace(/COUNT\((DISTINCT [\w.]+|\*)\)/gi, 'COUNT($1)::integer');
  async function rows(params: unknown[]): Promise<QueryResultRow[]> {
    return (await postgres().query(sql, params)).rows;
  }
  return {
    all: (...params: unknown[]) => rows(params),
    get: async (...params: unknown[]) => (await rows(params))[0],
    run: async (...params: unknown[]) => {
      const returning = /^\s*INSERT\b/i.test(sql) ? ' RETURNING id' : '';
      const r = await postgres().query(sql + returning, params);
      return {lastInsertRowid: r.rows[0]?.id as number | undefined, changes: r.rowCount};
    },
  };
}
