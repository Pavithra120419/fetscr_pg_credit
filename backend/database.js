// backend/database.js
import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL, // e.g. postgres://user:pass@localhost:5432/mydb
});

// ✅ Test connection
export async function initDB() {
  try {
    await pool.query("SELECT NOW()");
    console.log("✅ PostgreSQL Connected");
  } catch (err) {
    console.error("❌ PostgreSQL connection error:", err.message);
    process.exit(1);
  }
}

// ----------------- User Queries -----------------
export const User = {
  async findOneByEmail(email) {
    const res = await pool.query("SELECT * FROM users WHERE email = $1 LIMIT 1", [email]);
    return res.rows[0];
  },

  async findById(id) {
    const res = await pool.query("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
    return res.rows[0];
  },

  async create({ name, email, password, picture, provider, plan_type, allowed_queries, results_per_query }) {
    const res = await pool.query(
      `INSERT INTO users (name, email, password, picture, provider, plan_type, allowed_queries, results_per_query, queries_used) 
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0) RETURNING *`,
      [name, email, password, picture, provider, plan_type, allowed_queries, results_per_query]
    );
    return res.rows[0];
  },

  async updatePlan(id, { plan_type, allowed_queries, results_per_query }) {
    await pool.query(
      `UPDATE users SET plan_type=$2, allowed_queries=$3, results_per_query=$4, queries_used=0 WHERE id=$1`,
      [id, plan_type, allowed_queries, results_per_query]
    );
  },

  async updatePassword(email, hashedPassword) {
    await pool.query(`UPDATE users SET password=$2 WHERE email=$1`, [email, hashedPassword]);
  },

  async incrementQueriesUsed(id) {
    await pool.query(`UPDATE users SET queries_used = queries_used + 1 WHERE id=$1`, [id]);
  },

  async resetQueries(id) {
    await pool.query(`UPDATE users SET queries_used = 0 WHERE id=$1`, [id]);
  },
};

// ----------------- Payments -----------------
export const Payment = {
  async create({ user_id, plan, amount, platform, upiId, queries, results_per_query }) {
    await pool.query(
      `INSERT INTO payments (user_id, plan, amount, platform, upiId, queries, results_per_query) 
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [user_id, plan, amount, platform, upiId, queries, results_per_query]
    );
  },
};

// ----------------- Scraped Queries -----------------
export const ScrapedQuery = {
  async create({ user_id, query, result_count }) {
    await pool.query(
      `INSERT INTO scraped_queries (user_id, query, result_count) VALUES ($1,$2,$3)`,
      [user_id, query, result_count]
    );
  },

  async findByUser(user_id) {
    const res = await pool.query(
      `SELECT * FROM scraped_queries WHERE user_id=$1 ORDER BY timestamp DESC`,
      [user_id]
    );
    return res.rows;
  },
};

export default pool;
