export default {
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          (process.env.API_ORIGIN || "http://localhost:8101") +
          "/customers/v1/:path*",
      },
    ];
  },
};
