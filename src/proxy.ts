import {NextRequest,NextResponse} from "next/server";
export function proxy(request:NextRequest) {
 const path=request.nextUrl.pathname;
 const isPublic=path==="/login"||path.startsWith("/apply/")||path==="/manifest.webmanifest"||path==="/sw.js"||path==="/offline.html"||path.startsWith("/icons/");
 const hasCookie=request.cookies.has("kng_owner_session");
 if(!isPublic&&!hasCookie)return NextResponse.redirect(new URL("/login",request.url));
 if(path==="/login"&&hasCookie)return NextResponse.redirect(new URL("/dashboard",request.url));
 const response=NextResponse.next();
 response.headers.set("X-Frame-Options","DENY");
 response.headers.set("X-Content-Type-Options","nosniff");
 response.headers.set("Referrer-Policy","strict-origin-when-cross-origin");
 response.headers.set("Permissions-Policy","camera=(self), microphone=(), geolocation=()");
 if(process.env.NODE_ENV==="production")response.headers.set("Strict-Transport-Security","max-age=63072000; includeSubDomains; preload");
 return response;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico).*)"]};
