const mongoose = require('mongoose');
require('dotenv').config();
const uri = process.env.MONGODB_URI;

mongoose.connect(uri)
  .then(async () => {
    console.log("Connected to MongoDB");
    try {
      await mongoose.connection.collection('reviews').dropIndex('gigId_1_reviewerId_1');
      console.log("Dropped old index");
    } catch (err) {
      console.log("Index may not exist:", err.message);
    }
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
