import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const connStr = process.env.DATABASE_URL || '';
const needsSsl =
  connStr.includes('supabase') ||
  connStr.includes('sslmode=require') ||
  process.env.NODE_ENV === 'production';

export const pool = new Pool({
  connectionString: connStr,
  ssl: needsSsl ? { rejectUnauthorized: false } : false,
});
