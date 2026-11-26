const bcrypt = require('bcrypt');
const db = require('./db');

async function createAdmin() {
    const username = 'admin';
    const plainPassword = 'adminpassword123';
    
    // Hash password
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    try {
        await db.query('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashedPassword]);
        console.log(' Admin user created successfully!');
        console.log('Username: admin');
        console.log('Password: admin123');
    } catch (err) {
        console.error('User creation failed:', err.message);
    }
    process.exit();
}

createAdmin();
