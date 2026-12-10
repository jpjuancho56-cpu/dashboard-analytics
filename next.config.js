/** @type {import('next').NextConfig} */
module.exports = {
  // Incluye los CSV en el despliegue de Vercel (se leen con fs en tiempo de ejecución).
  experimental: { outputFileTracingIncludes: { "/": ["./data/**/*"] } },
};
