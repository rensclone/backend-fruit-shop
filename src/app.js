require('dotenv').config();
const express   = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoute = require('./routes/auth');
const auth = require('./middleware/auth');
const path = require('path');

const app = express();
connectDB();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoute);
app.use('/api/products', require('./routes/products'));
app.use('/api/orders',   require('./routes/orders'));
app.use('./uploads', express.static(path.resolve(__dirname, '..', 'uploads')));
app.use('/api/upload', require('./routes/upload'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));