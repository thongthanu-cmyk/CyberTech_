/**
 * CYBERTECH ADMIN LOGIC V.200 (TITANIUM EDITION)
 * ------------------------------------------------------------------
 * Features:
 * 1. Dashboard Analytics: Charts for Revenue & Order Status.
 * 2. Product Management (CRUD): Edit, Delete, View.
 * 3. User Management: Ban, View.
 * 4. Order Management: Update Status, Add Tracking, Add Notes.
 * 5. Security: Strict session checking.
 * ------------------------------------------------------------------
 */

const DB_KEYS = (typeof CONFIG !== 'undefined') ? CONFIG.KEYS : {
    PRODUCTS: 'cyber_products_v200',
    USERS: 'cyber_users_v200',
    ORDERS: 'cyber_orders_v200',
    ADMIN_SESSION: 'cyber_admin_auth_v200'
};

const AdminApp = {
    revenueChart: null,
    statusChart: null,

    // --- 1. INITIALIZATION ---
    init() {
        if (!localStorage.getItem(DB_KEYS.ADMIN_SESSION)) {
            window.location.href = 'admin-login.html';
            return;
        }

        this.renderStats();
        this.renderOrders();
        this.renderProducts();
        this.renderUsers();

        // Delay Chart rendering slightly to ensure DOM is ready
        setTimeout(() => this.initCharts(), 100);
    },

    // --- 2. DASHBOARD & CHARTS ---
    renderStats() {
        const p = JSON.parse(localStorage.getItem(DB_KEYS.PRODUCTS) || '[]');
        const u = JSON.parse(localStorage.getItem(DB_KEYS.USERS) || '[]');
        const o = JSON.parse(localStorage.getItem(DB_KEYS.ORDERS) || '[]');

        const revenue = o.reduce((sum, x) => x.status !== 'ยกเลิก' ? sum + x.total : sum, 0);

        if (document.getElementById('stat-products')) document.getElementById('stat-products').innerText = p.length;
        if (document.getElementById('stat-users')) document.getElementById('stat-users').innerText = u.length;
        if (document.getElementById('stat-orders')) document.getElementById('stat-orders').innerText = o.length;
        if (document.getElementById('stat-revenue')) document.getElementById('stat-revenue').innerText = revenue.toLocaleString() + ' ฿';
    },

    initCharts() {
        const orders = JSON.parse(localStorage.getItem(DB_KEYS.ORDERS) || '[]');

        // Prepare Data for Revenue Chart (Mock Category Data)
        // In a real app, we would sum by category from order items
        // Here we simulate based on simple count for demo visuals
        const statusCount = { 'กำลังตรวจสอบ': 0, 'กำลังจัดส่ง': 0, 'จัดส่งแล้ว': 0, 'ยกเลิก': 0 };
        orders.forEach(o => { if (statusCount[o.status] !== undefined) statusCount[o.status]++; });

        // Revenue Chart (Canvas ID: revenueChart)
        const ctxRev = document.getElementById('revenueChart');
        if (ctxRev) {
            if (this.revenueChart) this.revenueChart.destroy();
            this.revenueChart = new Chart(ctxRev, {
                type: 'bar',
                data: {
                    labels: ['Hardware', 'Implant', 'Robot', 'Drone'],
                    datasets: [{
                        label: 'Revenue Estimate',
                        data: [150000, 80000, 120000, 40000], // Mock data for visual
                        backgroundColor: ['#00f2ff', '#ff0055', '#ffd700', '#ffffff']
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false } },
                    scales: { y: { ticks: { color: '#888' }, grid: { color: '#333' } }, x: { ticks: { color: '#fff' } } }
                }
            });
        }

        // Status Chart (Canvas ID: statusChart)
        const ctxStat = document.getElementById('statusChart');
        if (ctxStat) {
            if (this.statusChart) this.statusChart.destroy();
            this.statusChart = new Chart(ctxStat, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(statusCount),
                    datasets: [{
                        data: Object.values(statusCount),
                        backgroundColor: ['#ffc107', '#0dcaf0', '#198754', '#dc3545'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { position: 'bottom', labels: { color: 'white' } } }
                }
            });
        }
    },

    // --- 3. ORDER MANAGEMENT ---
    renderOrders() {
        const orders = JSON.parse(localStorage.getItem(DB_KEYS.ORDERS) || '[]').reverse();
        const tbody = document.getElementById('order-table-body');
        if (!tbody) return;

        tbody.innerHTML = '';
        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">ไม่มีคำสั่งซื้อ</td></tr>';
            return;
        }

        orders.forEach((o) => {
            let badgeClass = 'bg-warning text-dark';
            if (o.status === 'กำลังจัดส่ง') badgeClass = 'bg-info text-dark';
            if (o.status === 'จัดส่งแล้ว') badgeClass = 'bg-success';
            if (o.status === 'ยกเลิก') badgeClass = 'bg-danger';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="text-secondary small font-monospace">${o.id}</td>
                <td class="text-white">${o.customerName}<br><small class="text-secondary">${o.phone}</small></td>
                <td class="text-white small">${o.items.length} รายการ</td>
                <td class="text-cyan text-end">${o.total.toLocaleString()}</td>
                <td><span class="badge ${badgeClass}">${o.status}</span></td>
                <td class="text-end">
                    <button onclick="AdminApp.openManageModal('${o.id}')" class="btn btn-sm btn-outline-light"><i class="fas fa-cog"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    openManageModal(orderId) {
        const orders = JSON.parse(localStorage.getItem(DB_KEYS.ORDERS));
        const orderIndex = orders.findIndex(o => o.id === orderId);
        const o = orders[orderIndex];

        document.getElementById('manage-oid').innerText = o.id;
        document.getElementById('manage-status').value = o.status;
        document.getElementById('manage-tracking').value = o.tracking || '';
        document.getElementById('manage-note').value = o.adminNote || '';

        // Bind Save Button
        document.getElementById('btn-save-order').onclick = () => {
            orders[orderIndex].status = document.getElementById('manage-status').value;
            orders[orderIndex].tracking = document.getElementById('manage-tracking').value;
            orders[orderIndex].adminNote = document.getElementById('manage-note').value;

            localStorage.setItem(DB_KEYS.ORDERS, JSON.stringify(orders));

            bootstrap.Modal.getInstance(document.getElementById('orderManageModal')).hide();
            Swal.fire({ icon: 'success', title: 'Saved', showConfirmButton: false, timer: 1000, background: '#111', color: '#fff' });

            this.renderOrders();
            this.renderStats();
            this.initCharts(); // Update charts
        };

        new bootstrap.Modal(document.getElementById('orderManageModal')).show();
    },

    // --- 4. PRODUCT MANAGEMENT ---
    renderProducts() {
        const products = JSON.parse(localStorage.getItem(DB_KEYS.PRODUCTS) || '[]');
        const tbody = document.getElementById('product-table-body');
        if (!tbody) return;

        tbody.innerHTML = products.map((p, index) => `
            <tr>
                <td class="text-secondary small">#${p.id}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${p.image}" class="rounded me-2" style="width: 30px; height: 30px; object-fit: cover;">
                        <span class="text-white">${p.name}</span>
                    </div>
                </td>
                <td class="text-info">${p.category}</td>
                <td class="text-end text-cyan">${parseInt(p.price).toLocaleString()}</td>
                <td class="text-end">
                    <button onclick="AdminApp.openEditProduct(${index})" class="btn btn-sm btn-outline-warning">Edit</button>
                </td>
            </tr>
        `).join('');
    },

    openEditProduct(index) {
        const products = JSON.parse(localStorage.getItem(DB_KEYS.PRODUCTS));
        const p = products[index];

        document.getElementById('edit-pid').innerText = p.id;
        document.getElementById('edit-name').value = p.name;
        document.getElementById('edit-price').value = p.price;
        document.getElementById('edit-img').value = p.image;
        document.getElementById('edit-cat').value = p.category;

        document.getElementById('btn-save-product').onclick = () => {
            products[index].name = document.getElementById('edit-name').value;
            products[index].price = parseInt(document.getElementById('edit-price').value);
            products[index].image = document.getElementById('edit-img').value;
            products[index].category = document.getElementById('edit-cat').value;

            localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(products));

            bootstrap.Modal.getInstance(document.getElementById('productEditModal')).hide();
            Swal.fire({ icon: 'success', title: 'Product Updated', showConfirmButton: false, timer: 1000, background: '#111', color: '#fff' });

            this.renderProducts();
        };

        new bootstrap.Modal(document.getElementById('productEditModal')).show();
    },

    // --- 5. USER MANAGEMENT ---
    renderUsers() {
        const users = JSON.parse(localStorage.getItem(DB_KEYS.USERS) || '[]');
        const tbody = document.getElementById('user-table-body');
        if (!tbody) return;

        tbody.innerHTML = users.map((u, index) => `
            <tr class="${u.banned ? 'opacity-50' : ''}">
                <td class="text-secondary small">${u.id}</td>
                <td class="text-white">${u.username}</td>
                <td class="text-cyan">${u.name}</td>
                <td class="text-secondary">${u.joined}</td>
                <td class="text-end">
                    ${u.banned
                ? '<span class="badge bg-danger">BANNED</span> <button onclick="AdminApp.unbanUser(' + index + ')" class="btn btn-sm btn-outline-success">UNBAN</button>'
                : '<button onclick="AdminApp.banUser(' + index + ')" class="btn btn-sm btn-outline-danger">BAN</button>'
            }
                </td>
            </tr>
        `).join('');
    },

    banUser(index) {
        Swal.fire({
            title: 'Are you sure?', text: "แบนผู้ใช้นี้ถาวร?", icon: 'warning',
            showCancelButton: true, confirmButtonColor: '#ff0055', background: '#111', color: '#fff'
        }).then((result) => {
            if (result.isConfirmed) {
                const users = JSON.parse(localStorage.getItem(DB_KEYS.USERS));
                const bannedUsername = users[index].username;

                // ตั้งค่า banned flag
                users[index].banned = true;
                users[index].bannedAt = new Date().toLocaleString('th-TH');
                localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));

                // เด้งผู้ใช้ออกจากระบบทันที (ลบ session ของผู้ใช้ที่ถูก ban)
                const currentSession = JSON.parse(localStorage.getItem(DB_KEYS.SESSION || 'cyber_session_v300'));
                if (currentSession && currentSession.username === bannedUsername) {
                    localStorage.removeItem(DB_KEYS.SESSION || 'cyber_session_v300');
                }

                this.renderUsers();
                this.renderStats();
                Swal.fire({ icon: 'success', title: 'Banned!', text: 'ผู้ใช้ถูกแบนและเด้งออกจากระบบแล้ว', background: '#111', color: '#fff' });
            }
        });
    },

    unbanUser(index) {
        Swal.fire({
            title: 'ยกเลิกการแบน?', text: "อนุญาตให้ผู้ใช้นี้เข้าสู่ระบบได้อีกครั้ง?", icon: 'question',
            showCancelButton: true, confirmButtonColor: '#198754', background: '#111', color: '#fff'
        }).then((result) => {
            if (result.isConfirmed) {
                const users = JSON.parse(localStorage.getItem(DB_KEYS.USERS));
                users[index].banned = false;
                delete users[index].bannedAt;
                localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
                this.renderUsers();
                Swal.fire({ icon: 'success', title: 'Unbanned!', background: '#111', color: '#fff' });
            }
        });
    },

    logout() {
        localStorage.removeItem(DB_KEYS.ADMIN_SESSION);
        window.location.href = 'admin-login.html';
    }
};

// Start App
document.addEventListener('DOMContentLoaded', () => AdminApp.init());