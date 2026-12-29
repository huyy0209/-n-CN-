// Xuất toàn bộ dữ liệu của CSDL đang dùng thành script INSERT T-SQL cho SQL Server.
// Chạy sau is028_sqlserver.sql (script tạo bảng). Thời điểm (datetime) ghi theo giờ UTC như khi hệ thống tự lưu.
// Chạy: node src/xuat-du-lieu-sql.js  ->  database/is028_du_lieu_mau.sql
const fs = require('fs');
const path = require('path');
const { db } = require('./db');
const { DINH_NGHIA } = require('./schema');

const COT_NGAY_GIO = new Set(['NgayTai', 'NgayThamDinh', 'ThoiGian', 'NgayGui']);
const COT_LOGIC = new Set(['DaDoc', 'BatBuocMinhChung']);
const KHONG_TU_TANG = new Set(['CHISO_LOAIDONVI', 'VAITRO']); // hai bảng không có khóa IDENTITY

function giaTri(cot, v) {
  if (v === null || v === undefined) return 'NULL';
  if (COT_NGAY_GIO.has(cot)) return `'${new Date(v).toISOString().slice(0, 19)}'`;
  if (COT_LOGIC.has(cot)) return v ? '1' : '0';
  if (v instanceof Date) return `'${v.toISOString().slice(0, 10).replace(/-/g, '')}'`;
  if (typeof v === 'number') return String(v);
  return `N'${String(v).replace(/'/g, "''")}'`;
}

(async () => {
  const dong = ['-- Dữ liệu mẫu IS028 cho SQL Server. Sinh tự động từ server/src/xuat-du-lieu-sql.js, không sửa tay.',
    '-- Cách dùng trong SSMS: tạo CSDL IS028, chạy is028_sqlserver.sql (tạo 19 bảng) rồi chạy tệp này.',
    '-- Mọi số liệu là giả lập. Mật khẩu tài khoản mẫu: 123456 (lưu dạng băm bcrypt).', '',
    'SET QUOTED_IDENTIFIER ON;', 'GO', '',
    'SET NOCOUNT ON;', 'SET XACT_ABORT ON;', 'BEGIN TRANSACTION;', ''];
  let tong = 0;
  for (const [bang] of DINH_NGHIA) {
    const ds = await db(bang);
    tong += ds.length;
    dong.push(`-- ${bang}: ${ds.length} hàng`);
    if (!ds.length) continue;
    const cot = Object.keys(ds[0]);
    const tuTang = !KHONG_TU_TANG.has(bang);
    if (tuTang) dong.push(`SET IDENTITY_INSERT [${bang}] ON;`);
    for (let i = 0; i < ds.length; i += 100) {
      dong.push(`INSERT INTO [${bang}] (${cot.map((c) => `[${c}]`).join(', ')}) VALUES`);
      dong.push(`${ds.slice(i, i + 100).map((h) => `  (${cot.map((c) => giaTri(c, h[c])).join(', ')})`).join(',\n')};`);
    }
    if (tuTang) dong.push(`SET IDENTITY_INSERT [${bang}] OFF;`);
    dong.push('');
  }
  dong.push('COMMIT TRANSACTION;', `-- Tổng: ${tong} hàng`, '');
  const tep = path.join(__dirname, '..', '..', 'database', 'is028_du_lieu_mau.sql');
  fs.mkdirSync(path.dirname(tep), { recursive: true });
  fs.writeFileSync(tep, `\ufeff${dong.join('\n')}`); // BOM để SSMS đọc đúng tiếng Việt
  console.log(`Đã xuất ${tong} hàng ra ${tep}`);
})().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.destroy());
