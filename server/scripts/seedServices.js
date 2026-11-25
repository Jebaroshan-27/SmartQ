import '../config/env.js';
import connectDB from '../config/db.js';
import Organization from '../models/Organization.js';
import Branch from '../models/Branch.js';
import Service from '../models/Service.js';
import ServiceCategory from '../models/ServiceCategory.js';

const seedServices = async () => {
  await connectDB();

  const orgs = await Organization.find({ status: 'approved' });
  console.log(`Found ${orgs.length} approved organizations.`);

  const defaultServiceMap = {
    'Hospital': [
      { name: 'General Consultation', prefix: 'GC', duration: 15, desc: 'Primary physician consultation' },
      { name: 'Cardiology Clinic', prefix: 'CR', duration: 20, desc: 'Heart and cardiac care' },
      { name: 'Laboratory & Diagnostics', prefix: 'LB', duration: 10, desc: 'Blood test and sample collection' },
      { name: 'Pharmacy Pick-up', prefix: 'PH', duration: 5, desc: 'Prescription pickup counter' },
    ],
    'Bank': [
      { name: 'Cash Deposit & Withdrawal', prefix: 'CS', duration: 10, desc: 'Cash teller counter' },
      { name: 'New Account Opening', prefix: 'AC', duration: 25, desc: 'Savings and current accounts' },
      { name: 'Loan & Credit Services', prefix: 'LN', duration: 30, desc: 'Personal and home loan inquiry' },
    ],
    'Supplies': [
      { name: 'Ration Distribution', prefix: 'RD', duration: 10, desc: 'Essential commodity distribution' },
      { name: 'Card Renewal & Verification', prefix: 'CV', duration: 15, desc: 'Ration card updates' },
    ],
    'Transport': [
      { name: 'Learner License Counter', prefix: 'LL', duration: 15, desc: 'LLR verification and test' },
      { name: 'Driving License Verification', prefix: 'DL', duration: 20, desc: 'DL application and biometric' },
      { name: 'Vehicle Registration', prefix: 'VR', duration: 20, desc: 'RC transfer and new registration' },
    ],
    'Service': [
      { name: 'Device Diagnostic & Drop-off', prefix: 'DD', duration: 15, desc: 'Mobile and laptop inspection' },
      { name: 'Repaired Device Collection', prefix: 'RC', duration: 5, desc: 'Pickup repaired devices' },
    ],
    'Institute': [
      { name: 'Admissions Inquiry', prefix: 'AD', duration: 20, desc: 'Undergraduate and postgraduate' },
      { name: 'Fee Payment Counter', prefix: 'FP', duration: 10, desc: 'Tuition and exam fees' },
      { name: 'Document Verification', prefix: 'DV', duration: 15, desc: 'Certificate verification' },
    ],
    'Polyclinic': [
      { name: 'Outpatient Clinic', prefix: 'OP', duration: 15, desc: 'General OPD doctor consultation' },
      { name: 'Diagnostic Tests', prefix: 'DX', duration: 10, desc: 'ECG, X-Ray, Blood tests' },
    ],
    'Credit': [
      { name: 'Savings & Deposit Counter', prefix: 'SD', duration: 10, desc: 'Member deposit services' },
      { name: 'Microloan Application', prefix: 'ML', duration: 20, desc: 'Small business loan' },
    ],
  };

  for (const org of orgs) {
    const branches = await Branch.find({ organizationId: org._id });
    const branchIds = branches.map((b) => b._id);

    // Pick template
    let templates = defaultServiceMap['Hospital'];
    for (const [key, list] of Object.entries(defaultServiceMap)) {
      if (org.name.includes(key) || (org.category && org.category.includes(key))) {
        templates = list;
        break;
      }
    }

    for (const tmpl of templates) {
      let service = await Service.findOne({ organizationId: org._id, name: tmpl.name });
      if (!service) {
        service = new Service({
          organizationId: org._id,
          name: tmpl.name,
          description: tmpl.desc,
          tokenPrefix: tmpl.prefix,
          estimatedDurationMinutes: tmpl.duration,
          branches: branchIds,
          isActive: true,
          dailyTokenLimit: 100,
        });
        await service.save();
        console.log(`Created service: ${tmpl.name} for ${org.name}`);
      }

      // Link to branches
      if (branchIds.length > 0) {
        await Branch.updateMany(
          { _id: { $in: branchIds } },
          { $addToSet: { services: service._id } }
        );
      }
    }
  }

  console.log('Services seed completed successfully.');
  process.exit(0);
};

seedServices().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
