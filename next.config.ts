import type {NextConfig} from "next";
const nextConfig:NextConfig={
 poweredByHeader:false,
 outputFileTracingIncludes:{
  "/*":["./node_modules/.prisma/client/query_compiler_bg.wasm"],
 },
 serverExternalPackages:["@prisma/adapter-libsql","@libsql/client","libsql"],
 experimental:{serverActions:{bodySizeLimit:"8mb"}},
};
export default nextConfig;

