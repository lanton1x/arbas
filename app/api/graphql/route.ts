import { createYoga } from 'graphql-yoga';
import { schema } from '../../../lib/graphql/schema';
import { createContext } from '../../../lib/graphql/context';
import type { Context } from '../../../lib/graphql/context';

let yoga: ReturnType<typeof createYoga<Context>>;

try {
  // Create the Yoga server
  yoga = createYoga({
    schema,
    graphqlEndpoint: '/api/graphql',
    landingPage: true,
    context: async (initialContext) => {
      return await createContext({
        request: initialContext.request,
        res: {} as any, // Optional: remove if unused in your context
      });
    },
  });

  // Export handlers
  const GET = async (req: Request, ctx: any) => yoga.handleRequest(req, ctx);
  const POST = async (req: Request, ctx: any) => yoga.handleRequest(req, ctx);
} catch (error) {
  console.error('Error setting up GraphQL Yoga server:', error);
  yoga = {
    handleRequest: async () =>
      new Response('GraphQL server failed to initialize', { status: 500 }),
  } as any;
}

//export { yoga as GET, yoga as POST };
export const GET = async (req: Request, ctx: any) =>
  yoga.handleRequest(req, ctx);
export const POST = async (req: Request, ctx: any) =>
  yoga.handleRequest(req, ctx);
