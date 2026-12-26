
import { ApolloServer } from "@apollo/server";
import {
  startServerAndCreateLambdaHandler,
  handlers,
} from "@as-integrations/aws-lambda";

import { Pool } from "pg";

import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from "@aws-sdk/client-secrets-manager";

// AWS Secrets Manager client
const secretsClient = new SecretsManagerClient({
  region: process.env.AWS_REGION || "ap-south-1",
});

let pool: Pool | null = null;

// Database connection
async function getDatabasePool(): Promise<Pool> {
  if (pool) {
    return pool;
  }

  const secretResponse = await secretsClient.send(
    new GetSecretValueCommand({
      SecretId: process.env.DB_SECRET_ARN,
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
    max: 2,
    ssl: {
      rejectUnauthorized: true,
    },
  });

  return pool;
}

// GraphQL Schema
const typeDefs = `
  type User {
    id: ID!
    name: String!
    email: String!
    role: String!
  }

  type Query {
    users: [User!]!
    user(id: ID!): User
  }

  type Mutation {
  createUser(name: String!, email: String!, role: String!): User!
  updateUser(id: ID!, name: String!, email: String!, role: String!): User!
  deleteUser(id: ID!): Boolean!
}
`;

// GraphQL Resolvers
const resolvers = {
  Query: {
    users: async () => {
      const db = await getDatabasePool();

      const result = await db.query(
        "SELECT id, name, email, role FROM users ORDER BY id"
      );

      return result.rows;
    },

    user: async (_: unknown, args: { id: string }) => {
      const db = await getDatabasePool();

      const result = await db.query(
        "SELECT id, name, email, role FROM users WHERE id = $1",
        [args.id]
      );

      return result.rows[0] ?? null;
    },
  },

  Mutation: {
    createUser: async (
      _: unknown,
      args: {
        name: string;
        email: string;
        role: string;
      }
    ) => {
      const db = await getDatabasePool();

      const result = await db.query(
        `INSERT INTO users (name, email, role)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, role`,
        [args.name, args.email, args.role]
      );

      return result.rows[0];
    },
    updateUser: async (
  _: unknown,
  args: {
    id: string;
    name: string;
    email: string;
    role: string;
  }
) => {
  const db = await getDatabasePool();

  const result = await db.query(
    `UPDATE users
     SET name = $2, email = $3, role = $4
     WHERE id = $1
     RETURNING id, name, email, role`,
    [args.id, args.name, args.email, args.role]
  );

  if (result.rows.length === 0) {
    throw new Error("User not found");
  }

  return result.rows[0];
},
    deleteUser: async (_: unknown, args: { id: string }) => {
      const db = await getDatabasePool();

      const result = await db.query(
        "DELETE FROM users WHERE id = $1 RETURNING id",
        [args.id]
      );

      return (result.rowCount ?? 0) > 0;
    },
  },
};

// Apollo GraphQL Server
const server = new ApolloServer({
  typeDefs,
  resolvers,
});

// AWS Lambda Handler
export const handler = startServerAndCreateLambdaHandler(
  server,
  handlers.createAPIGatewayProxyEventV2RequestHandler()
);
