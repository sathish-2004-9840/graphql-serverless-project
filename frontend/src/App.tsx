import { useState } from "react";
import { gql } from "@apollo/client";
import { useQuery, useMutation } from "@apollo/client/react";
import "./App.css";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

const GET_USERS = gql`
  query GetUsers {
    users {
      id
      name
      email
      role
    }
  }
`;

const CREATE_USER = gql`
  mutation CreateUser($name: String!, $email: String!, $role: String!) {
    createUser(name: $name, email: $email, role: $role) {
      id
      name
      email
      role
    }
  }
`;

const DELETE_USER = gql`
  mutation DeleteUser($id: ID!) {
    deleteUser(id: $id)
  }
`;

function App() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");

  const { data, loading, error, refetch } = useQuery<{ users: User[] }>(
    GET_USERS
  );

  const [createUser] = useMutation(CREATE_USER);
  const [deleteUser] = useMutation(DELETE_USER);

  const users = data?.users ?? [];

  const addUser = async () => {
    if (!name.trim() || !email.trim() || !role.trim()) {
      alert("Please fill all fields");
      return;
    }

    try {
      await createUser({
        variables: { name, email, role },
      });

      setName("");
      setEmail("");
      setRole("");
      await refetch();
    } catch (err) {
      console.error(err);
      alert("Unable to create user");
    }
  };

  const removeUser = async (id: string) => {
    try {
      await deleteUser({
        variables: { id },
      });

      await refetch();
    } catch (err) {
      console.error(err);
      alert("Unable to delete user");
    }
  };

  if (loading) return <h2>Loading users...</h2>;

  if (error) return <h2>GraphQL Error: {error.message}</h2>;

  return (
    <div className="container">
      <h1>User Management System</h1>
      <p>GraphQL-Based Serverless Application</p>

      <div className="form">
        <h2>Add New User</h2>

        <input
          type="text"
          placeholder="Enter Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <input
          type="email"
          placeholder="Enter Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="text"
          placeholder="Enter Role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />

        <button onClick={addUser}>Add User</button>
      </div>

      <div className="users">
        <h2>Users List</h2>

        {users.length === 0 ? (
          <p>No users available.</p>
        ) : (
          users.map((user) => (
            <div className="user-card" key={user.id}>
              <h3>{user.name}</h3>
              <p>Email: {user.email}</p>
              <p>Role: {user.role}</p>
              <button onClick={() => removeUser(user.id)}>
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;