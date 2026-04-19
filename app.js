// ============================================================
// APP.JS – Hệ thống Khuyến công (full logic)
// ============================================================

/* ── Auth ── */
const AUTH = {
  ACCOUNT: { username: 'admin', password: 'kc@2025', name: 'Nguyễn Thanh', role: 'Cán bộ KC' },
  SESSION_KEY: 'kc_session',
  isLoggedIn() { return !!localStorage.getItem(this.SESSION_KEY); },
  login(u, p) {
    if (u === this.ACCOUNT.username && p === this.ACCOUNT.password) {
      localStorage.setItem(this.SESSION_KEY, '1'); return true;
    }
    return false;
  },
  logout() { localStorage.removeItem(this.SESSION_KEY); },
};

/* ── State ── */
let currentProject = null;   // project object being viewed
let currentPage    = 1;
const PAGE_SIZE    = 6;
let mapInstance    = null;
let toastTimer;

/* ============================================================
   BOOT
   ============================================================ */
window.addEventListener('DOMContentLoaded', () => {
  DB.init();                            // seed localStorage if empty
  if (AUTH.isLoggedIn()) {
    showPage('dashboard');
  } else {
    showLoginPage();
  }
});

/* ============================================================
   AUTH / LOGIN
   ============================================================ */
function showLoginPage() {
  // hide sidebar/main, show login
  document.getElementById('sidebar').style.display = 'none';
  document.getElementById('main').style.display    = 'none';
  document.getElementById('login-page').style.display = 'flex';
}

function doLogin() {
  const u = document.getElementById('login-username').value.trim();
  const p = document.getElementById('login-password').value;
  const err = document.getElementById('login-err');
  if (AUTH.login(u, p)) {
    err.classList.remove('visible');
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('sidebar').style.display    = 'flex';
    document.getElementById('main').style.display       = 'flex';
    showPage('dashboard');
  } else {
    err.textContent = 'Tên đăng nhập hoặc mật khẩu không đúng!';
    err.classList.add('visible');
  }
}

function doLogout() {
  AUTH.logout();
  document.getElementById('sidebar').style.display = 'none';
  document.getElementById('main').style.display    = 'none';
  document.getElementById('login-page').style.display = 'flex';
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
}

/* ── Allow Enter key on login form ── */
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('login-page').style.display !== 'none') doLogin();
});

/* ============================================================
   NAVIGATION
   ============================================================ */
const PAGE_TITLES = {
  dashboard: 'Dashboard', projects: 'Quản lý đề án',
  'project-detail': 'Chi tiết đề án', funding: 'Quản lý kinh phí',
  units: 'Quản lý đơn vị', products: 'Sản phẩm CNNT tiêu biểu',
  conferences: 'Hội nghị XTTM', indicators: 'Chỉ số Khuyến công',
  reports: 'Báo cáo', gis: 'Bản đồ GIS', audit: 'Nhật ký Audit',
};
const NAV_INDEX = ['dashboard','projects','funding','units','products','conferences','indicators','reports','gis','audit'];

function showPage(page) {
  document.querySelectorAll('.page-section').forEach(el => el.style.display = 'none');
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

  const el = document.getElementById('page-' + page);
  if (el) { el.style.display = 'block'; void el.offsetHeight; }

  document.getElementById('page-title').textContent = PAGE_TITLES[page] || page;

  const idx = NAV_INDEX.indexOf(page);
  const navItems = document.querySelectorAll('.nav-item');
  if (idx >= 0 && navItems[idx]) navItems[idx].classList.add('active');

  // Update badge
  const pending = DB.getProjects().filter(p => p.status === 'PENDING_APPROVAL').length;
  const badge = document.getElementById('nav-badge');
  if (badge) { badge.textContent = pending; badge.style.display = pending ? '' : 'none'; }

  // Page-specific init
  if (page === 'dashboard')   initDashboard();
  if (page === 'projects')    { currentPage = 1; renderProjects(); }
  if (page === 'units')       renderUnits();
  if (page === 'products')    renderProducts();
  if (page === 'conferences') renderConferences();
  if (page === 'indicators')  renderIndicators();
  if (page === 'reports')     initReports();
  if (page === 'gis')         setTimeout(initMap, 100);
  if (page === 'audit')       renderAuditLog();
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function initDashboard() {
  const projects = DB.getProjects();
  const funding  = DB.getFunding();

  // KPIs
  const totalBudget = projects.reduce((s, p) => s + p.budgetPlan, 0);
  const benefSet    = new Set(projects.map(p => p.beneficiary));
  const pending     = projects.filter(p => p.status === 'PENDING_APPROVAL').length;

  qs('#kpi-total').textContent  = projects.length;
  qs('#kpi-budget').textContent = fmtBillion(totalBudget);
  qs('#kpi-dn').textContent     = benefSet.size;
  qs('#kpi-pending').textContent = pending;

  // Recent projects table
  qs('#dashboard-recent').innerHTML = projects.slice(0, 5).map(p => `
    <tr style="cursor:pointer;" onclick="openProjectDetail(${p.id})">
      <td><strong>${p.name}</strong></td>
      <td><span style="font-size:12px;color:var(--text-muted);">${p.type}</span></td>
      <td class="money">${fmt(p.budgetPlan)}</td>
      <td>${p.beneficiary}</td>
      <td>${statusBadge(p.status)}</td>
      <td>
        <div class="progress-bar" style="width:120px;">
          <div class="progress-fill" style="width:${p.budgetActual ? Math.round(p.budgetActual/p.budgetPlan*100) : 0}%;"></div>
        </div>
      </td>
    </tr>`).join('');

  // Charts
  renderLineChart(projects);
  renderDonutChart(projects);
}

function renderLineChart(projects) {
  const ctx = qs('#chartLine');
  if (ctx._chart) ctx._chart.destroy();
  const counts = Array(12).fill(0);
  projects.forEach(p => {
    const m = new Date(p.start).getMonth();
    if (!isNaN(m)) counts[m]++;
  });
  ctx._chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'],
      datasets: [{ label: 'Số đề án', data: counts, borderColor: '#0d7a6e', backgroundColor: 'rgba(13,122,110,.1)', fill: true, tension: .4, pointBackgroundColor: '#0d7a6e' }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: '#f0f4f9' } }, x: { grid: { display: false } } } }
  });
}

function renderDonutChart(projects) {
  const ctx = qs('#chartDonut');
  if (ctx._chart) ctx._chart.destroy();
  const fieldMap = {};
  projects.forEach(p => { fieldMap[p.field] = (fieldMap[p.field] || 0) + p.budgetPlan; });
  const labels = Object.keys(fieldMap);
  const data   = labels.map(k => Math.round(fieldMap[k] / 1e6));
  ctx._chart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: ['#0d7a6e','#c8922a','#6366f1','#ef4444','#14b8a6','#94a3b8','#f59e0b','#3b82f6'], borderWidth: 2, borderColor: '#fff' }]
    },
    options: { plugins: { legend: { position: 'right', labels: { font: { size: 11 }, boxWidth: 12 } } }, cutout: '60%' }
  });
}

/* ============================================================
   PROJECTS
   ============================================================ */
function renderProjects() {
  const search = qs('#proj-search').value.toLowerCase();
  const status = qs('#proj-status').value;
  const type   = qs('#proj-type').value;
  const all    = DB.getProjects();

  let filtered = all.filter(p =>
    (!search || p.name.toLowerCase().includes(search) || p.beneficiary.toLowerCase().includes(search)) &&
    (!status || p.status === status) &&
    (!type   || p.type === type)
  );

  qs('#proj-count').textContent = `Hiển thị ${filtered.length} đề án`;

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
  if (currentPage > totalPages) currentPage = totalPages;
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  qs('#projects-tbody').innerHTML = paged.length ? paged.map(p => `
    <tr>
      <td>
        <strong style="cursor:pointer;color:var(--navy);" onclick="openProjectDetail(${p.id})">${p.name}</strong>
        <br><span style="font-size:11px;color:var(--text-muted);">${p.field}</span>
      </td>
      <td style="font-size:12.5px;">${p.type.replace('Khuyến công ','')}</td>
      <td class="money">${fmt(p.budgetPlan)}</td>
      <td class="money">${p.budgetActual ? fmt(p.budgetActual) : '—'}</td>
      <td style="font-size:13px;">${p.beneficiary}</td>
      <td style="font-size:12px;color:var(--text-muted);">${fmtDate(p.start)}<br>${fmtDate(p.end)}</td>
      <td>${statusBadge(p.status)}</td>
      <td>
        <div class="td-actions">
          <button class="btn btn-outline btn-sm" onclick="openProjectDetail(${p.id})">Xem</button>
          ${p.status === 'DRAFT' ? `<button class="btn btn-outline btn-sm" onclick="openEditProject(${p.id})">Sửa</button>` : ''}
          ${p.status === 'DRAFT' ? `<button class="btn btn-primary btn-sm" onclick="submitDraft(${p.id})">Trình duyệt</button>` : ''}
          ${p.status === 'PENDING_APPROVAL' ? `<button class="btn btn-gold btn-sm" onclick="openProjectDetail(${p.id})">Xét duyệt</button>` : ''}
          <button class="btn btn-danger btn-sm" onclick="confirmDeleteProject(${p.id})">Xóa</button>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="8" class="empty-row">Không có đề án phù hợp</td></tr>`;

  // Pagination
  let pag = '';
  for (let i = 1; i <= totalPages; i++) {
    pag += `<button class="btn ${i === currentPage ? 'btn-primary' : 'btn-outline'} btn-sm" onclick="currentPage=${i};renderProjects()">${i}</button>`;
  }
  qs('#pagination').innerHTML = pag;
}

function submitDraft(id) {
  const projects = DB.getProjects();
  const p = projects.find(x => x.id === id);
  if (!p) return;
  p.status = 'PENDING_APPROVAL';
  DB.saveProjects(projects);
  DB.addAuditLog('Nguyễn Thanh', 'SUBMIT', 'Đề án', `Trình duyệt đề án "${p.name}"`, 'submit');
  renderProjects();
  showToast('Đã trình duyệt đề án!');
}

/* ── Create project ── */
function openCreateProject() {
  clearForm('form-project');
  qs('#modal-project-title').textContent = 'Tạo đề án mới';
  qs('#proj-id').value = '';
  openModal('modal-project');
}

function openEditProject(id) {
  const p = DB.getProjects().find(x => x.id === id);
  if (!p) return;
  qs('#modal-project-title').textContent = 'Chỉnh sửa đề án';
  qs('#proj-id').value       = p.id;
  qs('#proj-name').value     = p.name;
  qs('#proj-type').value     = p.type;
  qs('#proj-field').value    = p.field;
  qs('#proj-start').value    = p.start;
  qs('#proj-end').value      = p.end;
  qs('#proj-budget-plan').value    = p.budgetPlan;
  qs('#proj-budget-actual').value  = p.budgetActual || '';
  qs('#proj-source').value   = p.source;
  qs('#proj-beneficiary').value    = p.beneficiary;
  qs('#proj-contractor').value     = p.contractor;
  qs('#proj-supervisor').value     = p.supervisor;
  qs('#proj-description').value    = p.description || '';
  openModal('modal-project');
}

function saveProject(submitAfter = false) {
  const name = qs('#proj-name').value.trim();
  if (!name) { showToast('Vui lòng nhập tên đề án!', 'error'); return; }

  const id  = parseInt(qs('#proj-id').value) || 0;
  const projects = DB.getProjects();

  const obj = {
    id:            id || DB.nextId(projects),
    name,
    type:          qs('#proj-type').value,
    field:         qs('#proj-field').value,
    start:         qs('#proj-start').value,
    end:           qs('#proj-end').value,
    budgetPlan:    parseInt(qs('#proj-budget-plan').value) || 0,
    budgetActual:  parseInt(qs('#proj-budget-actual').value) || 0,
    source:        qs('#proj-source').value,
    beneficiary:   qs('#proj-beneficiary').value.trim(),
    contractor:    qs('#proj-contractor').value.trim(),
    supervisor:    qs('#proj-supervisor').value.trim(),
    description:   qs('#proj-description').value.trim(),
    status:        submitAfter ? 'PENDING_APPROVAL' : (id ? (projects.find(p => p.id === id)?.status || 'DRAFT') : 'DRAFT'),
  };

  if (id) {
    const idx = projects.findIndex(p => p.id === id);
    projects[idx] = obj;
    DB.addAuditLog('Nguyễn Thanh', 'UPDATE', 'Đề án', `Cập nhật đề án "${name}"`, 'update');
    showToast('Đã cập nhật đề án!', 'ok');
  } else {
    projects.push(obj);
    DB.addAuditLog('Nguyễn Thanh', 'CREATE', 'Đề án', `Tạo đề án mới "${name}"`, 'create');
    showToast(submitAfter ? 'Đã tạo và trình duyệt đề án!' : 'Đã lưu đề án nháp!', 'ok');
  }

  DB.saveProjects(projects);
  closeModal('modal-project');
  renderProjects();
}

function confirmDeleteProject(id) {
  const p = DB.getProjects().find(x => x.id === id);
  if (!p) return;
  openConfirm(`Xóa đề án "<span class="confirm-name">${p.name}</span>"?`, 'Hành động này không thể hoàn tác.', () => {
    let projects = DB.getProjects().filter(x => x.id !== id);
    DB.saveProjects(projects);
    DB.addAuditLog('Nguyễn Thanh', 'DELETE', 'Đề án', `Xóa đề án "${p.name}"`, 'update');
    renderProjects();
    showToast('Đã xóa đề án.', 'ok');
  });
}

/* ============================================================
   PROJECT DETAIL
   ============================================================ */
function openProjectDetail(id) {
  currentProject = DB.getProjects().find(p => p.id === id);
  if (!currentProject) return;
  const p = currentProject;

  qs('#detail-title').textContent = p.name;
  qs('#detail-meta').textContent  = `${p.type} • ${p.field} • ${fmtDate(p.start)} – ${fmtDate(p.end)}`;
  qs('#detail-badge').innerHTML   = statusBadge(p.status);

  const banner = qs('#detail-approval-section');
  banner.style.display = p.status === 'PENDING_APPROVAL' ? 'block' : 'none';

  // Info tab
  qs('#d-name').textContent        = p.name;
  qs('#d-type').textContent        = p.type;
  qs('#d-start').textContent       = fmtDate(p.start);
  qs('#d-end').textContent         = fmtDate(p.end);
  qs('#d-budget').textContent      = fmt(p.budgetPlan) + ' VND';
  qs('#d-actual').textContent      = p.budgetActual ? fmt(p.budgetActual) + ' VND' : 'Chưa có';
  qs('#d-beneficiary').textContent = p.beneficiary;
  qs('#d-contractor').textContent  = p.contractor;
  qs('#d-supervisor').textContent  = p.supervisor;
  qs('#d-description').textContent = p.description || '—';

  const pct = p.budgetActual ? Math.round(p.budgetActual / p.budgetPlan * 100) : 0;
  qs('#d-progress').style.width = pct + '%';
  qs('#d-progress-txt').textContent = pct + '%';

  renderFundingTab(id);
  renderMonitoringTab(id);
  renderAuditDetailTab();

  // Reset to first tab
  switchTabById('info');
  showPage('project-detail');
}

function approveProject() {
  if (!currentProject) return;
  const projects = DB.getProjects();
  const p = projects.find(x => x.id === currentProject.id);
  p.status = 'APPROVED';
  DB.saveProjects(projects);
  currentProject = p;
  qs('#detail-badge').innerHTML = statusBadge('APPROVED');
  qs('#detail-approval-section').style.display = 'none';
  DB.addAuditLog('Trần Lãnh đạo', 'APPROVE', 'Đề án', `Phê duyệt đề án "${p.name}"`, 'approve');
  showToast('✓ Đã phê duyệt đề án!', 'ok');
}

function rejectProject() {
  if (!currentProject) return;
  const projects = DB.getProjects();
  const p = projects.find(x => x.id === currentProject.id);
  p.status = 'REJECTED';
  DB.saveProjects(projects);
  currentProject = p;
  qs('#detail-badge').innerHTML = statusBadge('REJECTED');
  qs('#detail-approval-section').style.display = 'none';
  DB.addAuditLog('Trần Lãnh đạo', 'REJECT', 'Đề án', `Từ chối đề án "${p.name}"`, 'reject');
  showToast('Đề án đã bị từ chối.', 'error');
}

/* ── Funding Tab ── */
function renderFundingTab(id) {
  const all      = DB.getFunding();
  const txns     = all[id] || [];
  const approved = currentProject.budgetPlan;
  let advance = 0, payment = 0;
  txns.forEach(t => { if (t.type === 'Tạm ứng') advance += t.amount; else payment += t.amount; });

  qs('#funding-tbody').innerHTML = txns.length ? txns.map(t => `
    <tr>
      <td><span class="badge ${t.type === 'Tạm ứng' ? 'badge-pending' : 'badge-approved'}">${t.type}</span></td>
      <td class="money">${fmt(t.amount)}</td>
      <td>${fmtDate(t.date)}</td>
      <td>${t.source}</td>
      <td style="color:var(--text-muted);font-size:13px;">${t.note}</td>
      <td>
        <div class="td-actions">
          <button class="btn btn-outline btn-sm" onclick="openEditTransaction(${t.id})">Sửa</button>
          <button class="btn btn-danger btn-sm" onclick="confirmDeleteTransaction(${t.id})">Xóa</button>
        </div>
      </td>
    </tr>`).join('')
    : `<tr><td colspan="6" class="empty-row">Chưa có giao dịch</td></tr>`;

  qs('#budget-approved').textContent = fmt(approved) + ' VND';
  qs('#total-advance').textContent   = fmt(advance) + ' VND';
  qs('#total-payment').textContent   = fmt(payment) + ' VND';
  qs('#remaining').textContent       = fmt(approved - advance - payment) + ' VND';
}

function openAddTransaction() { openTransactionModal(null); }

function openEditTransaction(txnId) {
  const all  = DB.getFunding();
  const txns = all[currentProject.id] || [];
  const t    = txns.find(x => x.id === txnId);
  if (!t) return;
  openTransactionModal(t);
}

function openTransactionModal(t) {
  qs('#txn-id').value        = t ? t.id : '';
  qs('#txn-type').value      = t ? t.type : 'Tạm ứng';
  qs('#txn-amount').value    = t ? t.amount : '';
  qs('#txn-date').value      = t ? t.date : '';
  qs('#txn-source').value    = t ? t.source : 'Ngân sách tỉnh';
  qs('#txn-note').value      = t ? t.note : '';
  qs('#modal-txn-title').textContent = t ? 'Sửa giao dịch' : 'Thêm giao dịch kinh phí';
  openModal('modal-transaction');
}

function saveTransaction() {
  const amount = parseInt(qs('#txn-amount').value) || 0;
  if (!amount) { showToast('Vui lòng nhập số tiền!', 'error'); return; }

  const id      = currentProject.id;
  const all     = DB.getFunding();
  if (!all[id]) all[id] = [];

  const txnId   = parseInt(qs('#txn-id').value) || 0;
  const type    = qs('#txn-type').value;
  const source  = qs('#txn-source').value;
  const date    = qs('#txn-date').value || new Date().toISOString().slice(0, 10);
  const note    = qs('#txn-note').value;

  // Validate budget
  const othersTotal = all[id].filter(t => t.id !== txnId).reduce((s, t) => s + t.amount, 0);
  if (othersTotal + amount > currentProject.budgetPlan) {
    showToast('⚠️ Tổng vượt quá kinh phí được duyệt!', 'error'); return;
  }

  if (txnId) {
    const idx = all[id].findIndex(t => t.id === txnId);
    all[id][idx] = { id: txnId, type, amount, date, source, note };
    DB.addAuditLog('Lê Kế toán', 'UPDATE', 'Kinh phí', `Cập nhật giao dịch ${fmt(amount)} VND`, 'update');
  } else {
    all[id].push({ id: DB.nextId(all[id]), type, amount, date, source, note });
    DB.addAuditLog('Lê Kế toán', 'CREATE', 'Kinh phí', `Tạo ${type} ${fmt(amount)} VND`, 'create');
  }

  DB.saveFunding(all);
  closeModal('modal-transaction');
  renderFundingTab(id);
  showToast('Đã lưu giao dịch!', 'ok');
}

function confirmDeleteTransaction(txnId) {
  openConfirm('Xóa giao dịch này?', 'Hành động không thể hoàn tác.', () => {
    const all = DB.getFunding();
    const id  = currentProject.id;
    all[id]   = (all[id] || []).filter(t => t.id !== txnId);
    DB.saveFunding(all);
    renderFundingTab(id);
    showToast('Đã xóa giao dịch.', 'ok');
  });
}

/* ── Monitoring Tab ── */
function renderMonitoringTab(id) {
  const all  = DB.getMonitoring();
  const mons = all[id] || [];
  qs('#monitoring-list').innerHTML = mons.length ? mons.map(m => `
    <div class="mon-card">
      <div class="mon-card-header">
        <div class="mon-card-title">📋 Ngày giám sát: ${fmtDate(m.date)}</div>
        <div class="td-actions">
          <button class="btn btn-outline btn-sm" onclick="openEditMonitoring(${m.id})">Sửa</button>
          <button class="btn btn-danger btn-sm" onclick="confirmDeleteMonitoring(${m.id})">Xóa</button>
        </div>
      </div>
      <div class="mon-content">${m.content}</div>
      <div class="mon-files">
        ${(m.files || []).map(f => `<span class="mon-file-chip">📄 ${f}</span>`).join('')}
      </div>
    </div>`).join('')
    : '<div style="text-align:center;color:var(--text-muted);padding:28px;">Chưa có biên bản giám sát</div>';
}

function openAddMonitoring() { openMonitoringModal(null); }

function openEditMonitoring(monId) {
  const all  = DB.getMonitoring();
  const mons = all[currentProject.id] || [];
  const m    = mons.find(x => x.id === monId);
  if (!m) return;
  openMonitoringModal(m);
}

function openMonitoringModal(m) {
  qs('#mon-id').value      = m ? m.id : '';
  qs('#mon-date').value    = m ? m.date : '';
  qs('#mon-content').value = m ? m.content : '';
  qs('#modal-mon-title').textContent = m ? 'Sửa biên bản giám sát' : 'Thêm biên bản giám sát';
  openModal('modal-monitoring');
}

function saveMonitoring() {
  const content = qs('#mon-content').value.trim();
  if (!content) { showToast('Vui lòng nhập nội dung!', 'error'); return; }

  const id    = currentProject.id;
  const all   = DB.getMonitoring();
  if (!all[id]) all[id] = [];

  const monId = parseInt(qs('#mon-id').value) || 0;
  const date  = qs('#mon-date').value || new Date().toISOString().slice(0, 10);

  if (monId) {
    const idx = all[id].findIndex(m => m.id === monId);
    all[id][idx] = { ...all[id][idx], date, content };
    DB.addAuditLog('Nguyễn Thanh', 'UPDATE', 'Giám sát', `Cập nhật biên bản ngày ${fmtDate(date)}`, 'update');
  } else {
    all[id].unshift({ id: DB.nextId(all[id]), date, content, files: [] });
    DB.addAuditLog('Nguyễn Thanh', 'CREATE', 'Giám sát', `Thêm biên bản giám sát ngày ${fmtDate(date)}`, 'create');
  }

  DB.saveMonitoring(all);
  closeModal('modal-monitoring');
  renderMonitoringTab(id);
  showToast('Đã lưu biên bản giám sát!', 'ok');
}

function confirmDeleteMonitoring(monId) {
  openConfirm('Xóa biên bản giám sát này?', 'Hành động không thể hoàn tác.', () => {
    const all = DB.getMonitoring();
    const id  = currentProject.id;
    all[id]   = (all[id] || []).filter(m => m.id !== monId);
    DB.saveMonitoring(all);
    renderMonitoringTab(id);
    showToast('Đã xóa biên bản.', 'ok');
  });
}

/* ── Audit detail in project ── */
function renderAuditDetailTab() {
  const logs = DB.getAuditLogs().slice(0, 10);
  qs('#audit-detail-list').innerHTML = logs.map(logEntryHTML).join('') || '<div style="text-align:center;color:var(--text-muted);padding:28px;">Chưa có nhật ký</div>';
}

/* ============================================================
   UNITS
   ============================================================ */
function renderUnits() {
  renderBeneficiaries();
  renderContractors();
}

function renderBeneficiaries() {
  const list = DB.getBeneficiaries();
  qs('#beneficiary-tbody').innerHTML = list.length ? list.map(b => `
    <tr>
      <td><strong>${b.name}</strong></td>
      <td class="money">${b.mst}</td>
      <td>${b.address}</td>
      <td>${b.phone || '—'}</td>
      <td>${b.synced ? '<span class="badge badge-progress">✓ Đã sync</span>' : '<span class="badge badge-pending">Chưa sync</span>'}</td>
      <td>
        <div class="td-actions">
          <button class="btn btn-outline btn-sm" onclick="openEditBeneficiary(${b.id})">Sửa</button>
          <button class="btn btn-danger btn-sm" onclick="confirmDeleteBeneficiary(${b.id})">Xóa</button>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="6" class="empty-row">Chưa có đơn vị thụ hưởng</td></tr>`;
}

function renderContractors() {
  const list = DB.getContractors();
  qs('#contractor-tbody').innerHTML = list.length ? list.map(c => `
    <tr>
      <td><strong>${c.name}</strong></td>
      <td class="money">${c.mst}</td>
      <td>${c.field}</td>
      <td>${c.status === 'active' ? '<span class="badge badge-progress">Hoạt động</span>' : '<span class="badge badge-draft">Tạm dừng</span>'}</td>
      <td>
        <div class="td-actions">
          <button class="btn btn-outline btn-sm" onclick="openEditContractor(${c.id})">Sửa</button>
          <button class="btn btn-danger btn-sm" onclick="confirmDeleteContractor(${c.id})">Xóa</button>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="5" class="empty-row">Chưa có đơn vị thi công</td></tr>`;
}

/* Beneficiary CRUD */
function openAddBeneficiary()   { openBeneficiaryModal(null); }
function openEditBeneficiary(id) {
  const b = DB.getBeneficiaries().find(x => x.id === id);
  if (!b) return;
  openBeneficiaryModal(b);
}
function openBeneficiaryModal(b) {
  qs('#ben-id').value      = b ? b.id : '';
  qs('#ben-name').value    = b ? b.name : '';
  qs('#ben-mst').value     = b ? b.mst : '';
  qs('#ben-address').value = b ? b.address : '';
  qs('#ben-phone').value   = b ? (b.phone || '') : '';
  qs('#modal-ben-title').textContent = b ? 'Sửa đơn vị thụ hưởng' : 'Thêm đơn vị thụ hưởng';
  openModal('modal-beneficiary');
}
function saveBeneficiary() {
  const name = qs('#ben-name').value.trim();
  if (!name) { showToast('Vui lòng nhập tên!', 'error'); return; }
  const list = DB.getBeneficiaries();
  const id   = parseInt(qs('#ben-id').value) || 0;
  const obj  = { id: id || DB.nextId(list), name, mst: qs('#ben-mst').value.trim(), address: qs('#ben-address').value.trim(), phone: qs('#ben-phone').value.trim(), synced: false };
  if (id) { const idx = list.findIndex(x => x.id === id); list[idx] = { ...list[idx], ...obj }; }
  else list.push(obj);
  DB.saveBeneficiaries(list);
  closeModal('modal-beneficiary');
  renderBeneficiaries();
  showToast('Đã lưu đơn vị thụ hưởng!', 'ok');
}
function confirmDeleteBeneficiary(id) {
  const b = DB.getBeneficiaries().find(x => x.id === id);
  openConfirm(`Xóa "<span class="confirm-name">${b?.name}</span>"?`, '', () => {
    DB.saveBeneficiaries(DB.getBeneficiaries().filter(x => x.id !== id));
    renderBeneficiaries();
    showToast('Đã xóa đơn vị thụ hưởng.');
  });
}

/* Contractor CRUD */
function openAddContractor()    { openContractorModal(null); }
function openEditContractor(id) {
  const c = DB.getContractors().find(x => x.id === id);
  if (!c) return;
  openContractorModal(c);
}
function openContractorModal(c) {
  qs('#con-id').value     = c ? c.id : '';
  qs('#con-name').value   = c ? c.name : '';
  qs('#con-mst').value    = c ? c.mst : '';
  qs('#con-field').value  = c ? c.field : '';
  qs('#con-status').value = c ? c.status : 'active';
  qs('#modal-con-title').textContent = c ? 'Sửa đơn vị thi công' : 'Thêm đơn vị thi công';
  openModal('modal-contractor');
}
function saveContractor() {
  const name = qs('#con-name').value.trim();
  if (!name) { showToast('Vui lòng nhập tên!', 'error'); return; }
  const list = DB.getContractors();
  const id   = parseInt(qs('#con-id').value) || 0;
  const obj  = { id: id || DB.nextId(list), name, mst: qs('#con-mst').value.trim(), field: qs('#con-field').value.trim(), status: qs('#con-status').value };
  if (id) { const idx = list.findIndex(x => x.id === id); list[idx] = obj; }
  else list.push(obj);
  DB.saveContractors(list);
  closeModal('modal-contractor');
  renderContractors();
  showToast('Đã lưu đơn vị thi công!', 'ok');
}
function confirmDeleteContractor(id) {
  const c = DB.getContractors().find(x => x.id === id);
  openConfirm(`Xóa "<span class="confirm-name">${c?.name}</span>"?`, '', () => {
    DB.saveContractors(DB.getContractors().filter(x => x.id !== id));
    renderContractors();
    showToast('Đã xóa đơn vị thi công.');
  });
}

/* ============================================================
   PRODUCTS
   ============================================================ */
function renderProducts() {
  const list = DB.getProducts();
  qs('#products-tbody').innerHTML = list.length ? list.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td>${p.unit}</td>
      <td>${p.field}</td>
      <td><span class="money" style="color:var(--gold);font-weight:700;">${p.score} ⭐</span></td>
      <td>${resultBadge(p.result)}</td>
      <td>
        <div class="td-actions">
          <button class="btn btn-outline btn-sm" onclick="openEditProduct(${p.id})">Sửa</button>
          <button class="btn btn-danger btn-sm" onclick="confirmDeleteProduct(${p.id})">Xóa</button>
          <button class="btn btn-primary btn-sm" onclick="showToast('Đã bình chọn!','ok')">Bình chọn</button>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="6" class="empty-row">Chưa có sản phẩm</td></tr>`;
}

function openAddProduct()    { openProductModal(null); }
function openEditProduct(id) {
  const p = DB.getProducts().find(x => x.id === id);
  if (!p) return;
  openProductModal(p);
}
function openProductModal(p) {
  qs('#prod-id').value          = p ? p.id : '';
  qs('#prod-name').value        = p ? p.name : '';
  qs('#prod-unit').value        = p ? p.unit : '';
  qs('#prod-field').value       = p ? p.field : 'Thủ công mỹ nghệ';
  qs('#prod-score').value       = p ? p.score : '';
  qs('#prod-result').value      = p ? p.result : 'Đang xét';
  qs('#prod-description').value = p ? p.description : '';
  qs('#modal-prod-title').textContent = p ? 'Sửa sản phẩm' : 'Đăng ký sản phẩm dự thi';
  openModal('modal-product');
}
function saveProduct() {
  const name = qs('#prod-name').value.trim();
  if (!name) { showToast('Vui lòng nhập tên sản phẩm!', 'error'); return; }
  const list = DB.getProducts();
  const id   = parseInt(qs('#prod-id').value) || 0;
  const obj  = { id: id || DB.nextId(list), name, unit: qs('#prod-unit').value.trim(), field: qs('#prod-field').value, score: parseFloat(qs('#prod-score').value) || 0, result: qs('#prod-result').value, description: qs('#prod-description').value.trim() };
  if (id) { const idx = list.findIndex(x => x.id === id); list[idx] = obj; }
  else list.push(obj);
  DB.saveProducts(list);
  closeModal('modal-product');
  renderProducts();
  showToast('Đã lưu sản phẩm!', 'ok');
}
function confirmDeleteProduct(id) {
  const p = DB.getProducts().find(x => x.id === id);
  openConfirm(`Xóa sản phẩm "<span class="confirm-name">${p?.name}</span>"?`, '', () => {
    DB.saveProducts(DB.getProducts().filter(x => x.id !== id));
    renderProducts();
    showToast('Đã xóa sản phẩm.', 'ok');
  });
}

/* ============================================================
   CONFERENCES
   ============================================================ */
function renderConferences() {
  const list = DB.getConferences();
  qs('#conferences-tbody').innerHTML = list.length ? list.map(c => `
    <tr>
      <td><strong>${c.name}</strong></td>
      <td>${fmtDate(c.date)}</td>
      <td>${c.location}</td>
      <td>${c.attendees}</td>
      <td>${confStatusBadge(c.status)}</td>
      <td>
        <div class="td-actions">
          <button class="btn btn-outline btn-sm" onclick="openEditConference(${c.id})">Sửa</button>
          <button class="btn btn-danger btn-sm" onclick="confirmDeleteConference(${c.id})">Xóa</button>
        </div>
      </td>
    </tr>`).join('') : `<tr><td colspan="6" class="empty-row">Chưa có hội nghị</td></tr>`;
}

function openAddConference()    { openConferenceModal(null); }
function openEditConference(id) {
  const c = DB.getConferences().find(x => x.id === id);
  if (!c) return;
  openConferenceModal(c);
}
function openConferenceModal(c) {
  qs('#conf-id').value        = c ? c.id : '';
  qs('#conf-name').value      = c ? c.name : '';
  qs('#conf-date').value      = c ? c.date : '';
  qs('#conf-location').value  = c ? c.location : '';
  qs('#conf-attendees').value = c ? c.attendees : '';
  qs('#conf-status').value    = c ? c.status : 'Lên kế hoạch';
  qs('#modal-conf-title').textContent = c ? 'Sửa hội nghị' : 'Thêm hội nghị mới';
  openModal('modal-conference');
}
function saveConference() {
  const name = qs('#conf-name').value.trim();
  if (!name) { showToast('Vui lòng nhập tên hội nghị!', 'error'); return; }
  const list = DB.getConferences();
  const id   = parseInt(qs('#conf-id').value) || 0;
  const obj  = { id: id || DB.nextId(list), name, date: qs('#conf-date').value, location: qs('#conf-location').value.trim(), attendees: parseInt(qs('#conf-attendees').value) || 0, status: qs('#conf-status').value };
  if (id) { const idx = list.findIndex(x => x.id === id); list[idx] = obj; }
  else list.push(obj);
  DB.saveConferences(list);
  closeModal('modal-conference');
  renderConferences();
  showToast('Đã lưu hội nghị!', 'ok');
}
function confirmDeleteConference(id) {
  const c = DB.getConferences().find(x => x.id === id);
  openConfirm(`Xóa hội nghị "<span class="confirm-name">${c?.name}</span>"?`, '', () => {
    DB.saveConferences(DB.getConferences().filter(x => x.id !== id));
    renderConferences();
    showToast('Đã xóa hội nghị.', 'ok');
  });
}

/* ============================================================
   INDICATORS
   ============================================================ */
function renderIndicators() {
  const ind = DB.getIndicators();
  qs('#ind-dn').textContent  = ind.dn_hotro;
  qs('#ind-ld').textContent  = ind.lao_dong.toLocaleString('vi-VN');
  qs('#ind-mm').textContent  = ind.may_moc;
  qs('#ind-gt').textContent  = ind.gia_tri;

  qs('#ind-bar-dn').style.width = Math.min(100, Math.round(ind.dn_hotro / ind.target_dn * 100)) + '%';
  qs('#ind-bar-ld').style.width = Math.min(100, Math.round(ind.lao_dong / ind.target_ld * 100)) + '%';
  qs('#ind-bar-mm').style.width = Math.min(100, Math.round(ind.may_moc / ind.target_mm * 100)) + '%';

  qs('#ind-target-dn').textContent = `Mục tiêu: ${ind.target_dn} DN`;
  qs('#ind-target-ld').textContent = `Mục tiêu: ${ind.target_ld.toLocaleString('vi-VN')} người`;
  qs('#ind-target-mm').textContent = `Mục tiêu: ${ind.target_mm} máy`;
}

function openUpdateIndicator() {
  const ind = DB.getIndicators();
  qs('#ind-input-dn').value = ind.dn_hotro;
  qs('#ind-input-ld').value = ind.lao_dong;
  qs('#ind-input-mm').value = ind.may_moc;
  qs('#ind-input-gt').value = ind.gia_tri;
  qs('#ind-input-tdn').value = ind.target_dn;
  qs('#ind-input-tld').value = ind.target_ld;
  qs('#ind-input-tmm').value = ind.target_mm;
  openModal('modal-indicator');
}

function saveIndicator() {
  const ind = {
    dn_hotro:  parseInt(qs('#ind-input-dn').value) || 0,
    lao_dong:  parseInt(qs('#ind-input-ld').value) || 0,
    may_moc:   parseInt(qs('#ind-input-mm').value) || 0,
    gia_tri:   parseFloat(qs('#ind-input-gt').value) || 0,
    target_dn: parseInt(qs('#ind-input-tdn').value) || 150,
    target_ld: parseInt(qs('#ind-input-tld').value) || 1500,
    target_mm: parseInt(qs('#ind-input-tmm').value) || 100,
  };
  DB.saveIndicators(ind);
  DB.addAuditLog('Nguyễn Thanh', 'UPDATE', 'Chỉ số', 'Cập nhật chỉ số khuyến công', 'update');
  closeModal('modal-indicator');
  renderIndicators();
  showToast('Đã lưu chỉ số!', 'ok');
}

/* ============================================================
   REPORTS
   ============================================================ */
function initReports() {
  const projects = DB.getProjects();

  const ctx = qs('#chartBar');
  if (ctx._chart) ctx._chart.destroy();
  const advance = Array(12).fill(0), payment = Array(12).fill(0);
  const allFunding = DB.getFunding();
  Object.values(allFunding).forEach(txns => {
    txns.forEach(t => {
      const m = new Date(t.date).getMonth();
      if (!isNaN(m)) {
        if (t.type === 'Tạm ứng') advance[m] += Math.round(t.amount / 1e6);
        else payment[m] += Math.round(t.amount / 1e6);
      }
    });
  });
  ctx._chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'],
      datasets: [
        { label: 'Tạm ứng (tr.)', data: advance, backgroundColor: 'rgba(200,146,42,.7)' },
        { label: 'Thanh toán (tr.)', data: payment, backgroundColor: 'rgba(13,122,110,.7)' },
      ]
    },
    options: { plugins: { legend: { position: 'top' } }, scales: { y: { beginAtZero: true, grid: { color: '#f0f4f9' } }, x: { grid: { display: false } } } }
  });

  qs('#report-tbody').innerHTML = projects.map(p => `
    <tr>
      <td>${p.name}</td>
      <td style="font-size:12px;">${p.type.replace('Khuyến công ','')}</td>
      <td class="money">${fmt(p.budgetPlan)}</td>
      <td class="money">${p.budgetActual ? fmt(p.budgetActual) : '—'}</td>
      <td style="color:${p.budgetActual ? 'var(--teal)' : 'var(--text-muted)'};font-size:12px;">
        ${p.budgetActual ? Math.round(p.budgetActual / p.budgetPlan * 100) + '%' : 'N/A'}
      </td>
      <td>${statusBadge(p.status)}</td>
    </tr>`).join('');
}

/* ============================================================
   GIS MAP
   ============================================================ */
function initMap() {
  if (mapInstance) { mapInstance.remove(); mapInstance = null; }
  mapInstance = L.map('map-container').setView([10.9804, 106.6519], 11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
  }).addTo(mapInstance);

  const markers = [
    { name: 'Công ty TNHH ABC',           lat: 10.9804, lng: 106.6519, type: 'DN' },
    { name: 'HTX Thủ công mỹ nghệ',       lat: 10.9650, lng: 106.8000, type: 'DN' },
    { name: 'Hội nghị Kết nối DN 2025',   lat: 10.9500, lng: 106.7200, type: 'Hội nghị' },
    { name: 'Làng nghề Tân Vạn',          lat: 10.9900, lng: 106.7800, type: 'Sản phẩm' },
    { name: 'Cơ sở SX Minh Đức',          lat: 10.9100, lng: 106.9200, type: 'DN' },
    { name: 'Triển lãm CNNT',             lat: 10.9750, lng: 106.6800, type: 'Hội nghị' },
    { name: 'DN tư nhân Phúc Lợi',        lat: 10.8900, lng: 106.9500, type: 'DN' },
  ];
  const typeColors = { DN: '#0d7a6e', 'Hội nghị': '#c8922a', 'Sản phẩm': '#6366f1' };
  markers.forEach(m => {
    const color = typeColors[m.type] || '#666';
    const icon  = L.divIcon({
      html: `<div style="width:14px;height:14px;background:${color};border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);"></div>`,
      className: '', iconSize: [14, 14], iconAnchor: [7, 7]
    });
    L.marker([m.lat, m.lng], { icon }).addTo(mapInstance)
      .bindPopup(`<strong>${m.name}</strong><br><span style="font-size:12px;color:#666;">${m.type}</span>`);
  });
}

/* ============================================================
   AUDIT LOG
   ============================================================ */
function renderAuditLog() {
  const logs = DB.getAuditLogs();
  qs('#audit-log-container').innerHTML = logs.length
    ? logs.map(logEntryHTML).join('')
    : '<div style="text-align:center;color:var(--text-muted);padding:28px;">Chưa có nhật ký</div>';
}

function logEntryHTML(log) {
  const colorMap = { create: '#0d7a6e', update: '#c8922a', approve: '#22c55e', submit: '#6366f1', reject: '#ef4444', delete: '#ef4444' };
  const iconMap  = { create: '+', update: '↻', approve: '✓', submit: '→', reject: '✕', delete: '✕' };
  const color = colorMap[log.type] || '#64748b';
  return `
    <div class="log-entry">
      <div class="log-icon" style="background:${color}20;color:${color};">${iconMap[log.type] || '•'}</div>
      <div style="flex:1;">
        <div class="log-action">${log.action} – ${log.entity}</div>
        <div class="log-meta">${log.detail}</div>
        <div class="log-time">${log.user} • ${log.time}</div>
      </div>
    </div>`;
}

/* ============================================================
   TABS (project detail)
   ============================================================ */
function switchTabById(name) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  const btn = document.querySelector(`.tab-btn[data-tab="${name}"]`);
  if (btn) btn.classList.add('active');
  const panel = document.getElementById('tab-' + name);
  if (panel) panel.classList.add('active');
}

function switchTab(name, el) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  const panel = document.getElementById('tab-' + name);
  if (panel) panel.classList.add('active');
}

/* ============================================================
   MODALS
   ============================================================ */
function openModal(id)  { const el = document.getElementById(id); if (el) el.classList.add('open'); }
function closeModal(id) { const el = document.getElementById(id); if (el) el.classList.remove('open'); }

// Close on overlay click
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open');
});

/* ── Generic confirm modal ── */
let _confirmCallback = null;
function openConfirm(titleHTML, msgHTML, callback) {
  qs('#confirm-title').innerHTML = titleHTML;
  qs('#confirm-msg').innerHTML   = msgHTML;
  _confirmCallback = callback;
  openModal('modal-confirm');
}
function doConfirm() {
  closeModal('modal-confirm');
  if (_confirmCallback) _confirmCallback();
  _confirmCallback = null;
}

/* ============================================================
   DATA RESET
   ============================================================ */
function resetData() {
  openConfirm('Khôi phục dữ liệu mẫu?', 'Tất cả thay đổi sẽ bị mất và dữ liệu sẽ trở về trạng thái ban đầu.', () => {
    DB.reset();
    showToast('Đã khôi phục dữ liệu mẫu!', 'ok');
    showPage('dashboard');
  });
}

/* ============================================================
   UTILS
   ============================================================ */
function qs(sel) { return document.querySelector(sel); }

function fmt(n) { return (n || 0).toLocaleString('vi-VN'); }

function fmtBillion(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + ' tỷ';
  if (n >= 1e6) return (n / 1e6).toFixed(0) + ' tr.';
  return fmt(n);
}

function fmtDate(d) {
  if (!d) return '—';
  if (d.includes('/')) return d;
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function clearForm(formId) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.querySelectorAll('input, select, textarea').forEach(el => { if (el.type !== 'hidden') el.value = typeof el.options !== 'undefined' ? el.options[0].value : ''; });
}

const STATUS_MAP = {
  DRAFT:            ['badge-draft',     'Nháp'],
  PENDING_APPROVAL: ['badge-pending',   'Chờ duyệt'],
  APPROVED:         ['badge-approved',  'Đã duyệt'],
  IN_PROGRESS:      ['badge-progress',  'Đang thực hiện'],
  COMPLETED:        ['badge-completed', 'Hoàn thành'],
  CLOSED:           ['badge-closed',    'Đã đóng'],
  REJECTED:         ['badge-rejected',  'Bị từ chối'],
};
function statusBadge(status) {
  const [cls, label] = STATUS_MAP[status] || ['badge-draft', status];
  return `<span class="badge ${cls}">${label}</span>`;
}

function resultBadge(r) {
  const m = { 'Giải Nhất': 'badge-completed', 'Giải Nhì': 'badge-approved', 'Giải Ba': 'badge-progress', 'Đang xét': 'badge-pending' };
  return `<span class="badge ${m[r] || 'badge-draft'}">${r}</span>`;
}

function confStatusBadge(s) {
  const m = { 'Đã diễn ra': 'badge-completed', 'Đang chuẩn bị': 'badge-progress', 'Lên kế hoạch': 'badge-draft' };
  return `<span class="badge ${m[s] || 'badge-draft'}">${s}</span>`;
}

let toastTimeoutId;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show' + (type ? ' ' + type : '');
  clearTimeout(toastTimeoutId);
  toastTimeoutId = setTimeout(() => t.className = '', 3000);
}
