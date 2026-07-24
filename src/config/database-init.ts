import { Client } from 'pg';

export async function ensureDatabaseExists() {
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '5432', 10);
  const user = process.env.DB_USER || 'postgres';
  const password = process.env.DB_PASSWORD || 'root';
  const dbName = process.env.DB_NAME || 'hospital-management';

  const client = new Client({
    host,
    port,
    user,
    password,
    database: 'postgres', // Connect to default postgres DB first
  });

  try {
    await client.connect();
    const res = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName],
    );

    if (res.rowCount === 0) {
      console.log(`🔨 Database "${dbName}" does not exist. Creating database...`);
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`✅ Database "${dbName}" created successfully!`);
    } else {
      console.log(`✅ Database "${dbName}" exists and is ready.`);
    }
  } catch (error) {
    console.warn(
      `⚠️ Could not connect to PostgreSQL default database: ${error.message}`,
    );
  } finally {
    await client.end().catch(() => {});
  }
}
