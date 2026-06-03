// Default JWT secrets for tests if not provided
process.env['JWT_ACCESS_SECRET'] ??= 'test_access_secret_min_32_chars_long_for_jest';
process.env['JWT_REFRESH_SECRET'] ??= 'test_refresh_secret_min_32_chars_long_for_jest';
process.env['NODE_ENV'] = 'test';
