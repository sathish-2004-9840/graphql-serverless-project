
import "dotenv/config";
import { Pool } from "pg";
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";

const secretsClient = new SecretsManagerClient({
  region: process.env.AWS_REGION || "ap-south-1",
});

let pool: Pool | null = null;

async function getDatabasePool(): Promise<Pool> {
  if (pool) {
    return pool;
  }

  const secretArn = process.env.DB_SECRET_ARN;

  if (!secretArn) {
    throw new Error("DB_SECRET_ARN environment variable is missing");
  }

  const secretResponse = await secretsClient.send(
    new GetSecretValueCommand({
      SecretId: secretArn,
    })
  );

  if (!secretResponse.SecretString) {
    throw new Error("Database secret value not found");
  }

  const credentials = JSON.parse(secretResponse.SecretString);

  pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME,
    user: credentials.username,
    password: credentials.password,
    max: 5,
    ssl: {
      rejectUnauthorized: false,
    },
  });

  pool.on("connect", () => {
    console.log("PostgreSQL client connected");
  });

  pool.on("error", (error) => {
    console.error("PostgreSQL connection error:", error);
  });

  return pool;
}

const db = {
  query: async (queryText: string, values?: any[]) => {
    const database = await getDatabasePool();
    return database.query(queryText, values);
  },

  end: async () => {
    if (pool) {
      await pool.end();
      pool = null;
    }
  },
};

export default db;
