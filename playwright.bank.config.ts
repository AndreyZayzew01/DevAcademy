import { defineConfig } from '@playwright/test'
export default defineConfig({testDir:'./server/api-tests',workers:1,reporter:'list',use:{baseURL:'http://127.0.0.1:5173'},webServer:[{command:'npm run dev -- --port 5173',url:'http://127.0.0.1:5173',reuseExistingServer:!process.env.CI},{command:'node server/test-start.ts',url:'http://127.0.0.1:4010/health',reuseExistingServer:false}]})
