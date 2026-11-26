import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // 로컬 개발용 PGlite는 번들하지 않고 node_modules에서 직접 불러온다.
  serverExternalPackages: ['@electric-sql/pglite'],
  experimental: {
    // 관리자 이미지 업로드(최대 4MB)를 서버 액션으로 받기 위해 늘린다.
    serverActions: { bodySizeLimit: '4.5mb' },
  },
  images: { unoptimized: true },
};

export default nextConfig;
