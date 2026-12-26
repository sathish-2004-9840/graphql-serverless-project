import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import pool from "./db";
import {
  ApolloServerPluginLandingPageLocalDefault,
} from "@apollo/server/plugin/landingPage/default";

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

const resolvers = {
  Query: {
    users: async () => {
      const result = await pool.query(
        "SELECT id, name, email, role FROM users ORDER BY id"
      );
      return result.rows;
    },

    user: async (_: unknown, args: { id: string }) => {
      const result = await pool.query(
        "SELECT id, name, email, role FROM users WHERE id = $1",
        [args.id]
      );
      return result.rows[0] ?? null;
    },
  },

  Mutation: {
    createUser: async (
      _: unknown,
      args: { name: string; email: string; role: string }
    ) => {
      const result = await pool.query(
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
      const result = await pool.query(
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
      const result = await pool.query(
        "DELETE FROM users WHERE id = $1 RETURNING id",
        [args.id]
      );

      return (result.rowCount ?? 0) > 0;
    },
  },
};

async function startServer() {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    plugins: [
      ApolloServerPluginLandingPageLocalDefault({
        embed: true,
      }),
    ],
  });

  const port = Number(process.env.PORT) || 4000;

  const { url } = await startStandaloneServer(server, {
    listen: { port, host: "0.0.0.0" },
  });

  console.log(`GraphQL Server ready at ${url}`);
}

startServer();
