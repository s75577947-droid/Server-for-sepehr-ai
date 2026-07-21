const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ===== تنظیمات میانی =====
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

// ===== مسیر فایل دیتابیس =====
const DB_PATH = path.join(__dirname, 'database', 'orders.json');

// ===== اطمینان از وجود دیتابیس =====
fs.ensureFileSync(DB_PATH);
if (!fs.readFileSync(DB_PATH, 'utf8')) {
    fs.writeFileSync(DB_PATH, JSON.stringify([]));
}

// ===== توابع خواندن و نوشتن =====
function readOrders() {
    try {
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data || '[]');
    } catch {
        return [];
    }
}

function writeOrders(orders) {
    fs.writeFileSync(DB_PATH, JSON.stringify(orders, null, 2));
}

// ===== API Routes =====

// دریافت همه سفارشات
app.get('/api/orders', (req, res) => {
    const orders = readOrders();
    res.json(orders);
});

// دریافت یک سفارش
app.get('/api/orders/:id', (req, res) => {
    const orders = readOrders();
    const order = orders.find(o => o.id == req.params.id);
    if (!order) {
        return res.status(404).json({ error: 'سفارش یافت نشد' });
    }
    res.json(order);
});

// ایجاد سفارش جدید
app.post('/api/orders', (req, res) => {
    const orders = readOrders();
    const newOrder = {
        id: Date.now(),
        ...req.body,
        status: 'pending',
        date: new Date().toLocaleString('fa-IR'),
        receipt: null,
        receiptDate: null,
        adminFiles: []
    };
    orders.push(newOrder);
    writeOrders(orders);
    res.status(201).json(newOrder);
});

// آپلود رسید
app.put('/api/orders/:id/receipt', (req, res) => {
    const { receipt, receiptName } = req.body;
    const orders = readOrders();
    const order = orders.find(o => o.id == req.params.id);
    
    if (!order) {
        return res.status(404).json({ error: 'سفارش یافت نشد' });
    }
    
    order.receipt = receipt;
    order.receiptName = receiptName;
    order.receiptDate = new Date().toLocaleString('fa-IR');
    order.status = 'receipt_sent';
    
    writeOrders(orders);
    res.json({ message: 'رسید با موفقیت ارسال شد', order });
});

// آپلود فایل توسط ادمین
app.put('/api/orders/:id/file', (req, res) => {
    const { fileData, fileName, description } = req.body;
    const orders = readOrders();
    const order = orders.find(o => o.id == req.params.id);
    
    if (!order) {
        return res.status(404).json({ error: 'سفارش یافت نشد' });
    }
    
    if (!order.adminFiles) order.adminFiles = [];
    
    order.adminFiles.push({
        name: fileName,
        data: fileData,
        description: description || 'بدون توضیحات',
        date: new Date().toLocaleString('fa-IR')
    });
    
    writeOrders(orders);
    res.json({ message: 'فایل با موفقیت ارسال شد', order });
});

// تایید سفارش
app.put('/api/orders/:id/approve', (req, res) => {
    const orders = readOrders();
    const order = orders.find(o => o.id == req.params.id);
    
    if (!order) {
        return res.status(404).json({ error: 'سفارش یافت نشد' });
    }
    
    order.status = 'approved';
    writeOrders(orders);
    res.json({ message: 'سفارش تایید شد', order });
});

// رد سفارش
app.put('/api/orders/:id/reject', (req, res) => {
    const { reason } = req.body;
    const orders = readOrders();
    const order = orders.find(o => o.id == req.params.id);
    
    if (!order) {
        return res.status(404).json({ error: 'سفارش یافت نشد' });
    }
    
    order.status = 'rejected';
    order.reason = reason;
    writeOrders(orders);
    res.json({ message: 'سفارش رد شد', order });
});

// حذف سفارش
app.delete('/api/orders/:id', (req, res) => {
    let orders = readOrders();
    orders = orders.filter(o => o.id != req.params.id);
    writeOrders(orders);
    res.json({ message: 'سفارش حذف شد' });
});

// ===== صفحات HTML =====
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
});

// ===== شروع سرور =====
app.listen(PORT, () => {
    console.log(`🚀 سرور سپهر استودیو در حال اجرا در پورت ${PORT}`);
    console.log(`📱 مشتری: http://localhost:${PORT}`);
    console.log(`👑 ادمین: http://localhost:${PORT}/admin`);
});
