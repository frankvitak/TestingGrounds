module.exports = {
  apps: [
    {
      name: "car-search-2",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      env: {
        PORT: 3000,
        NODE_ENV: "production",
      },
      instances: 1,
      max_memory_restart: "1G",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      error_file: "/var/www/car-search-2/logs/err.log",
      out_file: "/var/www/car-search-2/logs/out.log",
      merge_logs: true,
      log_file: "/var/www/car-search-2/logs/combined.log",
    },
  ],
};
