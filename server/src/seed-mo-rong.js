// Dữ liệu mẫu mở rộng (yêu cầu: dữ liệu mẫu > 100 hàng).
// Chỉ THÊM vào CSDL đã có dữ liệu mẫu, không xóa và không sửa dòng nào có sẵn:
//   - 106 đơn vị minh họa (12 sở, 94 UBND cấp xã) và 106 tài khoản cán bộ đầu mối
//   - Kỳ quý 1 năm 2026 (đã chốt) với đủ các đơn vị, số liệu, minh chứng, phiếu thẩm định, kết quả
// Tên đơn vị cấp xã đánh số và mọi số liệu đều là giả lập, không phải số liệu thật của địa phương nào.
// Dữ liệu tạo qua các hàm dịch vụ nên tuân theo đúng quy tắc nghiệp vụ như khi thao tác trên giao diện.
// Chạy: node src/seed-mo-rong.js (hoặc mở nap-du-lieu-lon.bat ở thư mục dự án)
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { them } = require('./db');
const kySv = require('./services/ky');
const bcSv = require('./services/baocao');

const TEN_KY = 'Kỳ quý 1 năm 2026';
const TEP_MAU = 'minh-chung-mau.pdf';
const vn = (s) => new Date(`${s}+07:00`); // thời điểm theo giờ Việt Nam

const TEN_SO = ['Tài chính', 'Xây dựng', 'Công Thương', 'Tư pháp', 'Giáo dục và Đào tạo', 'Nông nghiệp và Môi trường',
  'Văn hóa và Thể thao', 'Du lịch', 'An toàn thực phẩm', 'Dân tộc và Tôn giáo', 'Quy hoạch - Kiến trúc', 'Ngoại vụ'];

// Bộ sinh số có hạt giống cố định: chạy lần nào cũng ra cùng một bộ số liệu
function taoNgauNhien(hat) {
  let a = hat;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function seedMoRong(db) {
  if (await db('KYDANHGIA').where({ TenKy: TEN_KY }).first()) throw new Error(`Đã có "${TEN_KY}", không nạp lần hai.`);
  const bo = await db('BOCHISO').where({ TrangThaiBo: 'BAN_HANH' }).orderBy('MaBo').first();
  const nguoi = async (ten) => {
    const n = await db('NGUOIDUNG').where({ TenDangNhap: ten }).first();
    if (!n) throw new Error(`Thiếu tài khoản mẫu "${ten}". Hãy nạp dữ liệu mẫu gốc trước (start.bat hoặc reset-data.bat).`);
    return n;
  };
  if (!bo) throw new Error('Chưa có bộ chỉ số đã ban hành. Hãy nạp dữ liệu mẫu gốc trước (start.bat hoặc reset-data.bat).');
  const [chuTri, tdSo, tdYTe] = [await nguoi('chutri'), await nguoi('td_skhcn'), await nguoi('td_syt')];
  const loai = Object.fromEntries((await db('LOAIDONVI')).map((l) => [l.TenLoaiDV, l.MaLoaiDV]));
  const [SO, XA] = [loai['Sở, ban, ngành'], loai['UBND xã, phường, đặc khu']];
  const loaiMC = (await db('LOAIMINHCHUNG').orderBy('MaLoaiMC')).map((l) => l.MaLoaiMC);

  // --- Đơn vị và tài khoản đầu mối ---
  const so2 = (n) => String(n).padStart(2, '0');
  const dsMoi = [
    ...TEN_SO.map((t, i) => ({ ma: `so${so2(i + 1)}`, ten: `Sở ${t}`, loai: SO })),
    ...Array.from({ length: 60 }, (_, i) => ({ ma: `phuong${so2(i + 1)}`, ten: `UBND Phường ${so2(i + 1)}`, loai: XA })),
    ...Array.from({ length: 34 }, (_, i) => ({ ma: `xa${so2(i + 1)}`, ten: `UBND Xã ${so2(i + 1)}`, loai: XA })),
  ];
  const bam = bcrypt.hashSync('123456', 10);
  for (const d of dsMoi) {
    const MaDV = await them(db, 'DONVI', { TenDV: d.ten, Email: `${d.ma}@example.gov.vn`, MaLoaiDV: d.loai }, 'MaDV');
    await db('NGUOIDUNG').insert({ HoTen: `Đầu mối ${d.ten.replace('UBND ', '')}`, TenDangNhap: `dm_${d.ma}`, MatKhau: bam, Email: `dm_${d.ma}@example.gov.vn`, TrangThaiTK: 'HOAT_DONG', MaVaiTro: 'DAU_MOI', MaDV });
  }

  // --- Kỳ quý 1 năm 2026: giao mọi đơn vị, nộp, thẩm định, chốt ---
  const tepMau = path.join(__dirname, '..', 'uploads', TEP_MAU);
  const tep = { TenTep: 'Minh chứng mẫu.pdf', DuongDan: TEP_MAU, DungLuong: fs.statSync(tepMau).size };
  const maKy = await kySv.taoKy(db, { TenKy: TEN_KY, LoaiKy: 'QUY', NgayBatDau: '2026-01-01', NgayKetThuc: '2026-03-31', HanNop: '2026-04-10', NgayChot: '2026-04-30', MaBo: bo.MaBo });
  await kySv.giaoDonVi(db, maKy, (await db('DONVI')).map((d) => d.MaDV), chuTri);
  await kySv.moKy(db, maKy, chuTri, vn('2026-03-25T08:00:00'));

  const nn = taoNgauNhien(28);
  const khoang = (tu, den) => tu + Math.floor(nn() * (den - tu + 1));
  // Giá trị theo chỉ số; "muc" (0 đến 1) là mức chuyển đổi số chung của đơn vị để bốn chỉ số không rời rạc nhau
  const giaTri = {
    CS08: (muc) => Math.min(100, 30 + Math.round(muc * 55) + khoang(-6, 6)),
    CS10: (muc) => Math.max(0, Math.round((1 - muc) * 4) + khoang(-1, 1)),
    CS11: (muc) => Math.min(100, 28 + Math.round(muc * 58) + khoang(-6, 6)),
    CS12: (muc) => Math.min(100, 50 + Math.round(muc * 48) + khoang(-5, 5)),
  };
  const kq = { DonViMoi: dsMoi.length, BaoCao: 0, KhongNop: 0, BoSungXong: 0, BoSungBoDo: 0 };
  for (const hs of await db('HOSODANHGIA').where({ MaKy: maKy }).orderBy('MaHS')) {
    const dv = await db('DONVI').where({ MaDV: hs.MaDV }).first();
    const dauMoi = await db('NGUOIDUNG').where({ MaDV: hs.MaDV, MaVaiTro: 'DAU_MOI' }).orderBy('MaND').first();
    if (!dauMoi) continue;
    const thamDinh = hs.MaDV === tdSo.MaDV ? tdYTe : tdSo; // không thẩm định đơn vị mình (BR18)
    const ky = await kySv.layKy(db, maKy);
    const muc = nn();
    for (const cs of await kySv.chiSoApDung(db, ky, dv.MaLoaiDV)) {
      if (!giaTri[cs.KyHieu]) continue;
      if (nn() < 0.03) { kq.KhongNop++; continue; } // không nộp: tính 0 điểm (BR10)
      const ngayGui = nn() < 0.12 ? khoang(11, 14) : khoang(1, 10); // khoảng 12% gửi trễ
      const luc = vn(`2026-04-${so2(ngayGui)}T${so2(khoang(8, 16))}:${so2(khoang(0, 59))}:00`);
      const { MaBC } = await bcSv.luuNhap(db, hs.MaHS, cs.MaChiSo, giaTri[cs.KyHieu](muc), dauMoi);
      const maMC = await bcSv.themMinhChung(db, MaBC, tep, loaiMC[khoang(0, loaiMC.length - 1)], dauMoi, luc);
      await bcSv.guiBaoCao(db, MaBC, dauMoi, luc);
      kq.BaoCao++;
      const vong1 = vn(`2026-04-${khoang(15, 20)}T${so2(khoang(8, 16))}:${so2(khoang(0, 59))}:00`);
      if (nn() >= 0.1) { await bcSv.ketLuan(db, MaBC, 'DAT', 'Số liệu khớp minh chứng.', thamDinh, vong1); continue; }
      await bcSv.ketLuan(db, MaBC, 'CHUA_DAT', `Minh chứng chỉ số ${cs.KyHieu} chưa thể hiện đủ số liệu quý 1, đề nghị bổ sung.`, thamDinh, vong1);
      if (nn() < 0.25) { kq.BoSungBoDo++; continue; } // không bổ sung kịp: tính 0 điểm (BR10)
      const gio = so2(khoang(8, 11));
      const lucBS = vn(`2026-04-${khoang(21, 24)}T${gio}:00:00`);
      await bcSv.thayTheMinhChung(db, maMC, dauMoi);
      await bcSv.themMinhChung(db, MaBC, { ...tep, TenTep: 'Minh chứng bổ sung.pdf' }, loaiMC[1] || loaiMC[0], dauMoi, lucBS);
      await bcSv.guiBaoCao(db, MaBC, dauMoi, lucBS);
      await bcSv.ketLuan(db, MaBC, 'DAT', 'Đã bổ sung đủ minh chứng.', thamDinh, vn(`2026-04-${khoang(25, 28)}T14:00:00`));
      kq.BoSungXong++;
    }
  }
  await kySv.chotKy(db, maKy, chuTri, vn('2026-04-30T16:00:00'));
  return { maKy, ...kq };
}

module.exports = { seedMoRong };

if (require.main === module) {
  const { db } = require('./db');
  const { BANG } = require('./schema');
  seedMoRong(db)
    .then(async () => {
      console.log('Đã nạp dữ liệu mẫu mở rộng. Số hàng từng bảng:');
      let tong = 0;
      for (const b of [...BANG].reverse()) {
        const n = Number((await db(b).count({ n: '*' }).first()).n);
        tong += n;
        console.log(`  ${b.padEnd(18)} ${String(n).padStart(6)}`);
      }
      console.log(`  ${'TỔNG'.padEnd(18)} ${String(tong).padStart(6)}`);
    })
    .catch((e) => { console.error('Lỗi nạp dữ liệu mở rộng:', e.message, e.chiTiet || ''); process.exitCode = 1; })
    .finally(() => db.destroy());
}
