const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

async function updatePassword() {
  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: '123456',
    database: 'assistant_db'
  });

  const password = 'Password01';
  const hash = await bcrypt.hash(password, 10);

  console.log('Generated hash:', hash);

  const result = await pool.query(
    'UPDATE users SET password_hash = $1 WHERE username = $2 RETURNING id, username',
    [hash, 'admin']
  );

  console.log('Update result:', result.rows);

  const verify = await pool.query(
    'SELECT username, password_hash FROM users WHERE username = $1',
    ['admin']
  );

  const match = await bcrypt.compare(password, verify.rows[0].password_hash);
  console.log('Password verify:', match);

  await pool.end();
}

updatePassword().catch(console.error);
