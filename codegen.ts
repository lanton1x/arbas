import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  overwrite: true,
  schema: 'lib/graphql/schema/typeDefs.ts',
  documents: 'lib/graphql/**/*.ts, app/**/*.ts, app/**/*.tsx',
  generates: {
    'lib/graphql/types/types.ts': {
      preset: 'client',
      plugins: [],
    },
    './graphql.schema.json': {
      plugins: ['introspection'],
    },
  },
};

export default config;
