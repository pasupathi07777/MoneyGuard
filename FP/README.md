# 💳 MoneyGuard - Online Money Transfer Fraud Detection System

## Project Overview
A professional web-based money transfer system with real-time fraud detection engine that protects users from unauthorized and suspicious transactions.

## 🎯 Key Features

### 1. **Authentication Module**
- User Registration with validation
- Secure Login with password hashing
- Admin Account (auto-created)
- Session Management

### 2. **Money Transfer Module**
- Send money to other users
- Receiver validation
- Amount verification
- Transaction purpose classification
- Transfer confirmation modal

### 3. **Fraud Detection Engine** ⭐ (Core Module)
Intelligent rule-based fraud detection system with 6 detection rules:
- **Daily Limit Check**: Max ₹100,000/day
- **Transfer Frequency**: Max 5 transfers/hour
- **Unusual Amount**: 5x average transaction amount
- **Insufficient Balance**: Prevents negative balance
- **Duplicate Transfer**: Detects within 5 minutes
- **Blocked Users**: Prevents transfers to blocked users

### 4. **Transaction Monitoring**
- Real-time transaction tracking
- Risk level classification (Low/Medium/High)
- Transaction history with filters
- Fraud reason logging

### 5. **Admin Dashboard**
- System analytics and statistics
- All transactions monitoring
- Fraud alerts log
- User management
- Risk distribution analysis

## 📁 Project Structure

```
FP/
├── index.html           # Login & Register Page
├── auth.js              # Authentication Logic
├── dashboard.html       # User Dashboard
├── dashboard.js         # Dashboard Logic
├── transfer.html        # Money Transfer Page
├── transfer.js          # Transfer & Fraud Detection Logic
├── history.html         # Transaction History
├── history.js           # History Logic
├── admin.html           # Admin Panel
├── admin.js             # Admin Logic
├── utils.js             # Shared Utilities
└── README.md            # This file
```

## 🚀 How to Use

### 1. **Open the Application**
   - Open `index.html` in your web browser
   - The system auto-initializes localStorage database

### 2. **Register a User Account**
   - Click "Register" tab
   - Enter all required details:
     - Full Name
     - Email
     - Mobile Number
     - Initial Balance
     - Password (min 6 chars)
   - Click "Register"

### 3. **Login**
   - Enter registered email and password
   - Click "Login"
   - For Admin: email: `admin@moneytransfer.com`, password: `admin123`

### 4. **Transfer Money**
   - Go to "Transfer Money" page
   - Enter receiver email
   - Enter amount
   - Select purpose
   - System validates for fraud
   - Review and confirm transfer

### 5. **View Transaction History**
   - Go to "History" page
   - View all transactions
   - Apply filters (sent/received, success/blocked)
   - Check fraud alerts log

### 6. **Admin Panel** (Admin only)
   - Dashboard: View system statistics
   - All Transactions: Monitor all transfers
   - Fraud Alerts: View blocked transactions
   - User Management: Manage user accounts

## 🔒 Fraud Detection Examples

**Transaction will be BLOCKED if:**
1. Amount exceeds ₹100,000 daily limit
2. More than 5 transfers in last hour
3. Amount is 5x user's average transfer
4. Insufficient account balance
5. Same transfer repeated within 5 minutes
6. Receiver is in blocked list

## 📊 Database (LocalStorage)

### Users Table
```javascript
{
  id: timestamp,
  name: string,
  email: string,
  mobile: string,
  password: hashedPassword,
  balance: number,
  isAdmin: boolean,
  accountNumber: string,
  createdAt: string,
  blockedUsers: []
}
```

### Transactions Table
```javascript
{
  id: timestamp,
  transactionId: "TXN-xxxxx",
  senderEmail: string,
  receiverEmail: string,
  amount: number,
  purpose: string,
  status: "Success" | "Blocked",
  riskLevel: "LOW" | "MEDIUM" | "HIGH",
  timestamp: string
}
```

### Fraud Logs Table
```javascript
{
  id: timestamp,
  transactionId: "TXN-xxxxx",
  senderEmail: string,
  receiverEmail: string,
  amount: number,
  fraudReasons: [string],
  riskLevel: "MEDIUM" | "HIGH",
  timestamp: string,
  status: "BLOCKED"
}
```

## 🎨 Features & UI

- ✅ Responsive Tailwind CSS Design
- ✅ Loading Spinners for all operations
- ✅ Individual field error messages
- ✅ Tab navigation (Login/Register)
- ✅ Modal confirmations
- ✅ Real-time validation
- ✅ Risk level indicators
- ✅ Transaction filtering
- ✅ Admin analytics
- ✅ Fraud alerts visualization

## 🔐 Security Features

- Password hashing (Base64 encoding for demo)
- Session management
- Input validation on all forms
- Transaction verification
- Fraud detection before processing
- Protected admin panel
- User authentication checks

## 💡 Test Scenarios

### Scenario 1: Normal Transfer
1. Register User1 with balance ₹50,000
2. Register User2
3. User1 transfers ₹5,000 to User2
4. ✅ Success - Both users' balances updated

### Scenario 2: Fraud Detection (Daily Limit)
1. User transfers ₹80,000
2. User tries ₹30,000 again
3. ❌ Blocked - Daily limit exceeded

### Scenario 3: Duplicate Transfer
1. User transfers ₹1,000
2. User transfers ₹1,000 to same person within 5 mins
3. ❌ Blocked - Duplicate transfer

### Scenario 4: Unusual Amount
1. User normally transfers ₹500
2. User tries ₹50,000 transfer
3. ❌ Blocked - Unusual high amount

## 🔗 Navigation Flow

```
index.html (Login/Register)
    ↓
dashboard.html (User Home)
    ├→ transfer.html (Send Money)
    ├→ history.html (View Transactions)
    └→ Back to Login

admin@... login → admin.html (Admin Panel)
    ├→ Dashboard (Statistics)
    ├→ Transactions (All transfers)
    ├→ Fraud Alerts (Blocked)
    └→ User Management
```

## 📱 Page Descriptions

### 1. **index.html** - Authentication
- Login form with email & password
- Registration form with all user details
- Tab navigation
- Error validation for each field

### 2. **dashboard.html** - User Home
- Welcome message
- Account balance display
- Recent transactions preview
- Quick action links
- Transaction statistics

### 3. **transfer.html** - Money Transfer
- Receiver email lookup
- Amount input with validation
- Purpose selection
- Fraud detection check
- Confirmation modal with risk alert
- Transaction processing with loader

### 4. **history.html** - Transaction History
- All user transactions (sent/received)
- Transaction statistics
- Filter by type (sent/received/all)
- Filter by status (success/blocked)
- Fraud alerts log
- Detailed transaction information

### 5. **admin.html** - Admin Dashboard
- System overview with 4 key metrics
- Risk distribution analysis
- All transactions monitoring
- Fraud alerts detailed log
- User management table
- Top fraud reasons analysis
- System health status

## 🛠️ Technologies Used

- **Frontend**: HTML5, Tailwind CSS, JavaScript
- **Storage**: LocalStorage (Browser Database)
- **Authentication**: Base64 Password Hashing
- **UI Framework**: Tailwind CSS v3
- **Icons**: Unicode Emojis

## ⚠️ Important Notes

1. **LocalStorage Limitation**: Data persists until browser cache is cleared
2. **Demo Password**: Uses Base64 encoding (not production-grade)
3. **No Backend**: All operations happen client-side
4. **Single Device**: Session tied to browser localStorage

## 🚀 Future Enhancements

- [ ] Backend API integration
- [ ] Database (MySQL/MongoDB)
- [ ] Email notifications
- [ ] OTP verification
- [ ] Advanced ML-based fraud detection
- [ ] Transaction receipts PDF
- [ ] Multi-language support
- [ ] Mobile app version

## 📝 Test Accounts

**Admin Account:**
- Email: `admin@moneytransfer.com`
- Password: `admin123`

**Demo User (Register to create):**
- Any email & password (min 6 chars)
- Initial balance: Your choice
- Mobile: 10 digits required

---

**Made with ❤️ for Secure Money Transfers**
