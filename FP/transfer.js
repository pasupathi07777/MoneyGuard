// Check Authentication
function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
    }
}

// Display sender balance
function displaySenderBalance() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    document.getElementById('senderBalance').textContent = currentUser.balance.toFixed(2);
}

// Verify receiver exists (on blur)
document.getElementById('receiverEmail').addEventListener('blur', function() {
    clearError('receiverEmailError');
    const email = this.value.trim();
    
    if (!email) return;

    const receiver = findUserByEmail(email);
    const receiverInfo = document.getElementById('receiverInfo');
    
    if (!receiver) {
        showError('receiverEmailError', 'User not found');
        receiverInfo.classList.add('hidden');
    } else {
        receiverInfo.classList.remove('hidden');
        document.getElementById('receiverName').textContent = receiver.name;
    }
});

// Validate transfer form
function validateTransferForm() {
    let isValid = true;
    clearAllErrors();

    const receiverEmail = document.getElementById('receiverEmail').value.trim();
    const amount = document.getElementById('transferAmount').value;
    const purpose = document.getElementById('transferPurpose').value;
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));

    // Receiver validation
    if (!receiverEmail) {
        showError('receiverEmailError', 'Receiver email is required');
        isValid = false;
    } else if (receiverEmail === currentUser.email) {
        showError('receiverEmailError', 'Cannot transfer to your own account');
        isValid = false;
    } else {
        const receiver = findUserByEmail(receiverEmail);
        if (!receiver) {
            showError('receiverEmailError', 'User not found');
            isValid = false;
        }
    }

    // Amount validation
    if (!amount || amount <= 0) {
        showError('transferAmountError', 'Enter valid amount');
        isValid = false;
    } else if (parseFloat(amount) > currentUser.balance) {
        showError('transferAmountError', 'Insufficient balance');
        isValid = false;
    } else if (parseFloat(amount) < 1) {
        showError('transferAmountError', 'Minimum amount is ₹1');
        isValid = false;
    }

    // Purpose validation
    if (!purpose) {
        showError('transferPurposeError', 'Select a purpose');
        isValid = false;
    }

    return isValid;
}

// Handle Transfer (Step 1: Validate & Show Confirmation)
function handleTransfer(e) {
    e.preventDefault();

    if (!validateTransferForm()) return;

    showLoader('Validating transaction...');

    setTimeout(() => {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const receiverEmail = document.getElementById('receiverEmail').value.trim();
        const amount = parseFloat(document.getElementById('transferAmount').value);
        const purpose = document.getElementById('transferPurpose').value;
        const receiver = findUserByEmail(receiverEmail);

        hideLoader();

        // Fraud Detection
        const fraudResult = detectFraud(currentUser, receiver, amount);

        // Store transfer data for confirmation
        window.transferData = {
            senderEmail: currentUser.email,
            receiverEmail: receiverEmail,
            amount: amount,
            purpose: purpose,
            description: document.getElementById('transferDescription').value,
            fraudResult: fraudResult
        };

        // Show confirmation modal
        document.getElementById('confirmReceiverEmail').textContent = receiverEmail;
        document.getElementById('confirmAmount').textContent = amount.toFixed(2);
        document.getElementById('confirmPurpose').textContent = purpose;

        const fraudAlert = document.getElementById('fraudAlert');
        if (fraudResult.isFraud) {
            fraudAlert.classList.remove('hidden');
            const alertColor = fraudResult.riskLevel === 'HIGH' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800';
            fraudAlert.className = `hidden mb-6 p-4 rounded-lg ${alertColor}`;
            fraudAlert.classList.remove('hidden');
            
            document.getElementById('fraudAlertText').textContent = `⚠️ ${fraudResult.riskLevel} FRAUD RISK`;
            
            const reasonsList = document.getElementById('fraudReasonsList');
            reasonsList.innerHTML = fraudResult.reasons.map(r => `<li>• ${r}</li>`).join('');
        } else {
            fraudAlert.classList.add('hidden');
        }

        document.getElementById('confirmModal').classList.remove('hidden');
    }, 1000);
}

// Close Modal
function closeModal() {
    document.getElementById('confirmModal').classList.add('hidden');
    document.getElementById('transferForm').reset();
}

// Generate OTP
function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Confirm Transfer (Step 2: Show Password Modal)
function confirmTransfer() {
    hideLoader();
    
    window.passwordAttempts = 3;
    
    // Display password verification modal
    document.getElementById('passwordInput').value = '';
    document.getElementById('passwordError').textContent = '';
    document.getElementById('passwordAttempts').textContent = '3';
    document.getElementById('passwordFraudWarning').classList.add('hidden');
    
    // Close confirmation modal and show password modal
    document.getElementById('confirmModal').classList.add('hidden');
    document.getElementById('passwordModal').classList.remove('hidden');
}

// Close OTP Modal
function closeOtpModal() {
    document.getElementById('passwordModal').classList.add('hidden');
    document.getElementById('confirmModal').classList.add('hidden');
    document.getElementById('transferForm').reset();
}

// Close Password Modal
function closePasswordModal() {
    document.getElementById('passwordModal').classList.add('hidden');
    document.getElementById('confirmModal').classList.add('hidden');
    document.getElementById('transferForm').reset();
}

// Verify OTP
function verifyOTP() {
    // This function is deprecated - use verifyPassword instead
    verifyPassword();
}

// Verify Password
function verifyPassword() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const enteredPassword = document.getElementById('passwordInput').value;
    const passwordError = document.getElementById('passwordError');
    const fraudWarning = document.getElementById('passwordFraudWarning');
    
    passwordError.textContent = '';
    fraudWarning.classList.add('hidden');
    
    // Check if password is empty
    if (!enteredPassword) {
        passwordError.textContent = 'Please enter your password';
        return;
    }
    
    // Check if password matches (compare hashed passwords)
    const hashedPassword = btoa(enteredPassword); // Hash the entered password
    
    if (hashedPassword !== currentUser.password) {
        window.passwordAttempts--;
        
        if (window.passwordAttempts === 0) {
            // Fraud detected - 3 failed attempts
            handlePasswordFraud();
        } else {
            passwordError.textContent = `❌ Wrong password! Attempts remaining: ${window.passwordAttempts}/3`;
            document.getElementById('passwordAttempts').textContent = window.passwordAttempts;
            
            // Show fraud warning at 2 failed attempts
            if (window.passwordAttempts <= 1) {
                fraudWarning.classList.remove('hidden');
            }
        }
        return;
    }
    
    // Password is correct - Process transfer
    document.getElementById('passwordModal').classList.add('hidden');
    processTransfer();
}

// Handle OTP Fraud (3 failed attempts)
function handleOTPFraud() {
    handlePasswordFraud();
}

// Handle Password Fraud (3 failed attempts)
function handlePasswordFraud() {
    document.getElementById('passwordModal').classList.add('hidden');
    showLoader('Blocking suspicious transaction...');
    
    setTimeout(() => {
        const transferData = window.transferData;
        const fraudLogs = getAllFraudLogs();
        
        // Log as fraud
        fraudLogs.push({
            id: Date.now(),
            transactionId: 'TXN-' + Date.now(),
            senderEmail: transferData.senderEmail,
            receiverEmail: transferData.receiverEmail,
            amount: transferData.amount,
            fraudReasons: ['Multiple password verification failures - Unauthorized access attempt'],
            riskLevel: 'HIGH',
            timestamp: new Date().toLocaleString(),
            status: 'BLOCKED_PASSWORD_FRAUD'
        });
        saveFraudLogs(fraudLogs);
        
        hideLoader();
        alert('🚨 TRANSACTION BLOCKED!\n\n❌ Multiple failed password attempts detected.\n\nYour account has been flagged for suspicious activity.\nPlease contact support.');
        
        // Reset form and go back to transfer page
        document.getElementById('transferForm').reset();
    }, 1500);
}

// Process Transfer (Step 3: After password verified)
function processTransfer() {
    showLoader('Processing transfer...');

    setTimeout(() => {
        const transferData = window.transferData;
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const receiver = findUserByEmail(transferData.receiverEmail);
        const users = getAllUsers();
        const transactions = getAllTransactions();
        const fraudLogs = getAllFraudLogs();

        let transactionStatus = 'Success';
        let transactionResult = '✅ Transfer Successful!';

        // If fraud detected by rules, block transaction
        if (transferData.fraudResult.isFraud) {
            transactionStatus = 'Blocked';
            transactionResult = `⚠️ Transaction Blocked!\n\nReasons:\n${transferData.fraudResult.reasons.join('\n')}`;

            // Log fraud
            fraudLogs.push({
                id: Date.now(),
                transactionId: 'TXN-' + Date.now(),
                senderEmail: transferData.senderEmail,
                receiverEmail: transferData.receiverEmail,
                amount: transferData.amount,
                fraudReasons: transferData.fraudResult.reasons,
                riskLevel: transferData.fraudResult.riskLevel,
                timestamp: new Date().toLocaleString(),
                status: 'BLOCKED'
            });
            saveFraudLogs(fraudLogs);
        } else {
            // Process successful transfer
            const senderIndex = users.findIndex(u => u.email === transferData.senderEmail);
            const receiverIndex = users.findIndex(u => u.email === transferData.receiverEmail);

            if (senderIndex !== -1) {
                users[senderIndex].balance -= transferData.amount;
            }
            if (receiverIndex !== -1) {
                users[receiverIndex].balance += transferData.amount;
            }
            saveUsers(users);

            // Update current user balance
            currentUser.balance -= transferData.amount;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
        }

        // Log transaction
        transactions.push({
            id: Date.now(),
            transactionId: 'TXN-' + Date.now(),
            senderEmail: transferData.senderEmail,
            receiverEmail: transferData.receiverEmail,
            amount: transferData.amount,
            purpose: transferData.purpose,
            description: transferData.description,
            status: transactionStatus,
            timestamp: new Date().toLocaleString(),
            riskLevel: transferData.fraudResult.riskLevel
        });
        saveTransactions(transactions);

        hideLoader();

        // Show result
        alert(transactionResult);

        if (transactionStatus === 'Success') {
            document.getElementById('transferForm').reset();
            displaySenderBalance();
        }
    }, 2000);
}

// Logout
function logout() {
    if (confirm('Logout?')) {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    displaySenderBalance();
});
