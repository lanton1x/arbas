# RBAS Service - Role-Based Access System

A standalone, containerized GraphQL service for managing authentication and authorization across multiple applications.

## Features

- **GraphQL API** with full type safety
- **JWT Authentication** with refresh tokens
- **Role-Based Access Control (RBAC)** with granular permissions
- **Multi-tenant Organizations** with isolated access
- **PostgreSQL** for reliable data storage
- **Redis** for session management and caching
- **Docker** containerization for easy deployment

## Quick Start

1. **Clone and setup:**
   \`\`\`bash
   git clone <repository>
   cd rbas-service
   cp .env.example .env
   \`\`\`

2. **Start with Docker:**
   \`\`\`bash
   npm run docker:up
   \`\`\`

3. **Run database migrations:**
   \`\`\`bash
   npm run migrate
   npm run generate
   \`\`\`

4. **Seed permissions:**
   \`\`\`bash

   # Execute the SQL script in your database

   \`\`\`

5. **Access GraphQL Playground:**
   Open http://localhost:4000/graphql

## API Usage

### Authentication

```graphql
mutation Register {
  register(
    input: {
      email: "admin@example.com"
      username: "admin"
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
      username
    }
  }
}

mutation Login {
  login(input: { email: "admin@example.com", password: "securepassword" }) {
    token
    refreshToken
    user {
      id
      email
      username
    }
  }
}
```
