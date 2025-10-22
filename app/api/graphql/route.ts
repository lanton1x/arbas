import { createYoga } from 'graphql-yoga';
import { schema } from '../../../lib/graphql/schema';
import { createContext } from '../../../lib/graphql/context';
import type { Context } from '../../../lib/graphql/context';
import type { YogaServerInstance } from 'graphql-yoga';
import type { NextRequest } from 'next/server';

let yoga:
  | YogaServerInstance<Context, object>
  | { handleRequest: (req: Request, ctx: Context) => Promise<Response> };

try {
  // Create the Yoga server
  yoga = createYoga<Context>({
    schema,
    graphqlEndpoint: '/api/graphql',
    landingPage: true,
    context: async ({ request }) => {
      return await createContext({
        request,
        res: undefined, // Optional: remove if unused in your context
      });
    },
  });
} catch (error) {
  console.error('Error setting up GraphQL Yoga server:', error);
  yoga = {
    handleRequest: async (_req: Request, _ctx: Context) =>
      new Response(
        `GraphQL server failed to initialize; _req: ${_req} _ctx: ${_ctx}`,
        { status: 500 }
      ),
  };
}

// Export handlers for GET and POST requests
export async function GET(req: NextRequest) {
  return yoga.handleRequest(req, {} as Context);
}

export async function POST(req: Request) {
  return yoga.handleRequest(req, {} as Context);
}
