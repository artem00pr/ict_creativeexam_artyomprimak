const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'lms',
  password: '55439201',
  port: 5432,
});

module.exports = pool;
