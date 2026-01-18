# Admin Panel Logic Guide

## Overview
The admin panel has 5 main tabs that monitor the entire system. Here's how each works:

---

## 1. **AUTHENTICATION CHECK** (`checkAuth()`)
```
When admin.html loads:
1. Check if user is logged in
2. Get currentUser from localStorage
3. Verify user.isAdmin = true
4. If not admin → redirect to dashboard.html
5. If not logged in → redirect to index.html
```

---

## 2. **TAB SWITCHING** (`switchTab(tabName)`)
```
When user clicks a tab button:
1. Hide ALL tab content divs
2. Remove 'active' class from ALL buttons
3. Show the selected tab (add 'active' class)
4. Add 'active' class to clicked button
5. Call the appropriate load function:
   - Dashboard → loadDashboard()
   - Transactions → loadAllTransactions()
   - Fraud Alerts → loadFraudAlerts()
   - Refund Requests → loadRefunds()
   - Users → loadUsers()
```

---

## 3. **DASHBOARD TAB** (`loadDashboard()`)
```
Shows system overview with:

Step 1: Get data from localStorage
  ├── getAllUsers() → users array
  ├── getAllTransactions() → transactions array
  ├── getAllFraudLogs() → fraud logs array
  └── getAllRefundRequests() → refund requests array

Step 2: Calculate statistics
  ├── Total Users = users.length - 1 (exclude admin)
  ├── Total Transactions = transactions.length
  ├── Total Volume = sum of all successful transaction amounts
  ├── Blocked Transactions = transactions where status = 'Blocked'
  └── Risk Distribution = count LOW/MEDIUM/HIGH risk transactions

Step 3: Count fraud reasons
  ├── For each fraud log
  ├── For each fraud reason in that log
  ├── Count how many times each reason appears
  └── Show top 5 fraud reasons

Step 4: Display results
  ├── Update stat cards with numbers
  ├── Update progress bars for risk levels
  └── Update list of top fraud reasons
```

---

## 4. **ALL TRANSACTIONS TAB** (`loadAllTransactions()`)
```
Shows every transaction in the system:

Step 1: Get all transactions
  └── transactions = getAllTransactions()

Step 2: For each transaction, display:
  ├── Transaction ID (unique identifier)
  ├── Sender Email
  ├── Receiver Email
  ├── Amount (₹)
  ├── Status (Success or Blocked)
  ├── Risk Level (LOW/MEDIUM/HIGH)
  └── Timestamp

Step 3: Color code by status
  ├── Success → Green badge
  └── Blocked → Red badge

Step 4: Color code by risk
  ├── HIGH → Red
  ├── MEDIUM → Yellow
  └── LOW → Green

Step 5: Sort by most recent first
  └── reverse() the array
```

---

## 5. **FRAUD ALERTS TAB** (`loadFraudAlerts()`)
```
Shows blocked transactions with fraud details:

Step 1: Get fraud logs
  └── fraudLogs = getAllFraudLogs()

Step 2: For each fraud log, display:
  ├── Transaction ID (clickable → shows details)
  ├── Sender Email (who tried fraud)
  ├── Amount (₹)
  ├── Risk Level (HIGH/MEDIUM badge)
  ├── Fraud Reasons (all triggered rules)
  └── Timestamp

Step 3: When user clicks a transaction:
  └── Modal opens showing:
      ├── Full transaction details
      ├── All fraud rules that triggered
      ├── Sender/Receiver info
      └── Complete reason breakdown

Step 4: Show most recent first
  └── reverse() the array
```

---

## 6. **REFUND REQUESTS TAB** (`loadRefunds()`)
```
Manages all refund requests with 3 sections:

═══════════════════════════════════════════════

SECTION 1: STAT CARDS (4 counts)
  ├── Count refunds with status = 'Pending Approval'
  ├── Count refunds with status = 'Approved'
  ├── Count refunds with status = 'Rejected'
  └── Count refunds with status = 'Expired'

═══════════════════════════════════════════════

SECTION 2: ALL REFUND REQUESTS TABLE
  For each refund, display:
  ├── Refund ID (unique)
  ├── Sender Email (who requested refund)
  ├── Receiver Email (who can approve/reject)
  ├── Amount (₹)
  ├── Status (Pending/Approved/Rejected/Expired)
  ├── Request Date/Time
  ├── Reason (first 40 chars...)
  └── View Button (click for full details)

  Color coding:
  ├── Pending → Yellow
  ├── Approved → Green
  ├── Rejected → Red
  └── Expired → Gray

═══════════════════════════════════════════════

SECTION 3: AUDIT LOG TABLE
  Shows all refund actions in order:
  ├── Log ID
  ├── Action Type:
  │   ├── 📋 REQUEST_CREATED
  │   ├── ✅ REFUND_APPROVED (transaction reversed)
  │   ├── ❌ REFUND_REJECTED (request denied)
  │   └── ⏰ REFUND_EXPIRED (10 min window closed)
  ├── User who performed action
  ├── Description (what happened)
  └── Timestamp (when it happened)

═══════════════════════════════════════════════

LOGIC FLOW:
1. When tab loads → Call loadRefunds()
2. Get all refunds from localStorage
3. Loop through each refund:
   ├── Check status → increment correct counter
   ├── Add row to refund table with color
   └── Add approve/reject button if pending
4. Get all audit logs
5. Sort by most recent first
6. Display in audit log table
```

---

## 7. **MANAGE USERS TAB** (`loadUsers()`)
```
Shows all registered users:

Step 1: Get all users
  └── users = getAllUsers()

Step 2: Filter out admin (show normal users only)
  └── normalUsers = users.filter(u => !u.isAdmin)

Step 3: For each user, display:
  ├── Name
  ├── Email
  ├── Mobile
  ├── Current Balance (₹)
  ├── Account ID
  ├── Status (Active/Blocked)
  └── Action Button (View/Block)

Step 4: When user clicks Action button:
  ├── Call viewUserDetails(email)
  ├── Fetch user transactions
  ├── Count successful transactions
  ├── Count blocked transactions
  ├── Count fraud alerts
  └── Show popup with all info
```

---

## 8. **REFUND DETAIL VIEW** (`viewRefundDetail()`)
```
When user clicks "View" on a refund:

Step 1: Parse the refund JSON data
Step 2: Display popup with:
  ├── Refund ID
  ├── Original Transaction ID
  ├── Current Status
  ├── Sender Email
  ├── Receiver Email
  ├── Amount
  ├── Refund Reason
  ├── Request Date/Time
  ├── Expiry Date/Time
  ├── Response Date/Time (if responded)
  ├── Who approved/rejected it
  └── Notes

This is READ-ONLY (for audit purposes)
```

---

## 9. **DATA FLOW DIAGRAM**
```
Admin Logs In
    ↓
checkAuth() → Verify admin flag
    ↓
Load Dashboard Tab
    ↓
┌─────────────────────────────────────────────┐
│  Admin clicks different tabs:                │
├─────────────────────────────────────────────┤
│  ① Dashboard → loadDashboard()              │
│  ② Transactions → loadAllTransactions()     │
│  ③ Fraud Alerts → loadFraudAlerts()        │
│  ④ Refunds → loadRefunds()                 │
│  ⑤ Users → loadUsers()                     │
└─────────────────────────────────────────────┘
    ↓
Each function:
  1. Show loader
  2. Get data from localStorage
  3. Calculate/Process data
  4. Display in HTML table
  5. Hide loader
```

---

## 10. **KEY FUNCTIONS EXPLAINED**

### `getAllRefundRequests()`
```javascript
Returns array of all refund requests from localStorage
If none exist, returns empty array []
Used by: loadRefunds(), dashboard.js, history.js
```

### `getAllFraudLogs()`
```javascript
Returns array of all fraud incidents from localStorage
If none exist, returns empty array []
Used by: loadDashboard(), loadFraudAlerts()
```

### `getAllTransactions()`
```javascript
Returns array of ALL transactions from localStorage
If none exist, returns empty array []
Used by: All tabs to analyze data
```

### `getAllUsers()`
```javascript
Returns array of all users from localStorage
If none exist, returns empty array []
Used by: loadUsers(), loadDashboard()
```

---

## 11. **REFUND STATUS LIFECYCLE**
```
User initiates refund
    ↓
createRefundRequest() called
    ↓
Status = "Pending Approval" 
Expiry Timer = 10 minutes
    ↓
┌─────────────────────────────────────┐
│ RECEIVER SEES NOTIFICATION on dash  │
├─────────────────────────────────────┤
│ Option 1: APPROVE                   │
│   └→ approveRefund()                │
│     └→ Status = "Approved"          │
│     └→ Money reversed to sender     │
│     └→ New transaction created      │
│     └→ Log action for audit         │
│                                     │
│ Option 2: REJECT                    │
│   └→ rejectRefund()                 │
│     └→ Status = "Rejected"          │
│     └→ Money stays with receiver    │
│     └→ Log action for audit         │
│                                     │
│ Option 3: DO NOTHING (10 min pass)  │
│   └→ checkAndExpireRefunds()        │
│     └→ Status = "Expired"           │
│     └→ Money stays with receiver    │
│     └→ Request button disappears    │
│     └→ Log action for audit         │
└─────────────────────────────────────┘
    ↓
Admin can view ALL of this in Refund tab
With full audit trail and timestamps
```

---

## 12. **ADMIN DASHBOARD REFRESHES EVERY:**
- Dashboard loads fresh data each time tab is clicked
- Uses 1 second setTimeout to show loader animation
- No real-time updates (reloads when user clicks tab)

---

## **SUMMARY**

**Admin = Overseer of entire system**
```
✓ Views all transactions
✓ Monitors fraud detection
✓ Tracks all refund activity
✓ Manages user accounts
✓ Has complete audit trail
✓ Can investigate any incident
```

**All data is READ-ONLY for admin (monitoring/auditing only)**
```
✗ Cannot modify transaction amounts
✗ Cannot create transactions
✗ Cannot approve/reject refunds (only notify)
✗ Cannot delete records
```

**Every action is logged:**
```
✓ Who did what
✓ When they did it
✓ What changed
✓ Full history preserved
```
