import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import connectDb from '../config/db.js';
import User from '../models/User.js';
import PetListing from '../models/PetListing.js';
import logger from '../utils/logger.js';

dotenv.config();

const seed = async () => {
  const uri = process.env.MONGO_URI ?? 'mongodb://localhost:27017/findmypet';
  await connectDb(uri);

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@petplatform.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    admin = await User.create({
      name: 'Platform Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
      isApprovedVendor: false
    });
    logger.info(`Seeded admin: ${adminEmail} / ${adminPassword}`);
  } else {
    logger.info('Admin already exists');
  }

  const sampleOwner = await User.findOne({ email: 'demo.user@petplatform.com' });
  const owner =
    sampleOwner ??
    (await User.create({
      name: 'Demo User',
      email: 'demo.user@petplatform.com',
      passwordHash: await bcrypt.hash('Demo@12345', 10),
      role: 'USER'
    }));

  const existingListings = await PetListing.countDocuments();
  if (existingListings === 0) {
    await PetListing.create([
      {
        type: 'LOST',
        name: 'Milo',
        species: 'dog',
        breed: 'Golden Retriever',
        gender: 'male',
        size: 'large',
        color: 'Golden',
        age: '3',
        description: 'Friendly dog lost near the park. Responds to Milo.',
        images: ['https://placekitten.com/640/480'],
        lostFromAddress: 'Central Park, NY',
        lastSeenDate: new Date(),
        location: { type: 'Point', coordinates: [-73.97, 40.78] },
        locationAddressText: 'Central Park, NY',
        createdBy: owner._id,
        createdByRoleSnapshot: 'USER',
        status: 'ACTIVE',
        isApproved: true,
        approvedBy: admin?._id,
        approvedAt: new Date()
      },
      {
        type: 'ADOPT',
        name: 'Luna',
        species: 'cat',
        breed: 'Tabby',
        gender: 'female',
        size: 'small',
        color: 'Gray',
        age: '2',
        description: 'Playful tabby ready for a loving home.',
        images: ['https://placekitten.com/700/480'],
        shelterAddress: 'Happy Paws Shelter, NY',
        location: { type: 'Point', coordinates: [-73.99, 40.75] },
        locationAddressText: 'Happy Paws Shelter, NY',
        createdBy: owner._id,
        createdByRoleSnapshot: 'USER',
        status: 'ACTIVE',
        isApproved: true,
        approvedBy: admin?._id,
        approvedAt: new Date()
      }
    ]);
    logger.info('Seeded sample pet listings');
  }

  process.exit(0);
};

seed().catch((error) => {
  logger.error('Failed to seed data', { error });
  process.exit(1);
});
