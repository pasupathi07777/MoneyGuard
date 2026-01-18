// Shared Utility Functions

function showLoader(text = "Loading...") {
    document.getElementById('loaderText').textContent = text;
    document.getElementById('loader').classList.add('active');
}

function hideLoader() {
    document.getElementById('loader').classList.remove('active');
}

function showError(elementId, message) {
    const errorEl = document.getElementById(elementId);
    const inputEl = document.getElementById(elementId.replace('Error', ''));
    if (errorEl) errorEl.textContent = message;
    if (inputEl) inputEl.classList.add('input-error');
}

function clearError(elementId) {
    const errorEl = document.getElementById(elementId);
    const inputEl = document.getElementById(elementId.replace('Error', ''));
    if (errorEl) errorEl.textContent = '';
    if (inputEl) inputEl.classList.remove('input-error');
}

function clearAllErrors() {
    document.querySelectorAll('.error-message')?.forEach(el => el.textContent = '');
    document.querySelectorAll('input, textarea')?.forEach(el => el.classList.remove('input-error'));
}

// Get all users
function getAllUsers() {
    return JSON.parse(localStorage.getItem('users')) || [];
}

// Save users
function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

// Get all transactions
function getAllTransactions() {
    return JSON.parse(localStorage.getItem('transactions')) || [];
}

// Save transactions
function saveTransactions(transactions) {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Get all fraud logs
function getAllFraudLogs() {
    return JSON.parse(localStorage.getItem('fraudLogs')) || [];
}

// Save fraud logs
function saveFraudLogs(fraudLogs) {
    localStorage.setItem('fraudLogs', JSON.stringify(fraudLogs));
}

// Find user by email
function findUserByEmail(email) {
    return getAllUsers().find(u => u.email === email);
}

// FRAUD DETECTION ENGINE - Core Logic
function detectFraud(sender, receiver, amount) {
    const fraudReasons = [];
    const transactions = getAllTransactions();
    const fraudLogs = getAllFraudLogs();

    // RULE 1: Check daily transfer limit (Max ₹100,000 per day)
    const today = new Date().toDateString();
    const todayTransactions = transactions.filter(t => 
        t.senderEmail === sender.email && 
        new Date(t.timestamp).toDateString() === today &&
        t.status === 'Success'
    );
    const todayTotal = todayTransactions.reduce((sum, t) => sum + t.amount, 0);
    
    if (todayTotal + amount > 100000) {
        fraudReasons.push(`Daily transfer limit exceeded. Today: ₹${todayTotal.toFixed(2)}, Remaining: ₹${(100000 - todayTotal).toFixed(2)}`);
    }

    // RULE 2: Check transfer frequency (Max 5 transfers per hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentTransfers = transactions.filter(t =>
        t.senderEmail === sender.email &&
        new Date(t.timestamp) > oneHourAgo &&
        t.status === 'Success'
    );

    if (recentTransfers.length >= 5) {
        fraudReasons.push('Too many transfers in a short time. Try again later.');
    }

    // RULE 3: Check if amount exceeds 5x average transaction
    const senderTransactions = transactions.filter(t => 
        t.senderEmail === sender.email && 
        t.status === 'Success'
    );
    
    if (senderTransactions.length > 0) {
        const avgAmount = senderTransactions.reduce((sum, t) => sum + t.amount, 0) / senderTransactions.length;
        if (amount > avgAmount * 5 && amount > 50000) {
            fraudReasons.push(`Unusual high transfer amount. Your average: ₹${avgAmount.toFixed(2)}`);
        }
    }

    // RULE 4: Check if sender balance is sufficient (prevent negative balance)
    if (sender.balance < amount) {
        fraudReasons.push('Insufficient balance');
    }

    // RULE 5: Check for duplicate transfers in last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const duplicateTransfer = transactions.find(t =>
        t.senderEmail === sender.email &&
        t.receiverEmail === receiver.email &&
        t.amount === amount &&
        new Date(t.timestamp) > fiveMinutesAgo
    );

    if (duplicateTransfer) {
        fraudReasons.push('Duplicate transfer detected within 5 minutes');
    }

    // RULE 6: Check if receiver is blocked by sender
    if (sender.blockedUsers && sender.blockedUsers.includes(receiver.email)) {
        fraudReasons.push('You have blocked this user');
    }

    // Return fraud detection result
    return {
        isFraud: fraudReasons.length > 0,
        reasons: fraudReasons,
        riskLevel: fraudReasons.length > 2 ? 'HIGH' : fraudReasons.length > 0 ? 'MEDIUM' : 'LOW'
    };
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
}

// Format date
function formatDate(date) {
    return new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(date));
}

// ==================== REFUND MANAGEMENT SYSTEM ====================

// Get all refund requests
function getAllRefundRequests() {
    return JSON.parse(localStorage.getItem('refundRequests')) || [];
}

// Save refund requests
function saveRefundRequests(requests) {
    localStorage.setItem('refundRequests', JSON.stringify(requests));
}

// Get all refund audit logs
function getAllRefundLogs() {
    return JSON.parse(localStorage.getItem('refundLogs')) || [];
}

// Save refund audit logs
function saveRefundLogs(logs) {
    localStorage.setItem('refundLogs', JSON.stringify(logs));
}

// Create a new refund request
function createRefundRequest(transactionId, senderEmail, receiverEmail, amount, reason = '') {
    const requests = getAllRefundRequests();
    const timestamp = new Date().toLocaleString('en-IN');
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Check if refund already exists for this transaction
    if (requests.find(r => r.transactionId === transactionId)) {
        return { success: false, message: 'Refund request already exists for this transaction' };
    }

    const refundRequest = {
        refundId: 'REF-' + Date.now(),
        transactionId,
        senderEmail,
        receiverEmail,
        amount,
        reason,
        status: 'Pending Approval',
        requestedAt: timestamp,
        expiryTime: expiryTime.toLocaleString('en-IN'),
        respondedAt: null,
        approvedBy: null,
        rejectedBy: null
    };

    requests.push(refundRequest);
    saveRefundRequests(requests);

    // Log the action
    logRefundAction('REQUEST_CREATED', transactionId, senderEmail, 'Refund request initiated', reason);

    return { success: true, refundId: refundRequest.refundId, expiryTime };
}

// Get refund request by transaction ID
function getRefundRequestByTransaction(transactionId) {
    const requests = getAllRefundRequests();
    return requests.find(r => r.transactionId === transactionId);
}

// Check if refund request has expired
function hasRefundExpired(refundId) {
    const requests = getAllRefundRequests();
    const refund = requests.find(r => r.refundId === refundId);
    
    if (!refund) return false;
    if (refund.status !== 'Pending Approval') return false;

    const expiryTime = new Date(refund.expiryTime);
    const now = new Date();

    return now > expiryTime;
}

// Process auto-expiry of refund requests
function checkAndExpireRefunds() {
    const requests = getAllRefundRequests();
    const transactions = getAllTransactions();
    let updated = false;

    requests.forEach(refund => {
        if (refund.status === 'Pending Approval' && hasRefundExpired(refund.refundId)) {
            // Update refund request status
            refund.status = 'Expired';
            refund.respondedAt = new Date().toLocaleString('en-IN');

            // Update transaction status
            const txn = transactions.find(t => t.transactionId === refund.transactionId);
            if (txn) {
                txn.refundStatus = 'Expired';
            }

            logRefundAction('REFUND_EXPIRED', refund.transactionId, refund.senderEmail, 'Refund window expired - auto expired', '');
            updated = true;
        }
    });

    if (updated) {
        saveRefundRequests(requests);
        saveTransactions(transactions);
    }
}

// Approve refund request
function approveRefund(refundId) {
    const requests = getAllRefundRequests();
    const transactions = getAllTransactions();
    const users = getAllUsers();

    const refund = requests.find(r => r.refundId === refundId);
    if (!refund) return { success: false, message: 'Refund not found' };

    if (refund.status !== 'Pending Approval') {
        return { success: false, message: 'Refund request is no longer pending' };
    }

    if (hasRefundExpired(refundId)) {
        refund.status = 'Expired';
        saveRefundRequests(requests);
        return { success: false, message: 'Refund window has expired' };
    }

    // Update refund status
    refund.status = 'Approved';
    refund.respondedAt = new Date().toLocaleString('en-IN');
    refund.approvedBy = refund.receiverEmail;

    // Find the original transaction
    const txn = transactions.find(t => t.transactionId === refund.transactionId);
    if (!txn) return { success: false, message: 'Original transaction not found' };

    // Reverse the transaction
    const sender = users.find(u => u.email === refund.senderEmail);
    const receiver = users.find(u => u.email === refund.receiverEmail);

    if (!sender || !receiver) {
        return { success: false, message: 'Sender or receiver not found' };
    }

    // Transfer money back
    sender.balance += refund.amount;
    receiver.balance -= refund.amount;

    // Update transaction status
    txn.status = 'Refunded';
    txn.refundStatus = 'Approved';
    txn.refundedAt = new Date().toLocaleString('en-IN');

    // Create reverse transaction
    const reverseTransaction = {
        transactionId: 'TXN-REV-' + Date.now(),
        senderEmail: refund.receiverEmail,
        receiverEmail: refund.senderEmail,
        amount: refund.amount,
        status: 'Success',
        riskLevel: 'LOW',
        timestamp: new Date().toLocaleString('en-IN'),
        type: 'Refund',
        originalTransactionId: refund.transactionId,
        fraudReasons: [],
        reason: 'Refund approved'
    };
    transactions.push(reverseTransaction);

    saveRefundRequests(requests);
    saveTransactions(transactions);
    saveUsers(users);

    logRefundAction('REFUND_APPROVED', refund.transactionId, refund.receiverEmail, 'Refund approved and reversed', '');

    return { success: true, message: 'Refund approved successfully', refund };
}

// Reject refund request
function rejectRefund(refundId, reason = '') {
    const requests = getAllRefundRequests();
    const transactions = getAllTransactions();

    const refund = requests.find(r => r.refundId === refundId);
    if (!refund) return { success: false, message: 'Refund not found' };

    if (refund.status !== 'Pending Approval') {
        return { success: false, message: 'Refund request is no longer pending' };
    }

    if (hasRefundExpired(refundId)) {
        refund.status = 'Expired';
        saveRefundRequests(requests);
        return { success: false, message: 'Refund window has expired' };
    }

    // Update refund status
    refund.status = 'Rejected';
    refund.respondedAt = new Date().toLocaleString('en-IN');
    refund.rejectedBy = refund.receiverEmail;

    // Update transaction status
    const txn = transactions.find(t => t.transactionId === refund.transactionId);
    if (txn) {
        txn.refundStatus = 'Rejected';
    }

    saveRefundRequests(requests);
    saveTransactions(transactions);

    logRefundAction('REFUND_REJECTED', refund.transactionId, refund.receiverEmail, 'Refund rejected', reason);

    return { success: true, message: 'Refund rejected successfully', refund };
}

// Get pending refund requests for a user (as receiver)
function getPendingRefundsForReceiver(receiverEmail) {
    const requests = getAllRefundRequests();
    return requests.filter(r => 
        r.receiverEmail === receiverEmail && 
        r.status === 'Pending Approval' &&
        !hasRefundExpired(r.refundId)
    );
}

// Get refund requests for a transaction (for sender)
function getRefundRequestsForSender(senderEmail) {
    const requests = getAllRefundRequests();
    return requests.filter(r => r.senderEmail === senderEmail);
}

// Log refund actions for audit
function logRefundAction(action, transactionId, userEmail, description, details) {
    const logs = getAllRefundLogs();
    logs.push({
        logId: 'LOG-' + Date.now(),
        action,
        transactionId,
        userEmail,
        description,
        details,
        timestamp: new Date().toLocaleString('en-IN')
    });
    saveRefundLogs(logs);
}
