# RBAS Service – Role-Based Access System

A standalone GraphQL service for managing authentication and authorization across multiple applications, now optimized for local development using Drizzle ORM.

## 🚀 Features

- **GraphQL API** with full type safety
- **JWT Authentication** with refresh tokens
- **Role-Based Access Control (RBAC)** with granular permissions
- **Multi-tenant Organizations** with isolated access
- **PostgreSQL** for reliable data storage
- **Drizzle ORM** for schema management and migrations
- **Modular Auth Flow** with 2FA and SuperAdmin bootstrap logic

---

## 🛠️ Quick Start (Local Setup)

### 1. Clone and configure

```bash
git clone <repository>
cd rbas-service
cp .env.example .env.local
```

### Ensure .env.local includes:

```env
DATABASE_URL=postgres://user:password@localhost:5432/rbas_db
SUPERADMIN_EMAIL=admin@example.com
SUPERADMIN_PASSWORD=securepassword
```

### 2. Start PostgreSQL manually

Ensure your local PostgreSQL instance is running and accessible via DATABASE_URL.

### 3. Run Drizzle migrations

```bash
npm run migrate
npm run generate
```

- `migrate`: applies schema changes
- `generate`: regenerates types from schema

---

### 4. Seed permissions and roles

```bash
npm run db:seed-sql
```

This runs `scripts/seed-permissions.sql` to populate default RBAS permissions and system roles.

---

### 5. Seed SuperAdmin user

```bash
npm run db:seed-superadmin
```

This creates a SuperAdmin user using credentials from `.env.local` and assigns the system role.

---

### 6. Launch the app

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to access the UI.

---

## 🔐 Authentication Scenarios

The login flow enforces SuperAdmin bootstrap logic:

- If no users exist and credentials ≠ `.env`: access denied
- If no users exist and credentials = `.env`: prompt to run seed script
- If users exist and credentials ≠ `.env`: access denied
- If credentials = `.env` and SuperAdmin exists: enforce 2FA and allow login
- If credentials = `.env` but SuperAdmin mismatch: reassign roles and enforce 2FA

---

## 🧪 API Usage

### Register

```graphql
mutation Register {
  register(
    input: {
      email: "admin@example.com"
      password: "securepassword"
      firstName: "Admin"
      lastName: "User"
    }
  ) {
    token
    refreshToken
    user {
      id
      email
    }
  }
}
```

### Login

```graphql
mutation Login {
  login(input: { email: "admin@example.com", password: "securepassword" }) {
    token
    refreshToken
    user {
      id
      email
    }
  }
}
```

## 🔍 GraphQL Schema Introspection

You can explore the full GraphQL schema using introspection tools or the built-in playground.

### Access the Playground

```bash
npm run dev
```

Then visit:

[http://localhost:3000/graphql](http://localhost:3000/graphql)

### Example Introspection Query

```graphql
{
  __schema {
    types {
      name
      kind
      fields {
        name
        type {
          name
          kind
        }
      }
    }
  }
}
```

This query returns all types, fields, and their relationships—useful for debugging or generating client types.

### Test Query: Validate Seeding

Use this query in GraphiQL to confirm that roles, permissions, and users were seeded correctly:

```graphql
query TestSeeding {
  roles {
    id
    name
    description
    isSystemRole
  }

  permissions {
    id
    resource
    action
    scope
    description
  }

  users {
    id
    email
    isSuperAdmin
    isActive
  }

  roleMembers {
    roleId
    organizationMemberId
  }
}
```

✅ What to Look For

• roles should include:
⁠◦ "SuperAdmin" with isSystemRole: true
⁠◦ "Admin" with isSystemRole: true
• permissions should include:
⁠◦ Actions like create, read, update, delete across users, roles, organization, profile
• users should include:
⁠◦ Your SuperAdmin user with email matching .env.local
⁠◦ isSuperAdmin: true, isActive: true
• roleMembers should include:
⁠◦ A record linking the SuperAdmin user to the SuperAdmin role

### Other GraphQL Recommended Tools

- [GraphQL Voyager](https://github.com/APIs-guru/graphql-voyager): Visualize your schema as an interactive graph
- [Altair GraphQL Client](https://altairgraphql.dev/): Desktop client for testing queries and mutations
- [GraphQL Code Generator](https://www.graphql-code-generator.com/): Generate TypeScript types and hooks from schema

---

## For a full initialization prior to testing the app:

### 🔹 1. Reset and initialize the database

```bash
npm run db:seed
```

This runs:

- `db-reset`: drops and recreates `rbas_db`
- `db:generate`: generates Drizzle schema artifacts
- `db:push`: pushes schema to the database
- `db:seed-sql`: seeds permissions and system roles
- `db:seed-superadmin`: creates and assigns SuperAdmin user

✅ Confirm:

- No errors in terminal
- `permissions`, `roles`, `users`, and `roleMembers` tables are populated
- SuperAdmin user exists with correct email and role

---
