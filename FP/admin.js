// Check Admin Authentication
function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    const user = JSON.parse(currentUser);
    if (!user.isAdmin) {
        window.location.href = 'dashboard.html';
    }
}

// Switch Tabs
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');

    // Load tab data
    if (tabName === 'dashboard') {
        loadDashboard();
    } else if (tabName === 'transactions') {
        loadAllTransactions();
    } else if (tabName === 'fraud') {
        loadFraudAlerts();
    } else if (tabName === 'refunds') {
        loadRefunds();
    } else if (tabName === 'users') {
        loadUsers();
    }
}

// Load Dashboard
function loadDashboard() {
    showLoader('Loading dashboard...');

    setTimeout(() => {
        const users = getAllUsers();
        const transactions = getAllTransactions();
        const fraudLogs = getAllFraudLogs();

        document.getElementById('totalUsers').textContent = users.length - 1; // Exclude admin

        let successCount = 0;
        let totalVolume = 0;
        let blockedCount = 0;
        let lowRisk = 0, mediumRisk = 0, highRisk = 0;

        transactions.forEach(t => {
            if (t.status === 'Success') {
                successCount++;
                totalVolume += t.amount;
            } else {
                blockedCount++;
            }

            if (t.riskLevel === 'LOW') lowRisk++;
            else if (t.riskLevel === 'MEDIUM') mediumRisk++;
            else if (t.riskLevel === 'HIGH') highRisk++;
        });

        document.getElementById('totalTransactions').textContent = transactions.length;
        document.getElementById('totalVolume').textContent = totalVolume.toFixed(2);
        document.getElementById('blockedTransactions').textContent = blockedCount;

        // Risk bars
        const total = lowRisk + mediumRisk + highRisk || 1;
        document.getElementById('lowRiskCount').textContent = lowRisk;
        document.getElementById('mediumRiskCount').textContent = mediumRisk;
        document.getElementById('highRiskCount').textContent = highRisk;
        document.getElementById('lowRiskBar').style.width = ((lowRisk / total) * 100) + '%';
        document.getElementById('mediumRiskBar').style.width = ((mediumRisk / total) * 100) + '%';
        document.getElementById('highRiskBar').style.width = ((highRisk / total) * 100) + '%';

        // Top fraud reasons
        const reasonCounts = {};
        fraudLogs.forEach(log => {
            log.fraudReasons.forEach(reason => {
                reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
            });
        });

        const topReasons = Object.entries(reasonCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        const reasonsList = document.getElementById('topFraudReasons');
        if (topReasons.length > 0) {
            reasonsList.innerHTML = topReasons.map(([reason, count]) =>
                `<li class="flex justify-between"><span>${reason}</span><span class="font-semibold text-red-600">${count}</span></li>`
            ).join('');
        }

        hideLoader();
    }, 1000);
}

// Load All Transactions
function loadAllTransactions() {
    showLoader('Loading transactions...');

    setTimeout(() => {
        const transactions = getAllTransactions();
        const table = document.getElementById('allTransactionsTable');

        if (transactions.length === 0) {
            table.innerHTML = '<tr><td colspan="7" class="px-6 py-8 text-center text-gray-500">No transactions</td></tr>';
            hideLoader();
            return;
        }

        table.innerHTML = transactions.reverse().map(t => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-3 font-mono text-sm">${t.transactionId}</td>
                <td class="px-6 py-3 text-sm">${t.senderEmail}</td>
                <td class="px-6 py-3 text-sm">${t.receiverEmail}</td>
                <td class="px-6 py-3 text-right font-semibold">₹${t.amount.toFixed(2)}</td>
                <td class="px-6 py-3">
                    <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        t.status === 'Success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }">
                        ${t.status}
                    </span>
                </td>
                <td class="px-6 py-3">
                    <span class="inline-block px-2 py-1 rounded text-xs font-semibold ${
                        t.riskLevel === 'HIGH' ? 'bg-red-100 text-red-800' :
                        t.riskLevel === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                    }">
                        ${t.riskLevel}
                    </span>
                </td>
                <td class="px-6 py-3 text-xs text-gray-600">${t.timestamp}</td>
            </tr>
        `).join('');

        hideLoader();
    }, 1000);
}

// Load Fraud Alerts
function loadFraudAlerts() {
    showLoader('Loading fraud alerts...');

    setTimeout(() => {
        const fraudLogs = getAllFraudLogs();
        const table = document.getElementById('fraudAlertsTable');

        if (fraudLogs.length === 0) {
            table.innerHTML = '<tr><td colspan="6" class="px-6 py-8 text-center text-gray-500">No fraud alerts - System is secure!</td></tr>';
            hideLoader();
            return;
        }

        table.innerHTML = fraudLogs.reverse().map(f => `
            <tr class="hover:bg-red-50 cursor-pointer transition" onclick="showFraudDetails('${JSON.stringify(f).replace(/'/g, "&apos;")}')">
                <td class="px-6 py-3 font-mono text-sm font-semibold text-blue-600">${f.transactionId}</td>
                <td class="px-6 py-3 text-sm">${f.senderEmail}</td>
                <td class="px-6 py-3 font-semibold">₹${f.amount.toFixed(2)}</td>
                <td class="px-6 py-3">
                    <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        f.riskLevel === 'HIGH' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                    }">
                        ${f.riskLevel}
                    </span>
                </td>
                <td class="px-6 py-3 text-sm">
                    <div class="text-xs space-y-1">
                        ${f.fraudReasons.slice(0, 2).map(r => `<div class="text-gray-600">• ${r}</div>`).join('')}
                        ${f.fraudReasons.length > 2 ? `<div class="text-blue-600 font-semibold">+${f.fraudReasons.length - 2} more...</div>` : ''}
                    </div>
                </td>
                <td class="px-6 py-3 text-xs text-gray-600">${f.timestamp}</td>
            </tr>
        `).join('');

        hideLoader();
    }, 1000);
}

// Show Fraud Details Modal
function showFraudDetails(fraudJson) {
    try {
        const f = JSON.parse(fraudJson);
        
        document.getElementById('fraudModalTxnId').textContent = f.transactionId;
        document.getElementById('fraudModalSender').textContent = f.senderEmail;
        document.getElementById('fraudModalReceiver').textContent = f.receiverEmail;
        document.getElementById('fraudModalAmount').textContent = '₹' + f.amount.toFixed(2);
        document.getElementById('fraudModalTimestamp').textContent = f.timestamp;
        
        // Risk Level Badge
        const riskBadge = document.getElementById('fraudModalRisk');
        riskBadge.textContent = f.riskLevel;
        riskBadge.className = f.riskLevel === 'HIGH' 
            ? 'text-lg font-bold text-red-600' 
            : 'text-lg font-bold text-yellow-600';
        
        // Fraud Reasons
        const reasonsDiv = document.getElementById('fraudModalReasons');
        reasonsDiv.innerHTML = f.fraudReasons.map(r => `
            <div class="bg-red-50 border-l-4 border-red-500 p-3 rounded">
                <p class="text-red-800 font-semibold">✗ ${r}</p>
            </div>
        `).join('');
        
        document.getElementById('fraudDetailsModal').classList.remove('hidden');
    } catch (e) {
        alert('Error loading fraud details');
    }
}

// Close Fraud Details Modal
function closeFraudModal() {
    document.getElementById('fraudDetailsModal').classList.add('hidden');
}

// Load Users
function loadUsers() {
    showLoader('Loading users...');

    setTimeout(() => {
        try {
            const users = getAllUsers();
            const table = document.getElementById('usersTable');

            if (!table) {
                console.error('usersTable not found');
                hideLoader();
                return;
            }

            const normalUsers = users.filter(u => !u.isAdmin);

            if (normalUsers.length === 0) {
                table.innerHTML = '<tr><td colspan="7" class="px-6 py-8 text-center text-gray-500">No users registered</td></tr>';
                hideLoader();
                return;
            }

            table.innerHTML = normalUsers.map(u => `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-3 font-semibold">${u.name || 'N/A'}</td>
                    <td class="px-6 py-3 text-sm">${u.email || 'N/A'}</td>
                    <td class="px-6 py-3 text-sm">${u.mobile || 'N/A'}</td>
                    <td class="px-6 py-3 text-right font-semibold">₹${(u.balance || 0).toFixed(2)}</td>
                    <td class="px-6 py-3 font-mono text-sm">${u.accountNumber || 'N/A'}</td>
                    <td class="px-6 py-3">
                        <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                            ✓ Active
                        </span>
                    </td>
                    <td class="px-6 py-3">
                        <button onclick="viewUserDetails('${u.email}')" class="text-blue-600 hover:underline font-semibold text-sm">
                            View Details
                        </button>
                    </td>
                </tr>
            `).join('');

            hideLoader();
        } catch (e) {
            console.error('Error loading users:', e);
            hideLoader();
            document.getElementById('usersTable').innerHTML = '<tr><td colspan="7" class="px-6 py-8 text-center text-red-500">Error loading users</td></tr>';
        }
    }, 1000);
}

// View User Details
function viewUserDetails(email) {
    try {
        const user = findUserByEmail(email);
        if (!user) {
            alert('User not found');
            return;
        }

        const transactions = getAllTransactions();
        const fraudLogs = getAllFraudLogs();

        const userTransactions = transactions.filter(t => t.senderEmail === email || t.receiverEmail === email);
        const userFraud = fraudLogs.filter(f => f.senderEmail === email);

        const details = `
=== User Details ===
Name: ${user.name}
Email: ${user.email}
Mobile: ${user.mobile}
Account: ${user.accountNumber}
Balance: ₹${user.balance.toFixed(2)}
Joined: ${user.createdAt}

Transactions: ${userTransactions.length}
- Successful: ${userTransactions.filter(t => t.status === 'Success').length}
- Blocked: ${userTransactions.filter(t => t.status === 'Blocked').length}

Fraud Alerts: ${userFraud.length}
        `;
        alert(details);
    } catch (e) {
        console.error('Error viewing user details:', e);
        alert('Error loading user details. Check console for details.');
    }
}

// ==================== REFUND MANAGEMENT ====================

// Load Refund Requests
function loadRefunds() {
    showLoader('Loading refund requests...');

    setTimeout(() => {
        const refunds = getAllRefundRequests();
        const logs = getAllRefundLogs();

        // Count by status
        let pending = 0, approved = 0, rejected = 0, expired = 0;
        refunds.forEach(r => {
            if (r.status === 'Pending Approval') pending++;
            else if (r.status === 'Approved') approved++;
            else if (r.status === 'Rejected') rejected++;
            else if (r.status === 'Expired') expired++;
        });

        document.getElementById('pendingRefundCount').textContent = pending;
        document.getElementById('approvedRefundCount').textContent = approved;
        document.getElementById('rejectedRefundCount').textContent = rejected;
        document.getElementById('expiredRefundCount').textContent = expired;

        // Display refund requests table
        const table = document.getElementById('refundsTable');
        if (refunds.length === 0) {
            table.innerHTML = '<tr><td colspan="8" class="px-6 py-8 text-center text-gray-500">No refund requests</td></tr>';
        } else {
            table.innerHTML = refunds.reverse().map(r => {
                let actionButton = '';
                if (r.status === 'Pending Approval') {
                    actionButton = `
                        <div class="flex gap-1">
                            <button onclick="openAdminRefundActionModal('${JSON.stringify(r).replace(/'/g, "&apos;")}')" class="bg-purple-500 hover:bg-purple-600 text-white px-2 py-1 rounded text-xs transition">
                                ⚙️ Action
                            </button>
                            <button onclick="viewRefundDetail('${JSON.stringify(r).replace(/'/g, "&apos;")}')" class="bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded text-xs transition">
                                📋 View
                            </button>
                        </div>
                    `;
                } else {
                    actionButton = `<button onclick="viewRefundDetail('${JSON.stringify(r).replace(/'/g, "&apos;")}')" class="bg-gray-500 hover:bg-gray-600 text-white px-2 py-1 rounded text-xs transition">View</button>`;
                }

                return `
                    <tr class="hover:bg-purple-50 transition">
                        <td class="px-6 py-3 font-mono text-sm text-purple-600">${r.refundId}</td>
                        <td class="px-6 py-3 text-sm">${r.senderEmail}</td>
                        <td class="px-6 py-3 text-sm">${r.receiverEmail}</td>
                        <td class="px-6 py-3 text-right font-semibold">₹${r.amount.toFixed(2)}</td>
                        <td class="px-6 py-3">
                            <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                                r.status === 'Approved' ? 'bg-green-100 text-green-800' :
                                r.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                                r.status === 'Expired' ? 'bg-gray-100 text-gray-800' :
                                'bg-yellow-100 text-yellow-800'
                            }">
                                ${r.status}
                            </span>
                        </td>
                        <td class="px-6 py-3 text-sm text-gray-600">${r.requestedAt}</td>
                        <td class="px-6 py-3 text-sm text-gray-600">${r.reason.substring(0, 40)}...</td>
                        <td class="px-6 py-3 text-xs">${actionButton}</td>
                    </tr>
                `;
            }).join('');
        }

        // Display audit logs table
        const logsTable = document.getElementById('refundLogsTable');
        if (logs.length === 0) {
            logsTable.innerHTML = '<tr><td colspan="5" class="px-6 py-8 text-center text-gray-500">No audit logs</td></tr>';
        } else {
            logsTable.innerHTML = logs.reverse().slice(0, 50).map(log => `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-3 font-mono text-sm text-gray-600">${log.logId}</td>
                    <td class="px-6 py-3 text-sm font-semibold">
                        ${log.action === 'REQUEST_CREATED' ? '📋 Request Created' :
                          log.action === 'REFUND_APPROVED' ? '✅ Approved' :
                          log.action === 'REFUND_REJECTED' ? '❌ Rejected' :
                          log.action === 'REFUND_EXPIRED' ? '⏰ Expired' : log.action}
                    </td>
                    <td class="px-6 py-3 text-sm">${log.userEmail}</td>
                    <td class="px-6 py-3 text-sm text-gray-600">${log.description}</td>
                    <td class="px-6 py-3 text-sm text-gray-600">${log.timestamp}</td>
                </tr>
            `).join('');
        }

        hideLoader();
    }, 1000);
}

// View Refund Detail
function viewRefundDetail(refundJson) {
    try {
        const r = JSON.parse(refundJson);
        const detail = `
🔄 REFUND REQUEST DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Refund ID: ${r.refundId}
Transaction ID: ${r.transactionId}
Status: ${r.status}

📤 FROM: ${r.senderEmail}
📥 TO: ${r.receiverEmail}

Amount: ₹${r.amount.toFixed(2)}
Reason: ${r.reason}

📅 Requested: ${r.requestedAt}
⏰ Expires: ${r.expiryTime}
${r.respondedAt ? `✓ Responded: ${r.respondedAt}` : ''}
${r.approvedBy ? `✓ Approved by: ${r.approvedBy}` : ''}
${r.rejectedBy ? `✗ Rejected by: ${r.rejectedBy}` : ''}
        `;
        alert(detail);
    } catch (e) {
        alert('Error loading refund details');
    }
}

// ==================== ADMIN REFUND MANAGEMENT ====================

// Open Admin Refund Action Modal
function openAdminRefundActionModal(refundJson) {
    try {
        const r = JSON.parse(refundJson);
        window.adminRefundInAction = r;
        
        document.getElementById('adminRefundSender').textContent = r.senderEmail;
        document.getElementById('adminRefundReceiver').textContent = r.receiverEmail;
        document.getElementById('adminRefundAmount').textContent = '₹' + r.amount.toFixed(2);
        document.getElementById('adminRefundReason').textContent = r.reason;
        document.getElementById('adminRefundNotes').value = '';
        
        document.getElementById('adminRefundActionModal').classList.remove('hidden');
    } catch (e) {
        alert('Error loading refund for admin action');
    }
}

// Admin Approve Refund
function adminApproveRefund() {
    if (!window.adminRefundInAction) return;
    
    const notes = document.getElementById('adminRefundNotes').value.trim();
    const refundId = window.adminRefundInAction.refundId;
    
    showLoader('Admin approving refund...');
    
    setTimeout(() => {
        // Call approve refund function
        const result = approveRefund(refundId);
        
        if (result.success) {
            // Add admin notes to audit log
            const adminUser = JSON.parse(localStorage.getItem('currentUser'));
            logRefundAction('ADMIN_APPROVED', result.refund.transactionId, adminUser.email, `Admin override: Approved refund. Notes: ${notes}`, notes);
            
            hideLoader();
            alert('✅ Refund approved by admin!\n\nSender: ' + result.refund.senderEmail + '\nAmount: ₹' + result.refund.amount.toFixed(2));
            closeAdminRefundModal();
            loadRefunds();
        } else {
            hideLoader();
            alert('❌ Error: ' + result.message);
        }
    }, 1500);
}

// Admin Reject Refund
function adminRejectRefund() {
    if (!window.adminRefundInAction) return;
    
    const notes = document.getElementById('adminRefundNotes').value.trim();
    const refundId = window.adminRefundInAction.refundId;
    
    if (!notes) {
        alert('Please add notes explaining why you are rejecting this refund');
        return;
    }
    
    showLoader('Admin rejecting refund...');
    
    setTimeout(() => {
        // Call reject refund function
        const result = rejectRefund(refundId, 'Admin Override: ' + notes);
        
        if (result.success) {
            // Add admin action to audit log
            const adminUser = JSON.parse(localStorage.getItem('currentUser'));
            logRefundAction('ADMIN_REJECTED', result.refund.transactionId, adminUser.email, `Admin override: Rejected refund. Reason: ${notes}`, notes);
            
            hideLoader();
            alert('✅ Refund rejected by admin!\n\nSender: ' + result.refund.senderEmail + '\n₹' + result.refund.amount.toFixed(2) + ' remains with receiver');
            closeAdminRefundModal();
            loadRefunds();
        } else {
            hideLoader();
            alert('❌ Error: ' + result.message);
        }
    }, 1500);
}

// Close Admin Refund Action Modal
function closeAdminRefundModal() {
    window.adminRefundInAction = null;
    document.getElementById('adminRefundActionModal').classList.add('hidden');
    document.getElementById('adminRefundNotes').value = '';
}

// Logout
function logout() {
    if (confirm('Logout from admin panel?')) {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadDashboard();
});
