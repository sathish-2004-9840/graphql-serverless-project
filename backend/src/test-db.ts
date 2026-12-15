import pool from "./db";

async function testConnection() {
  try {
    const result = await pool.query("SELECT NOW()");

    console.log("PostgreSQL Connection Successful!");
    console.log("Database Time:", result.rows[0].now);
  } catch (error) {
    console.error("Database Connection Failed:", error);
  } finally {
    await pool.end();
  }
}

testConnection();