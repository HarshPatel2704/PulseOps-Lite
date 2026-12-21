import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

dotenv.config();

const run = async () => {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!name || !email || !password) {
    console.error('ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD are required');
    process.exit(1);
  }
  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    console.log('Admin user already exists:', email);
  } else {
    await User.create({ name, email, password, role: 'admin' });
    console.log('Admin user created:', email);
  }
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
