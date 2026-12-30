const app = require('./app');
const connectDB = require('./config/db');

// Azure sets PORT; 3000 is for local use
const port = process.env.PORT || 3000;

connectDB(process.env.MONGODB_URI);
app.listen(port, () => console.log(`Server running on port ${port}`));
