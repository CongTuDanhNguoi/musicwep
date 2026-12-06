import mysql from 'mysql2/promise'

let pool = null

// Gọi một lần khi khởi động. dateStrings giữ ngày giờ dạng chuỗi như bản PHP cũ trả về.
export function initDb(cfg) {
  pool = mysql.createPool({
    host: cfg.host,
    database: cfg.database,
    user: cfg.user,
    password: cfg.password,
    charset: 'utf8mb4',
    dateStrings: true,
    connectionLimit: 10,
  })
}

// Trả về mảng dòng cho SELECT, hoặc đối tượng kết quả (có insertId) cho INSERT/UPDATE/DELETE.
export async function query(sql, params = []) {
  const [result] = await pool.query(sql, params)
  return result
}

export async function one(sql, params = []) {
  const rows = await query(sql, params)
  return rows[0] ?? null
}

// Chạy nhiều lệnh trong một giao dịch. fn nhận hàm q(sql, params) dùng cùng kết nối.
export async function tx(fn) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const q = async (sql, params = []) => {
      const [result] = await conn.query(sql, params)
      return result
    }
    const result = await fn(q)
    await conn.commit()
    return result
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

export async function closeDb() {
  await pool?.end()
}
