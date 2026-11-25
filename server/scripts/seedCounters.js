import '../config/env.js';
import connectDB from '../config/db.js';
import Branch from '../models/Branch.js';
import Counter from '../models/Counter.js';
import User from '../models/User.js';

const seedCounters = async () => {
  await connectDB();

  const branches = await Branch.find({});
  console.log(`Found ${branches.length} branches.`);

  for (const branch of branches) {
    const existingCounters = await Counter.find({ branchId: branch._id });
    if (existingCounters.length === 0) {
      // Find staff in this org or branch
      const staffList = await User.find({
        role: 'staff',
        $or: [{ branchId: branch._id }, { organizationId: branch.organizationId }],
      });

      for (let i = 1; i <= 3; i++) {
        const staff = staffList[i - 1] || null;
        const counter = new Counter({
          organizationId: branch.organizationId,
          branchId: branch._id,
          name: `Counter ${i}`,
          counterNumber: i,
          status: staff ? 'open' : 'closed',
          currentStaffId: staff ? staff._id : null,
        });
        await counter.save();
        console.log(`Created Counter ${i} for branch ${branch.name}`);
      }
    }
  }

  console.log('Counters seeded successfully.');
  process.exit(0);
};

seedCounters().catch((err) => {
  console.error('Error seeding counters:', err);
  process.exit(1);
});
