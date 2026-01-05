const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const PORT = 3000;
const MONGO_URI = 'mongodb://localhost:27017';
const DB_NAME = 'university_dashboard';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let db;

// Connect to MongoDB
async function connectDB() {
    try {
        const client = await MongoClient.connect(MONGO_URI);
        db = client.db(DB_NAME);
        console.log('Connected to MongoDB successfully');
        
        // Create default admin if not exists
        const adminExists = await db.collection('users').findOne({ role: 'admin' });
        if (!adminExists) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await db.collection('users').insertOne({
                email: 'admin@university.edu',
                password: hashedPassword,
                name: 'Administrator',
                role: 'admin',
                isApproved: true,
                createdAt: new Date()
            });
            console.log('Default admin created: admin@university.edu / admin123');
        }
    } catch (error) {
        console.error('MongoDB connection error:', error);
        process.exit(1);
    }
}

// Routes

// Register new user (teacher/student)
app.post('/api/register', async (req, res) => {
    try {
        const { email, password, name, role, department, studentId, employeeId } = req.body;
        
        // Check if user exists
        const existingUser = await db.collection('users').findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'Email already registered' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const userData = {
            email,
            password: hashedPassword,
            name,
            role, // 'teacher' or 'student'
            department,
            isApproved: false,
            createdAt: new Date()
        };
        
        if (role === 'student') {
            userData.studentId = studentId;
        } else if (role === 'teacher') {
            userData.employeeId = employeeId;
        }
        
        await db.collection('users').insertOne(userData);
        res.status(201).json({ message: 'Registration successful. Waiting for admin approval.' });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await db.collection('users').findOne({ email });
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        if (!user.isApproved && user.role !== 'admin') {
            return res.status(403).json({ error: 'Account pending approval' });
        }
        
        // Don't send password back
        const { password: _, ...userWithoutPassword } = user;
        res.json({ user: userWithoutPassword });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get user profile
app.get('/api/user/:id', async (req, res) => {
    try {
        const user = await db.collection('users').findOne(
            { _id: new ObjectId(req.params.id) },
            { projection: { password: 0 } }
        );
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user' });
    }
});

// Update user profile
app.put('/api/user/:id', async (req, res) => {
    try {
        const { name, department, studentId, employeeId, phone, address } = req.body;
        
        const updateData = { name, department, phone, address };
        if (studentId) updateData.studentId = studentId;
        if (employeeId) updateData.employeeId = employeeId;
        
        await db.collection('users').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: updateData }
        );
        
        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Admin: Get all users
app.get('/api/admin/users', async (req, res) => {
    try {
        const users = await db.collection('users')
            .find({ role: { $ne: 'admin' } })
            .project({ password: 0 })
            .sort({ createdAt: -1 })
            .toArray();
        res.json(users);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to get users' });
    }
});

// Admin: Approve user
app.put('/api/admin/approve/:id', async (req, res) => {
    try {
        await db.collection('users').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: { isApproved: true } }
        );
        res.json({ message: 'User approved successfully' });
    } catch (error) {
        console.error('Approve user error:', error);
        res.status(500).json({ error: 'Failed to approve user' });
    }
});

// Admin: Reject/Unapprove user
app.put('/api/admin/reject/:id', async (req, res) => {
    try {
        await db.collection('users').updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: { isApproved: false } }
        );
        res.json({ message: 'User rejected successfully' });
    } catch (error) {
        console.error('Reject user error:', error);
        res.status(500).json({ error: 'Failed to reject user' });
    }
});

// Admin: Delete user
app.delete('/api/admin/user/:id', async (req, res) => {
    try {
        await db.collection('users').deleteOne({ _id: new ObjectId(req.params.id) });
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// Admin: Get statistics
app.get('/api/admin/stats', async (req, res) => {
    try {
        const totalUsers = await db.collection('users').countDocuments({ role: { $ne: 'admin' } });
        const pendingApproval = await db.collection('users').countDocuments({ isApproved: false, role: { $ne: 'admin' } });
        const teachers = await db.collection('users').countDocuments({ role: 'teacher' });
        const students = await db.collection('users').countDocuments({ role: 'student' });
        
        res.json({ totalUsers, pendingApproval, teachers, students });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Failed to get statistics' });
    }
});

// Serve HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/user-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'user-dashboard.html'));
});

app.get('/admin-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

// Start server
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});
