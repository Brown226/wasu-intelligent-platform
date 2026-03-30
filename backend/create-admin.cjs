const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

async function createAdmin() {
  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: '123456',
    database: 'assistant_db'
  });

  try {
    // Check if admin department exists
    let res = await pool.query("SELECT id FROM departments WHERE code = 'admin'");
    let deptId;
    if (res.rows.length === 0) {
      // Create department
      res = await pool.query(
        "INSERT INTO departments (code, name, category, display_order) VALUES ('admin', '系统管理部', 'admin', 999) RETURNING id"
      );
      deptId = res.rows[0].id;
      console.log('Created department:', deptId);
    } else {
      deptId = res.rows[0].id;
    }

    // Generate password hash
    const password = 'Password01';
    const hash = await bcrypt.hash(password, 10);
    console.log('Generated hash:', hash);

    // Insert or update user
    res = await pool.query(
      `INSERT INTO users (username, password_hash, department_id, display_name, is_active)
       VALUES ($1, $2, $3, $4, true)
       ON CONFLICT (username) DO UPDATE SET password_hash = $2, department_id = $3
       RETURNING id, username`,
      ['admin', hash, deptId, '系统管理员']
    );
    console.log('User upsert result:', res.rows);

    // Add admin role
    const userId = res.rows[0].id;
    await pool.query(
      `INSERT INTO user_roles (user_id, role) VALUES ($1, 'admin')
       ON CONFLICT (user_id, role) DO NOTHING`,
      [userId]
    );
    console.log('Added admin role');

    // Verify
    const verify = await pool.query(
      'SELECT u.username, u.display_name, r.role FROM users u LEFT JOIN user_roles r ON u.id = r.user_id WHERE u.username = $1',
      ['admin']
    );
    console.log('Verify result:', verify.rows);

    const match = await bcrypt.compare(password, hash);
    console.log('Password verify:', match);

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await pool.end();
  }
}

createAdmin();
