import type { NextConfig } from "next";

/* Every page depends on who is signed in, so there is nothing to prerender: Cache Components stays off. */
const nextConfig: NextConfig = {};

export default nextConfig;
