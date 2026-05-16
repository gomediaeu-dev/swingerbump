import type { NextConfig } from "next"

const config: NextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    remotePatterns: [
      { hostname: 'via.placeholder.com' },
      { hostname: 'ui-avatars.com' },
      { hostname: 'images.unsplash.com' },
    ],
  },
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  },
}

export default config
