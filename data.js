// ============================================================
// DATA.JS – Seed data & localStorage management
// Hệ thống Khuyến công
// ============================================================

const SEED_DATA = {
  projects: [
    { id: 1, name: 'Hỗ trợ máy móc CNC cho doanh nghiệp cơ khí', type: 'Khuyến công địa phương', field: 'Cơ khí', budgetPlan: 500000000, budgetActual: 480000000, beneficiary: 'Công ty TNHH ABC', contractor: 'Cty CP Kỹ thuật Viễn Đông', supervisor: 'Trung tâm KC tỉnh', start: '2025-01-01', end: '2025-06-30', status: 'IN_PROGRESS', source: 'Ngân sách tỉnh', description: 'Hỗ trợ mua sắm máy móc CNC phục vụ sản xuất cơ khí chính xác.' },
    { id: 2, name: 'Đào tạo nghề dệt thủ công truyền thống', type: 'Khuyến công địa phương', field: 'Dệt may', budgetPlan: 200000000, budgetActual: 185000000, beneficiary: 'HTX Thủ công mỹ nghệ', contractor: 'Cty TNHH Xây lắp Đại Thành', supervisor: 'Trung tâm KC tỉnh', start: '2025-02-15', end: '2025-08-31', status: 'APPROVED', source: 'Ngân sách tỉnh', description: 'Tổ chức đào tạo nghề dệt thủ công cho lao động địa phương.' },
    { id: 3, name: 'Xúc tiến thương mại sản phẩm CNNT miền Bắc', type: 'Khuyến công quốc gia', field: 'Xúc tiến TM', budgetPlan: 350000000, budgetActual: 0, beneficiary: 'Cty CP Xuất nhập khẩu', contractor: 'Cty CP Tư vấn Phát triển', supervisor: 'Bộ Công Thương', start: '2025-04-01', end: '2025-10-31', status: 'PENDING_APPROVAL', source: 'Khuyến công quốc gia', description: 'Tham gia hội chợ xúc tiến thương mại sản phẩm CNNT tại Hà Nội.' },
    { id: 4, name: 'Hỗ trợ thiết bị chế biến thực phẩm', type: 'Khuyến công địa phương', field: 'Chế biến TP', budgetPlan: 280000000, budgetActual: 270000000, beneficiary: 'Cơ sở SX Minh Đức', contractor: 'Cty CP Kỹ thuật Viễn Đông', supervisor: 'Trung tâm KC tỉnh', start: '2025-03-01', end: '2025-07-31', status: 'COMPLETED', source: 'Ngân sách tỉnh', description: 'Hỗ trợ thiết bị máy móc chế biến thực phẩm an toàn vệ sinh.' },
    { id: 5, name: 'Nâng cao năng lực quản lý DN nhỏ và vừa', type: 'Khuyến công quốc gia', field: 'Tư vấn', budgetPlan: 450000000, budgetActual: 0, beneficiary: 'DN tư nhân Phúc Lợi', contractor: 'Cty CP Tư vấn Phát triển', supervisor: 'Bộ Công Thương', start: '2025-05-10', end: '2025-11-10', status: 'DRAFT', source: 'Khuyến công quốc gia', description: 'Tư vấn, đào tạo nâng cao năng lực quản trị cho doanh nghiệp vừa và nhỏ.' },
    { id: 6, name: 'Hỗ trợ mô hình trình diễn kỹ thuật gốm sứ', type: 'Khuyến công địa phương', field: 'Thủ công MN', budgetPlan: 320000000, budgetActual: 320000000, beneficiary: 'Làng nghề Tân Vạn', contractor: 'Cty CP Kỹ thuật Viễn Đông', supervisor: 'Trung tâm KC tỉnh', start: '2024-09-01', end: '2025-03-31', status: 'CLOSED', source: 'Ngân sách tỉnh', description: 'Xây dựng mô hình trình diễn kỹ thuật sản xuất gốm sứ truyền thống.' },
    { id: 7, name: 'Đào tạo an toàn lao động cho CNNT', type: 'Khuyến công địa phương', field: 'An toàn LĐ', budgetPlan: 120000000, budgetActual: 0, beneficiary: 'Công ty TNHH ABC', contractor: 'Trung tâm KC tỉnh', supervisor: 'Sở LĐTB', start: '2025-05-20', end: '2025-08-20', status: 'PENDING_APPROVAL', source: 'Ngân sách tỉnh', description: 'Tổ chức lớp đào tạo an toàn lao động cho công nhân trong ngành CNNT.' },
    { id: 8, name: 'Ứng dụng CNTT vào quản lý sản xuất', type: 'Khuyến công quốc gia', field: 'Công nghệ', budgetPlan: 600000000, budgetActual: 0, beneficiary: 'HTX Thủ công mỹ nghệ', contractor: 'Cty TNHH Xây lắp Đại Thành', supervisor: 'Bộ Công Thương', start: '2025-06-01', end: '2025-12-31', status: 'REJECTED', source: 'Khuyến công quốc gia', description: 'Ứng dụng phần mềm quản lý sản xuất vào các cơ sở CNNT.' },
  ],

  beneficiaries: [
    { id: 1, name: 'Công ty TNHH ABC', mst: '0123456789', address: 'Biên Hòa, Đồng Nai', phone: '0251 123 456', synced: true },
    { id: 2, name: 'Cơ sở SX Minh Đức', mst: '0234567890', address: 'Long Thành, Đồng Nai', phone: '0251 234 567', synced: true },
    { id: 3, name: 'DN tư nhân Phúc Lợi', mst: '0345678901', address: 'Nhơn Trạch, Đồng Nai', phone: '0251 345 678', synced: false },
    { id: 4, name: 'HTX Thủ công mỹ nghệ', mst: '0456789012', address: 'Trảng Bom, Đồng Nai', phone: '0251 456 789', synced: true },
  ],

  contractors: [
    { id: 1, name: 'Cty CP Kỹ thuật Viễn Đông', mst: '0567890123', field: 'Cơ khí', status: 'active' },
    { id: 2, name: 'Cty TNHH Xây lắp Đại Thành', mst: '0678901234', field: 'Điện', status: 'active' },
    { id: 3, name: 'Cty CP Tư vấn Phát triển', mst: '0789012345', field: 'Tư vấn', status: 'inactive' },
  ],

  products: [
    { id: 1, name: 'Gốm sứ Tân Vạn', unit: 'Làng nghề Tân Vạn', field: 'Thủ công mỹ nghệ', score: 4.8, result: 'Giải Nhất', description: 'Sản phẩm gốm sứ thủ công truyền thống chất lượng cao.' },
    { id: 2, name: 'Mây tre đan Vĩnh Cửu', unit: 'HTX Vĩnh Cửu', field: 'Thủ công mỹ nghệ', score: 4.2, result: 'Giải Nhì', description: 'Sản phẩm mây tre đan xuất khẩu.' },
    { id: 3, name: 'Nước mắm truyền thống', unit: 'Cơ sở Hồng Hà', field: 'Chế biến thực phẩm', score: 3.9, result: 'Đang xét', description: 'Nước mắm ủ chượp theo phương pháp truyền thống.' },
  ],

  conferences: [
    { id: 1, name: 'Hội nghị Kết nối DN 2025', date: '2025-03-15', location: 'Biên Hòa, Đồng Nai', attendees: 120, status: 'Đã diễn ra' },
    { id: 2, name: 'Triển lãm Sản phẩm CNNT', date: '2025-05-20', location: 'TP. Hồ Chí Minh', attendees: 300, status: 'Đang chuẩn bị' },
    { id: 3, name: 'Tọa đàm Khuyến công Q3', date: '2025-07-10', location: 'Long Khánh, Đồng Nai', attendees: 80, status: 'Lên kế hoạch' },
  ],

  funding: {
    1: [
      { id: 1, type: 'Tạm ứng', amount: 300000000, date: '2025-01-10', source: 'Ngân sách tỉnh', note: 'Đợt 1' },
      { id: 2, type: 'Thanh toán', amount: 180000000, date: '2025-03-15', source: 'Ngân sách tỉnh', note: 'Thanh toán lần 1' },
    ],
    2: [
      { id: 1, type: 'Tạm ứng', amount: 100000000, date: '2025-02-20', source: 'Ngân sách tỉnh', note: 'Tạm ứng khởi động' },
    ],
  },

  monitoring: {
    1: [
      { id: 1, date: '2025-02-15', content: 'Kiểm tra tiến độ lắp đặt máy móc. Đơn vị thi công đã hoàn thành 60% khối lượng công việc. Máy CNC đã được vận chuyển đến kho, đang tiến hành lắp đặt.', files: ['Bien_ban_GS_01.pdf', 'Hinh_anh_01.jpg'] },
      { id: 2, date: '2025-03-20', content: 'Giám sát nghiệm thu giai đoạn 2. Hệ thống máy móc đã hoàn thiện 90%, công nhân đang được đào tạo vận hành.', files: ['Bien_ban_GS_02.pdf'] },
    ],
  },

  indicators: {
    dn_hotro: 134,
    lao_dong: 1240,
    may_moc: 87,
    gia_tri: 42.5,
    target_dn: 150,
    target_ld: 1500,
    target_mm: 100,
  },

  auditLogs: [
    { id: 1, user: 'Nguyễn Thanh', action: 'CREATE', entity: 'Đề án', detail: 'Tạo đề án "Hỗ trợ máy móc CNC"', time: '10/01/2025 09:15', type: 'create' },
    { id: 2, user: 'Nguyễn Thanh', action: 'UPDATE', entity: 'Đề án', detail: 'Cập nhật kinh phí dự kiến: 450M → 500M VND', time: '11/01/2025 10:30', type: 'update' },
    { id: 3, user: 'Nguyễn Thanh', action: 'SUBMIT', entity: 'Đề án', detail: 'Trình duyệt đề án lên lãnh đạo', time: '12/01/2025 14:00', type: 'submit' },
    { id: 4, user: 'Trần Lãnh đạo', action: 'APPROVE', entity: 'Đề án', detail: 'Phê duyệt đề án "Hỗ trợ máy móc CNC"', time: '14/01/2025 08:45', type: 'approve' },
    { id: 5, user: 'Lê Kế toán', action: 'CREATE', entity: 'Kinh phí', detail: 'Tạo tạm ứng 300,000,000 VND', time: '15/01/2025 11:20', type: 'create' },
    { id: 6, user: 'Nguyễn Thanh', action: 'CREATE', entity: 'Giám sát', detail: 'Thêm biên bản giám sát ngày 15/02/2025', time: '16/02/2025 16:00', type: 'create' },
    { id: 7, user: 'Lê Kế toán', action: 'CREATE', entity: 'Kinh phí', detail: 'Ghi nhận thanh toán 180,000,000 VND', time: '16/03/2025 09:00', type: 'create' },
    { id: 8, user: 'Nguyễn Thanh', action: 'UPDATE', entity: 'Giám sát', detail: 'Cập nhật biên bản giám sát 20/03/2025', time: '21/03/2025 15:30', type: 'update' },
  ],
};

// ============================================================
// LocalStorage Manager
// ============================================================
const DB = {
  KEY_PREFIX: 'kc_',

  _key(name) { return this.KEY_PREFIX + name; },

  get(name) {
    try {
      const raw = localStorage.getItem(this._key(name));
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },

  set(name, value) {
    try {
      localStorage.setItem(this._key(name), JSON.stringify(value));
      return true;
    } catch { return false; }
  },

  /** Initialize: write seed only if key doesn't exist */
  init() {
    Object.keys(SEED_DATA).forEach(key => {
      if (this.get(key) === null) {
        this.set(key, SEED_DATA[key]);
      }
    });
  },

  /** Wipe all app data and re-seed */
  reset() {
    Object.keys(SEED_DATA).forEach(key => {
      this.set(key, SEED_DATA[key]);
    });
  },

  // Convenience getters / setters per entity
  getProjects()        { return this.get('projects') || []; },
  saveProjects(d)      { this.set('projects', d); },

  getBeneficiaries()   { return this.get('beneficiaries') || []; },
  saveBeneficiaries(d) { this.set('beneficiaries', d); },

  getContractors()     { return this.get('contractors') || []; },
  saveContractors(d)   { this.set('contractors', d); },

  getProducts()        { return this.get('products') || []; },
  saveProducts(d)      { this.set('products', d); },

  getConferences()     { return this.get('conferences') || []; },
  saveConferences(d)   { this.set('conferences', d); },

  getFunding()         { return this.get('funding') || {}; },
  saveFunding(d)       { this.set('funding', d); },

  getMonitoring()      { return this.get('monitoring') || {}; },
  saveMonitoring(d)    { this.set('monitoring', d); },

  getIndicators()      { return this.get('indicators') || SEED_DATA.indicators; },
  saveIndicators(d)    { this.set('indicators', d); },

  getAuditLogs()       { return this.get('auditLogs') || []; },
  saveAuditLogs(d)     { this.set('auditLogs', d); },

  /** Append a new audit log entry */
  addAuditLog(user, action, entity, detail, type) {
    const logs = this.getAuditLogs();
    logs.unshift({
      id: Date.now(),
      user, action, entity, detail, type,
      time: new Date().toLocaleString('vi-VN'),
    });
    this.saveAuditLogs(logs);
  },

  /** Auto-increment id helper */
  nextId(arr) {
    return arr.length ? Math.max(...arr.map(x => x.id)) + 1 : 1;
  },
};
