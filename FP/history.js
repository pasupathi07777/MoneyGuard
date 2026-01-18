// Check Authentication
function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
    }
}

// Initialize refund timer
window.refundTimeRemaining = 600; // 10 minutes in seconds
let refundTimerInterval = null;

// Display Transaction History
function displayTransactionHistory() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const transactions = getAllTransactions();

    // Filter user transactions
    const userTransactions = transactions.filter(t =>
        t.senderEmail === currentUser.email || t.receiverEmail === currentUser.email
    ).reverse();

    // Display stats
    displayStats(currentUser.email, transactions);

    // Display transactions
    const table = document.getElementById('transactionsTable');
    if (userTransactions.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="9" class="px-6 py-8 text-center text-gray-500">
                    No transactions yet
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = userTransactions.map(t => {
        const isOutgoing = t.senderEmail === currentUser.email;
        const refund = getRefundRequestByTransaction(t.transactionId);
        let refundButton = '';
        const amountVal = Number(t.amount) || 0;

        // Show refund button for sent transactions that are successful and don't have existing refund
        if (isOutgoing && t.status === 'Success' && !refund) {
            refundButton = `<button onclick="initiateRefundRequest('${t.transactionId}', '${t.amount}', '${t.receiverEmail}')" class="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded transition">💰 Claim Refund</button>`;
        } else if (refund && isOutgoing) {
            // Show refund status if refund exists
            const statusColor = refund.status === 'Approved' ? 'green' : refund.status === 'Rejected' ? 'red' : refund.status === 'Expired' ? 'gray' : 'yellow';
            refundButton = `<span class="text-xs font-semibold text-${statusColor}-600">✓ Refund: ${refund.status}</span>`;
        }

        return `
            <tr class="hover:bg-gray-50 transition">
                <td class="px-6 py-4 font-mono text-sm text-gray-600">${t.transactionId}</td>
                <td class="px-6 py-4">
                    <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                        isOutgoing ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                    }">
                        ${isOutgoing ? '📤 Sent' : '📥 Received'}
                    </span>
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">${isOutgoing ? t.receiverEmail : t.senderEmail}</td>
                    <td class="px-6 py-4 text-right font-semibold text-gray-900">
                    <span class="${isOutgoing ? 'text-red-600' : 'text-green-600'}">
                        ${isOutgoing ? '-' : '+'}₹${amountVal.toFixed(2)}
                    </span>
                </td>
                <td class="px-6 py-4">
                    <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                        t.status === 'Success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }">
                        ${t.status === 'Success' ? '✓ ' : '✗ '}${t.status}
                    </span>
                </td>
                <td class="px-6 py-4">
                    <span class="inline-block px-2 py-1 rounded text-xs font-semibold ${
                        t.riskLevel === 'HIGH' ? 'bg-red-100 text-red-800' :
                        t.riskLevel === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                    }">
                        ${t.riskLevel}
                    </span>
                </td>
                <td class="px-6 py-4 text-sm text-gray-600">${t.timestamp}</td>
                <td class="px-6 py-4 text-sm text-gray-600">${t.purpose || '-'}</td>
                <td class="px-6 py-4 text-sm">${refundButton || '-'}</td>
            </tr>
        `;
    }).join('');
}

// Display Statistics
function displayStats(email, transactions) {
    let totalSent = 0, countSent = 0;
    let totalReceived = 0, countReceived = 0;
    let blockedCount = 0;

    transactions.forEach(t => {
        if (t.senderEmail === email && t.status === 'Success') {
            totalSent += t.amount;
            countSent++;
        }
        if (t.receiverEmail === email && t.status === 'Success') {
            totalReceived += t.amount;
            countReceived++;
        }
        if (t.senderEmail === email && t.status === 'Blocked') {
            blockedCount++;
        }
    });

    document.getElementById('totalSent').textContent = totalSent.toFixed(2);
    document.getElementById('countSent').textContent = countSent;
    document.getElementById('totalReceived').textContent = totalReceived.toFixed(2);
    document.getElementById('countReceived').textContent = countReceived;
    document.getElementById('blockedCount').textContent = blockedCount;
}

// Apply Filter
function applyFilter() {
    showLoader('Filtering transactions...');

    setTimeout(() => {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const transactions = getAllTransactions();
        const filterType = document.getElementById('filterType').value;
        const filterStatus = document.getElementById('filterStatus').value;

        let filtered = transactions.filter(t =>
            t.senderEmail === currentUser.email || t.receiverEmail === currentUser.email
        );

        if (filterType === 'sent') {
            filtered = filtered.filter(t => t.senderEmail === currentUser.email);
        } else if (filterType === 'received') {
            filtered = filtered.filter(t => t.receiverEmail === currentUser.email);
        }

        if (filterStatus) {
            filtered = filtered.filter(t => t.status === filterStatus);
        }

        hideLoader();

        // Display filtered results
        const table = document.getElementById('transactionsTable');
        if (filtered.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="9" class="px-6 py-8 text-center text-gray-500">
                        No transactions found
                    </td>
                </tr>
            `;
            return;
        }

        table.innerHTML = filtered.reverse().map(t => {
            const isOutgoing = t.senderEmail === currentUser.email;
            const refund = getRefundRequestByTransaction(t.transactionId);
            let refundButton = '';
            const amountVal = Number(t.amount) || 0;

            // Show refund button for sent transactions that are successful and don't have existing refund
            if (isOutgoing && t.status === 'Success' && !refund) {
                refundButton = `<button onclick="initiateRefundRequest('${t.transactionId}', '${t.amount}', '${t.receiverEmail}')" class="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded transition">💰 Claim Refund</button>`;
            } else if (refund && isOutgoing) {
                // Show refund status if refund exists
                const statusColor = refund.status === 'Approved' ? 'green' : refund.status === 'Rejected' ? 'red' : refund.status === 'Expired' ? 'gray' : 'yellow';
                refundButton = `<span class="text-xs font-semibold text-${statusColor}-600">✓ Refund: ${refund.status}</span>`;
            }

            return `
                <tr class="hover:bg-gray-50 transition">
                    <td class="px-6 py-4 font-mono text-sm text-gray-600">${t.transactionId}</td>
                    <td class="px-6 py-4">
                        <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                            isOutgoing ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                        }">
                            ${isOutgoing ? '📤 Sent' : '📥 Received'}
                        </span>
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-900">${isOutgoing ? t.receiverEmail : t.senderEmail}</td>
                    <td class="px-6 py-4 text-right font-semibold text-gray-900">
                        <span class="${isOutgoing ? 'text-red-600' : 'text-green-600'}">
                            ${isOutgoing ? '-' : '+'}₹${amountVal.toFixed(2)}
                        </span>
                    </td>
                    <td class="px-6 py-4">
                        <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                            t.status === 'Success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }">
                            ${t.status === 'Success' ? '✓ ' : '✗ '}${t.status}
                        </span>
                    </td>
                    <td class="px-6 py-4">
                        <span class="inline-block px-2 py-1 rounded text-xs font-semibold ${
                            t.riskLevel === 'HIGH' ? 'bg-red-100 text-red-800' :
                            t.riskLevel === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                        }">
                            ${t.riskLevel}
                        </span>
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-600">${t.timestamp}</td>
                    <td class="px-6 py-4 text-sm text-gray-600">${t.purpose || '-'}</td>
                    <td class="px-6 py-4 text-sm">${refundButton || '-'}</td>
                </tr>
            `;
        }).join('');
    }, 800);
}

// Display Fraud Logs
function displayFraudLogs() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const fraudLogs = getAllFraudLogs();

    const userFraudLogs = fraudLogs.filter(f => f.senderEmail === currentUser.email);

    const table = document.getElementById('fraudTable');
    if (userFraudLogs.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="px-6 py-8 text-center text-gray-500">
                    No fraud alerts - Your account is safe!
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = userFraudLogs.map(f => `
        <tr class="hover:bg-red-50 transition">
            <td class="px-6 py-4 font-mono text-sm text-gray-600">${f.transactionId}</td>
            <td class="px-6 py-4 font-semibold text-gray-900">₹${f.amount.toFixed(2)}</td>
            <td class="px-6 py-4">
                <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                    f.riskLevel === 'HIGH' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                }">
                    ${f.riskLevel} RISK
                </span>
            </td>
            <td class="px-6 py-4 text-sm">
                <ul class="space-y-1">
                    ${f.fraudReasons.map(r => `<li class="text-gray-700">• ${r}</li>`).join('')}
                </ul>
            </td>
            <td class="px-6 py-4 text-sm text-gray-600">${f.timestamp}</td>
        </tr>
    `).join('');
}

// Logout
function logout() {
    if (confirm('Logout?')) {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }
}

// ==================== REFUND MANAGEMENT FUNCTIONS ====================

// Initiate refund request
function initiateRefundRequest(transactionId, amount, receiverEmail) {
    // Clear any existing timer
    if (refundTimerInterval) {
        clearTimeout(refundTimerInterval);
    }
    
    window.refundData = { transactionId, amount, receiverEmail };
    
    document.getElementById('refundTxnId').textContent = transactionId;
    document.getElementById('refundAmount').textContent = '₹' + parseFloat(amount).toFixed(2);
    document.getElementById('refundReason').value = '';
    document.getElementById('charCount').textContent = '0';
    
    // Reset time remaining to 10:00 (600 seconds)
    window.refundTimeRemaining = 600;
    
    document.getElementById('refundRequestModal').classList.remove('hidden');
    
    // Start the timer
    updateRefundTimer();
}

// Update refund timer display
function updateRefundTimer() {
    if (!document.getElementById('timeRemaining')) return; // Exit if modal is closed
    
    const minutes = Math.floor(window.refundTimeRemaining / 60);
    const seconds = window.refundTimeRemaining % 60;
    const timeStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    document.getElementById('timeRemaining').textContent = timeStr;
    
    if (window.refundTimeRemaining > 0) {
        window.refundTimeRemaining--;
        refundTimerInterval = setTimeout(updateRefundTimer, 1000);
    } else {
        closeRefundModal();
        alert('❌ Refund request time limit expired!');
    }
}

// Track character count for reason
document.addEventListener('DOMContentLoaded', () => {
    const reasonTextarea = document.getElementById('refundReason');
    if (reasonTextarea) {
        reasonTextarea.addEventListener('input', function() {
            document.getElementById('charCount').textContent = this.value.length;
        });
    }
});

// Submit refund request
function submitRefundRequest() {
    const reason = document.getElementById('refundReason').value.trim();
    
    if (!reason) {
        alert('Please provide a reason for the refund request');
        return;
    }
    
    if (reason.length < 10) {
        alert('Reason must be at least 10 characters long');
        return;
    }
    
    showLoader('Processing refund request...');
    
    setTimeout(() => {
        const { transactionId, amount, receiverEmail } = window.refundData;
        const result = createRefundRequest(transactionId, JSON.parse(localStorage.getItem('currentUser')).email, receiverEmail, parseFloat(amount), reason);
        
        hideLoader();
        
        if (result.success) {
            alert('✅ Refund request submitted successfully!\n\nRefund ID: ' + result.refundId + '\n\nThe receiver has 10 minutes to approve or reject your request.');
            closeRefundModal();
            displayTransactionHistory();
        } else {
            alert('❌ Error: ' + result.message);
        }
    }, 1000);
}

// Close refund request modal
function closeRefundModal() {
    if (refundTimerInterval) {
        clearTimeout(refundTimerInterval);
        refundTimerInterval = null;
    }
    window.refundTimeRemaining = 600; // Reset for next use
    document.getElementById('refundRequestModal').classList.add('hidden');
}


// View refund details
function viewRefundDetails(transactionId) {
    const refund = getRefundRequestByTransaction(transactionId);
    
    if (!refund) {
        alert('No refund request found for this transaction');
        return;
    }
    
    document.getElementById('refundDetailsId').textContent = refund.refundId;
    document.getElementById('refundDetailsStatus').textContent = refund.status;
    document.getElementById('refundDetailsStatus').className = refund.status === 'Approved' ? 'text-lg font-bold text-green-600' : refund.status === 'Rejected' ? 'text-lg font-bold text-red-600' : refund.status === 'Expired' ? 'text-lg font-bold text-gray-600' : 'text-lg font-bold text-yellow-600';
    document.getElementById('refundDetailsReason').textContent = refund.reason || 'Not provided';
    document.getElementById('refundDetailsRequestedAt').textContent = refund.requestedAt;
    document.getElementById('refundDetailsExpiryTime').textContent = refund.expiryTime;
    
    // Show response info if available
    if (refund.respondedAt) {
        document.getElementById('refundResponseDiv').classList.remove('hidden');
        const responseText = refund.status === 'Approved' ? `✅ Approved by ${refund.approvedBy}` : `❌ Rejected by ${refund.rejectedBy}`;
        document.getElementById('refundDetailsResponse').textContent = responseText;
        document.getElementById('refundDetailsResponseTime').textContent = refund.respondedAt;
    } else {
        document.getElementById('refundResponseDiv').classList.add('hidden');
    }
    
    document.getElementById('refundDetailsModal').classList.remove('hidden');
}

// Close refund details modal
function closeRefundDetailsModal() {
    document.getElementById('refundDetailsModal').classList.add('hidden');
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    displayTransactionHistory();
    displayFraudLogs();
});
