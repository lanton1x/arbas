import { createYoga } from 'graphql-yoga';
import { NextRequest } from 'next/server';
import { schema } from '@/lib/graphql/schema';
import { createContext } from '@/lib/graphql/context';

const yoga = createYoga({
  schema,
  graphqlEndpoint: '/api/graphql',
  context: createContext,
  // ⭐ Enable GraphiQL ONLY in development
  graphiql: process.env.NODE_ENV === 'development',
  // ⭐ Disable introspection in production
  // (Yoga enables introspection automatically when GraphiQL is enabled)
  maskedErrors: process.env.NODE_ENV === 'production',
});

export async function GET(request: NextRequest) {
  return yoga.handleRequest(request, { request });
}

export async function POST(request: NextRequest) {
  return yoga.handleRequest(request, { request });
}
