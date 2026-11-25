import '../config/env.js';
import mongoose from 'mongoose';
import connectDB, { disconnectDB } from '../config/db.js';
import Organization from '../models/Organization.js';
import User from '../models/User.js';
import { ORG_STATUS, ROLES } from '../config/constants.js';

async function seed() {
  await connectDB();

  // 1. Ensure 2dsphere index exists on location
  try {
    await Organization.collection.createIndex({ location: '2dsphere' }, { sparse: true });
    console.log('[✓] 2dsphere index ensured on Organization.location');
  } catch (err) {
    console.log('Note on index creation:', err.message);
  }

  // Find or create admin user for test organizations
  let admin = await User.findOne({ role: ROLES.ORG_ADMIN });
  if (!admin) {
    admin = await User.findOne({ role: ROLES.SUPER_ADMIN });
  }

  const adminId = admin ? admin._id : new mongoose.Types.ObjectId();

  // 2. Organization 1: JR Hospital – Srivilliputtur (Lat: 9.5132, Lng: 77.6315)
  let jrHospital = await Organization.findOne({ name: /JR Hospital/i });
  if (jrHospital) {
    jrHospital.city = 'Srivilliputtur';
    jrHospital.address = '14 Church Road, Srivilliputtur';
    jrHospital.latitude = 9.5132;
    jrHospital.longitude = 77.6315;
    jrHospital.location = {
      type: 'Point',
      coordinates: [77.6315, 9.5132],
    };
    jrHospital.status = ORG_STATUS.APPROVED;
    jrHospital.category = 'Healthcare';
    await jrHospital.save();
    console.log('[✓] Updated JR Hospital – Srivilliputtur (9.5132, 77.6315)');
  } else {
    jrHospital = await Organization.create({
      name: 'JR Hospital',
      category: 'Healthcare',
      description: 'Speciality healthcare and digital outpatient queue services in Srivilliputtur.',
      email: 'jr.hospital@smartq.local',
      phone: '04563-260123',
      address: '14 Church Road',
      city: 'Srivilliputtur',
      state: 'Tamil Nadu',
      latitude: 9.5132,
      longitude: 77.6315,
      location: {
        type: 'Point',
        coordinates: [77.6315, 9.5132],
      },
      status: ORG_STATUS.APPROVED,
      adminId,
    });
    console.log('[✓] Created JR Hospital – Srivilliputtur (9.5132, 77.6315)');
  }

  // 3. Organization 2: Madurai Bank – Madurai (Lat: 9.9252, Lng: 78.1198, ~67 km from Srivilliputtur)
  let maduraiBank = await Organization.findOne({ name: /Madurai Bank/i });
  if (maduraiBank) {
    maduraiBank.city = 'Madurai';
    maduraiBank.address = '88 West Veli Street, Madurai';
    maduraiBank.latitude = 9.9252;
    maduraiBank.longitude = 78.1198;
    maduraiBank.location = {
      type: 'Point',
      coordinates: [78.1198, 9.9252],
    };
    maduraiBank.status = ORG_STATUS.APPROVED;
    maduraiBank.category = 'Banking';
    await maduraiBank.save();
    console.log('[✓] Updated Madurai Bank – Madurai (9.9252, 78.1198)');
  } else {
    maduraiBank = await Organization.create({
      name: 'Madurai Bank',
      category: 'Banking',
      description: 'Premier banking facility with automated tokenized counter services in Madurai.',
      email: 'maduraibank@smartq.local',
      phone: '0452-2345678',
      address: '88 West Veli Street',
      city: 'Madurai',
      state: 'Tamil Nadu',
      latitude: 9.9252,
      longitude: 78.1198,
      location: {
        type: 'Point',
        coordinates: [78.1198, 9.9252],
      },
      status: ORG_STATUS.APPROVED,
      adminId,
    });
    console.log('[✓] Created Madurai Bank – Madurai (9.9252, 78.1198)');
  }

  // 4. Organization 3: Chennai Hospital – Chennai (Lat: 13.0827, Lng: 80.2707, ~470 km from Srivilliputtur)
  let chennaiHospital = await Organization.findOne({ name: /Chennai Hospital/i });
  if (chennaiHospital) {
    chennaiHospital.city = 'Chennai';
    chennaiHospital.address = '200 Anna Salai, Chennai';
    chennaiHospital.latitude = 13.0827;
    chennaiHospital.longitude = 80.2707;
    chennaiHospital.location = {
      type: 'Point',
      coordinates: [80.2707, 13.0827],
    };
    chennaiHospital.status = ORG_STATUS.APPROVED;
    chennaiHospital.category = 'Healthcare';
    await chennaiHospital.save();
    console.log('[✓] Updated Chennai Hospital – Chennai (13.0827, 80.2707)');
  } else {
    chennaiHospital = await Organization.create({
      name: 'Chennai Hospital',
      category: 'Healthcare',
      description: 'Multispeciality hospital with advanced queue management in Central Chennai.',
      email: 'chennaihospital@smartq.local',
      phone: '044-28521122',
      address: '200 Anna Salai',
      city: 'Chennai',
      state: 'Tamil Nadu',
      latitude: 13.0827,
      longitude: 80.2707,
      location: {
        type: 'Point',
        coordinates: [80.2707, 13.0827],
      },
      status: ORG_STATUS.APPROVED,
      adminId,
    });
    console.log('[✓] Created Chennai Hospital – Chennai (13.0827, 80.2707)');
  }

  // Print all organizations summary
  const all = await Organization.find({ status: ORG_STATUS.APPROVED });
  console.log(`\nTotal Approved Organizations: ${all.length}`);
  all.forEach(o => {
    const coordsStr = o.location?.coordinates ? `[${o.location.coordinates[0]}, ${o.location.coordinates[1]}]` : 'None';
    console.log(` - ${o.name} | City: ${o.city || 'N/A'} | Coords: ${coordsStr}`);
  });

  await disconnectDB();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
