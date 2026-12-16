import {defineConfig} from "@playwright/test";
const deployed=process.env.REPORTIT_TEST_URL;
export default defineConfig({testDir:"tests/browser",use:{baseURL:deployed??"http://localhost:3166"},webServer:deployed?undefined:{command:"node node_modules/next/dist/bin/next start -p 3166",url:"http://localhost:3166",env:{DEMO_MODE:"true"},timeout:30000},workers:1});
