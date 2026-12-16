import type {NextConfig} from "next";
import {resolve} from "node:path";
const config:NextConfig={turbopack:{root:resolve(process.cwd())},async headers(){return [{source:"/:path*",headers:[{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"DENY"}]}];}};
export default config;
