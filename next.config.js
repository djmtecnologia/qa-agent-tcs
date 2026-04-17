/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  
  // Configurações para produção
  output: 'standalone',
  
  // Variáveis de ambiente públicas
  env: {
    APP_NAME: 'QA Agent TCS',
    APP_VERSION: '1.0.0',
  },

  // Otimizações
  compress: true,
  
  // Headers de segurança
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          }
        ]
      }
    ];
  },

  // Rewrites para API routes
  async rewrites() {
    return [
      {
        source: '/api/sync/:path*',
        destination: '/api/devops/shadow-sync/:path*'
      },
      {
        source: '/api/validate/:path*',
        destination: '/api/devops/build-validator/:path*'
      },
      {
        source: '/api/sequence/:path*',
        destination: '/api/devops/oracle-sequencer/:path*'
      }
    ];
  }
};

module.exports = nextConfig;
