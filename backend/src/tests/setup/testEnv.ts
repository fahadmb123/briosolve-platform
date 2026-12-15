process.env.NODE_ENV = "test";
process.env.PORT = "5001";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/briosolve_test";
process.env.JWT_ACCESS_SECRET = "test-access-secret-key";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key";
process.env.JWT_SECRET = "test-jwt-secret-key";
process.env.REDIS_URL = "redis://localhost:6379";
