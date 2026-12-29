process.env.PGLITE_MEMORY = "1";
process.env.CURSOR_APP_ID = "test-app";
process.env.CURSOR_APP_IDENTITY_ISSUER = "https://example.invalid/identity";
delete process.env.DATABASE_URL;
