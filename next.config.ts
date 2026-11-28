import type {NextConfig} from "next";
const nextConfig:NextConfig={
 poweredByHeader:false,
 serverExternalPackages:["@prisma/adapter-libsql","@libsql/client","libsql"],
 experimental:{serverActions:{bodySizeLimit:"8mb"}},
};
export default nextConfig;

