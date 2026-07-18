const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./db');

const app = express();
connectDB();
require("dotenv").config();


// Middleware
app.use(cors());
app.use(express.json());

app.use((req,res,next)=>{
  res.setHeader("Cache-Control","no-store");
  next();
}); 

// Serve frontend
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});


// Routes
app.use('/api/auth', require('./routes/auth'));
app.use("/api/qr", require("./routes/qr"));


const adminRoutes = require("./routes/admin");
app.use("/api/admin", adminRoutes);



const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
