const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const db = require('./db');

const app = express();

// Middleware
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
    secret: 'pharmacy_secret_key',
    resave: false,
    saveUninitialized: false
}));

// Auth Middleware
const isAuthenticated = (req, res, next) => {
    if (req.session.user) return next();
    res.redirect('/login');
};

// Routes
// 1. Login Page
app.get('/login', (req, res) => res.render('login', { error: null }));

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (rows.length > 0) {
            const match = await bcrypt.compare(password, rows[0].password);
            if (match) {
                req.session.user = rows[0];
                return res.redirect('/dashboard');
            }
        }
        res.render('login', { error: 'Invalid username or password' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// 2. Dashboard (Read Inventory)
app.get('/dashboard', isAuthenticated, async (req, res) => {
    try {
        const [medicines] = await db.query('SELECT * FROM medicines ORDER BY id DESC');
        res.render('dashboard', { medicines, user: req.session.user });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// 3. Add Medicine (Create Form & Handler)
app.get('/medicines/add', isAuthenticated, (req, res) => res.render('add-medicine'));

app.post('/medicines/add', isAuthenticated, async (req, res) => {
    const { med_name, category, batch_no, quantity, unit_price, expiry_date } = req.body;
    try {
        await db.query(
            'INSERT INTO medicines (med_name, category, batch_no, quantity, unit_price, expiry_date) VALUES (?, ?, ?, ?, ?, ?)',
            [med_name, category, batch_no, quantity, unit_price, expiry_date]
        );
        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error adding medicine (Check if Batch No is unique)');
    }
});

// 4. Update Medicine by Batch No
app.post('/medicines/update/:batch_no', isAuthenticated, async (req, res) => {
    const { quantity, unit_price } = req.body;
    const { batch_no } = req.params;
    try {
        await db.query(
            'UPDATE medicines SET quantity = ?, unit_price = ? WHERE batch_no = ?',
            [quantity, unit_price, batch_no]
        );
        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating medicine');
    }
});

// 5. Delete Medicine
app.get('/medicines/delete/:id', isAuthenticated, async (req, res) => {
    try {
        await db.query('DELETE FROM medicines WHERE id = ?', [req.params.id]);
        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error deleting medicine');
    }
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
});

app.listen(3000, () => console.log('Pharmacy system running on http://localhost:3000'));
