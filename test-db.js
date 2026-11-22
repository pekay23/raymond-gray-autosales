require('dotenv').config({ path: '.env.local' });
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;
console.log('Connection string:', connectionString);

const url = new URL(connectionString);
console.log('Host:', url.hostname);
console.log('Port:', url.port);
console.log('Database:', url.pathname);
console.log('User:', url.username);

const pool = new Pool({ 
  connectionString, 
  max: 1,
  connectionTimeoutMillis: 10000,
});

pool.connect()
  .then(client => {
    console.log('Connected successfully!');
    return client.query('SELECT 1');
  })
  .then(result => {
    console.log('Query result:', result.rows);
    pool.end();
  })
  .catch(err => {
    console.error('Connection failed:', err);
    pool.end();
  });