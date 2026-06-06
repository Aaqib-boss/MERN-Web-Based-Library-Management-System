// js/membershipCard.js
// Membership card printing logic for Apex Library System

const MembershipCard = {
    print() {
        const user = DB.getCurrentUser();
        if (!user) {
            Toasts.error('Please log in to print your membership card.');
            return;
        }

        const barcodeNumber = user.id.padEnd(10, '0');
        const printWindow = window.open('', '_blank');
        
        printWindow.document.write(`
            <html>
            <head>
                <title>Apex Library Membership Card - ${user.name}</title>
                <style>
                    body {
                        font-family: 'Outfit', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        height: 100vh;
                        margin: 0;
                        background-color: #f8fafc;
                    }
                    .card-container {
                        width: 450px;
                        height: 270px;
                        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
                        color: white;
                        border-radius: 16px;
                        box-shadow: 0 10px 25px rgba(0,0,0,0.3);
                        padding: 24px;
                        box-sizing: border-box;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        position: relative;
                        overflow: hidden;
                        border: 1px solid rgba(255,255,255,0.1);
                    }
                    .card-container::before {
                        content: '';
                        position: absolute;
                        top: -50px;
                        right: -50px;
                        width: 150px;
                        height: 150px;
                        background: radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%);
                        border-radius: 50%;
                    }
                    .header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                    }
                    .brand {
                        display: flex;
                        align-items: center;
                        gap: 10px;
                    }
                    .logo {
                        width: 32px;
                        height: 32px;
                        background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
                        border-radius: 8px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-weight: 800;
                        font-size: 16px;
                    }
                    .brand-name {
                        font-weight: 700;
                        font-size: 18px;
                        letter-spacing: 0.5px;
                    }
                    .card-type {
                        font-size: 11px;
                        text-transform: uppercase;
                        letter-spacing: 1.5px;
                        background: rgba(99,102,241,0.2);
                        padding: 4px 10px;
                        border-radius: 99px;
                        color: #a5b4fc;
                        font-weight: 600;
                    }
                    .user-info {
                        display: flex;
                        flex-direction: column;
                        gap: 4px;
                        margin-top: 10px;
                    }
                    .user-name {
                        font-size: 22px;
                        font-weight: 700;
                        letter-spacing: 0.5px;
                    }
                    .user-id {
                        font-family: monospace;
                        font-size: 14px;
                        color: #94a3b8;
                    }
                    .footer {
                        display: flex;
                        justify-content: space-between;
                        align-items: flex-end;
                        border-top: 1px solid rgba(255,255,255,0.08);
                        padding-top: 12px;
                    }
                    .meta {
                        display: flex;
                        flex-direction: column;
                        gap: 2px;
                    }
                    .meta-label {
                        font-size: 9px;
                        text-transform: uppercase;
                        color: #64748b;
                        letter-spacing: 0.5px;
                    }
                    .meta-value {
                        font-size: 12px;
                        font-weight: 500;
                        color: #cbd5e1;
                    }
                    .barcode {
                        display: flex;
                        flex-direction: column;
                        align-items: flex-end;
                        gap: 2px;
                    }
                    .barcode-lines {
                        height: 30px;
                        width: 120px;
                        background: repeating-linear-gradient(
                            90deg,
                            #fff,
                            #fff 2px,
                            #000 2px,
                            #000 4px,
                            #fff 4px,
                            #fff 5px,
                            #000 5px,
                            #000 6px
                        );
                        filter: invert(1);
                        opacity: 0.8;
                    }
                    @media print {
                        body {
                            background: white;
                        }
                        .card-container {
                            box-shadow: none;
                            border: 1px solid #cbd5e1;
                            page-break-inside: avoid;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="card-container">
                    <div class="header">
                        <div class="brand">
                            <div class="logo">A</div>
                            <span class="brand-name">Apex Library</span>
                        </div>
                        <span class="card-type">${user.role}</span>
                    </div>
                    <div class="user-info">
                        <span class="user-name">${user.name}</span>
                        <span class="user-id">ID: @${user.username}</span>
                    </div>
                    <div class="footer">
                        <div class="meta">
                            <span class="meta-label">Member Since</span>
                            <span class="meta-value">${new Date(user.registeredDate || Date.now()).toLocaleDateString()}</span>
                        </div>
                        <div class="barcode">
                            <div class="barcode-lines"></div>
                            <span class="meta-label" style="font-size: 8px;">${barcodeNumber}</span>
                        </div>
                    </div>
                </div>
                <script>
                    window.onload = function() {
                        window.print();
                        setTimeout(() => window.close(), 500);
                    }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    }
};

window.MembershipCard = MembershipCard;
