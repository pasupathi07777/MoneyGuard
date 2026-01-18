// Check Authentication
function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    const user = JSON.parse(currentUser);
    if (user.isAdmin) {
        window.location.href = 'admin.html';
    }
}

// Display Dashboard Info
function displayDashboard() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    const fraudLogs = JSON.parse(localStorage.getItem('fraudLogs')) || [];
    
    // Get fresh balance from users array (not stale currentUser)
    const users = getAllUsers();
    const freshUser = users.find(u => u.email === currentUser.email);
    const actualBalance = freshUser ? freshUser.balance : currentUser.balance;

    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userBalance').textContent = actualBalance.toFixed(2);
    document.getElementById('userAccountNumber').textContent = currentUser.accountNumber;

    // Count transactions for this user
    const userTransactions = transactions.filter(t => 
        (t.senderEmail === currentUser.email || t.receiverEmail === currentUser.email) && 
        t.status === 'Success'
    );
    document.getElementById('totalTransactions').textContent = userTransactions.length;

    // Count fraud alerts for this user
    const userFraudAlerts = fraudLogs.filter(f => 
        f.senderEmail === currentUser.email
    );
    document.getElementById('fraudAlerts').textContent = userFraudAlerts.length;

    // Display recent transactions
    displayRecentTransactions(currentUser.email, transactions);
    
    // Display refund notifications for receiver
    displayRefundNotifications(currentUser.email);
    
    // Auto-check for expired refunds every 10 seconds
    checkAndExpireRefunds();
    setInterval(checkAndExpireRefunds, 10000);
}

// Display Recent Transactions
function displayRecentTransactions(email, transactions) {
    const recentDiv = document.getElementById('recentTransactions');
    const userTransactions = transactions.filter(t => 
        t.senderEmail === email || t.receiverEmail === email
    ).slice(-5).reverse();

    if (userTransactions.length === 0) {
        recentDiv.innerHTML = '<p class="text-gray-500 text-center py-8">No transactions yet</p>';
        return;
    }

    recentDiv.innerHTML = userTransactions.map(t => `
        <div class="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
            <div class="flex-1">
                <p class="font-semibold text-gray-900">
                    ${t.senderEmail === email ? '📤 Sent' : '📥 Received'} ₹${t.amount}
                </p>
                <p class="text-sm text-gray-600">
                    ${t.senderEmail === email ? 'To: ' + t.receiverEmail : 'From: ' + t.senderEmail}
                </p>
                <p class="text-xs text-gray-500">${t.timestamp}</p>
            </div>
            <div class="text-right">
                <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                    t.status === 'Success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }">
                    ${t.status}
                </span>
            </div>
        </div>
    `).join('');
}

// Logout
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }
}

// ==================== REFUND NOTIFICATION SYSTEM ====================

// Display Refund Notifications for Receiver
function displayRefundNotifications(receiverEmail) {
    const pendingRefunds = getPendingRefundsForReceiver(receiverEmail);
    const notificationsDiv = document.getElementById('refundNotifications');
    const sectionDiv = document.getElementById('refundNotificationsSection');
    
    if (pendingRefunds.length === 0) {
        sectionDiv.classList.add('hidden');
        return;
    }
    
    sectionDiv.classList.remove('hidden');
    
    notificationsDiv.innerHTML = pendingRefunds.map(refund => {
        const remainingTime = getRemainingRefundTime(refund.expiryTime);
        const expiredClass = remainingTime <= 0 ? 'opacity-50' : '';
        
        return `
            <div class="bg-gradient-to-r from-purple-50 to-blue-50 border-l-4 border-purple-500 p-4 rounded-lg ${expiredClass}">
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <p class="font-semibold text-gray-900">Refund Request from <span class="text-purple-600">${refund.senderEmail}</span></p>
                        <p class="text-sm text-gray-600">Transaction ID: ${refund.transactionId}</p>
                    </div>
                    <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800">Pending</span>
                </div>
                
                <div class="grid grid-cols-3 gap-3 mb-4">
                    <div>
                        <p class="text-xs text-gray-600">AMOUNT</p>
                        <p class="text-lg font-bold text-red-600">₹${refund.amount.toFixed(2)}</p>
                    </div>
                    <div>
                        <p class="text-xs text-gray-600">REASON</p>
                        <p class="text-sm text-gray-700">${refund.reason.substring(0, 30)}...</p>
                    </div>
                    <div>
                        <p class="text-xs text-gray-600">TIME LEFT</p>
                        <p class="text-sm font-semibold ${remainingTime <= 60 ? 'text-red-600' : 'text-gray-700'}">${formatRefundTime(remainingTime)}</p>
                    </div>
                </div>
                
                <div class="flex gap-2">
                    <button onclick="openRefundApprovalModal('${refund.refundId}', '${refund.senderEmail}', '${refund.amount}', '${refund.reason.replace(/'/g, "&apos;")}')" class="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-semibold transition">
                        ✅ Approve Refund
                    </button>
                    <button onclick="quickRejectRefund('${refund.refundId}')" class="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-semibold transition">
                        ❌ Reject Request
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Get remaining refund time in seconds
function getRemainingRefundTime(expiryTimeStr) {
    const expiryTime = new Date(expiryTimeStr);
    const now = new Date();
    const secondsRemaining = Math.floor((expiryTime - now) / 1000);
    return Math.max(0, secondsRemaining);
}

// Format refund time for display
function formatRefundTime(seconds) {
    if (seconds <= 0) return 'Expired';
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

// Open refund approval modal
function openRefundApprovalModal(refundId, senderEmail, amount, reason) {
    window.activeRefundId = refundId;
    window.activeRefundRequest = { refundId, senderEmail, amount, reason };
    
    document.getElementById('refundApprovalSender').textContent = senderEmail;
    document.getElementById('refundApprovalAmount').textContent = '₹' + parseFloat(amount).toFixed(2);
    document.getElementById('refundApprovalReason').textContent = reason;
    
    // Start countdown for this modal
    startRefundApprovalCountdown(refundId);
    
    document.getElementById('refundApprovalModal').classList.remove('hidden');
}

// Start countdown in approval modal
function startRefundApprovalCountdown(refundId) {
    const requests = getAllRefundRequests();
    const refund = requests.find(r => r.refundId === refundId);
    
    if (!refund) return;
    
    const updateTimer = () => {
        const remaining = getRemainingRefundTime(refund.expiryTime);
        document.getElementById('refundApprovalTimeRemaining').textContent = formatRefundTime(remaining);
        
        if (remaining <= 0) {
            closeRefundApprovalModal();
            alert('Refund request has expired!');
            displayRefundNotifications(JSON.parse(localStorage.getItem('currentUser')).email);
        } else {
            setTimeout(updateTimer, 1000);
        }
    };
    
    updateTimer();
}

// Approve refund request
function approveRefundRequest() {
    if (!window.activeRefundId) return;
    
    showLoader('Processing refund approval...');
    
    setTimeout(() => {
        const result = approveRefund(window.activeRefundId);
        hideLoader();
        
        if (result.success) {
            alert('✅ Refund approved!\n\nTransaction has been reversed. The sender will receive ₹' + result.refund.amount.toFixed(2));
            closeRefundApprovalModal();
            displayDashboard();
        } else {
            alert('❌ Error: ' + result.message);
        }
    }, 1500);
}

// Reject refund request
function rejectRefundRequest() {
    if (!window.activeRefundId) return;
    
    const reason = prompt('Reason for rejection (optional):', '');
    
    if (reason === null) return; // User cancelled
    
    showLoader('Processing refund rejection...');
    
    setTimeout(() => {
        const result = rejectRefund(window.activeRefundId, reason);
        hideLoader();
        
        if (result.success) {
            alert('✅ Refund request rejected.\n\nThe sender has been notified.');
            closeRefundApprovalModal();
            displayDashboard();
        } else {
            alert('❌ Error: ' + result.message);
        }
    }, 1500);
}

// Quick reject from notifications
function quickRejectRefund(refundId) {
    if (confirm('Are you sure you want to reject this refund request?')) {
        showLoader('Rejecting refund...');
        
        setTimeout(() => {
            const result = rejectRefund(refundId, 'Rejected by receiver');
            hideLoader();
            
            if (result.success) {
                alert('✅ Refund request rejected.');
                displayDashboard();
            } else {
                alert('❌ Error: ' + result.message);
            }
        }, 1000);
    }
}

// Close refund approval modal
function closeRefundApprovalModal() {
    window.activeRefundId = null;
    document.getElementById('refundApprovalModal').classList.add('hidden');
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    displayDashboard();
});
