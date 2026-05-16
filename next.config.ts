import type { NextConfig } from "next"

const config: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { hostname: 'via.placeholder.com' },
      { hostname: 'ui-avatars.com' },
      { hostname: 'images.unsplash.com' },
    ],
  },
}

export default config
