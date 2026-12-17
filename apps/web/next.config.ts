import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@homebudget/shared'],
  poweredByHeader: false,
}

export default nextConfig
