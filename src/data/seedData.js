import { addDaysISO, addMonthsISO, getTodayISO } from '../utils/dateUtils';

export const AVATAR_COLORS = ['#3454D1', '#6C63FF', '#28A745', '#E07A2E', '#0D9488', '#D9468F'];

export function createSeedUsers() {
  return [
    {
      id: 'user_demo',
      fullName: 'Ananya Sharma',
      email: 'ananya.sharma@example.com',
      mobile: '9876543210',
      password: 'password123',
      accountType: 'Family',
      createdAt: addDaysISO(-60),
    },
  ];
}

export function createSeedFamily(ownerName = 'Ananya Sharma') {
  return {
    name: 'Sharma Family',
    description: 'Home bills, health schedules, school tasks, and shared family reminders.',
    members: [
      {
        id: 'fam_1',
        name: ownerName,
        relation: 'Self',
        age: 34,
        phone: '9876543210',
        email: 'ananya.sharma@example.com',
        responsibilities: ['Monthly bills', 'Family health records', 'Grocery planning'],
        avatarColor: '#3454D1',
      },
      {
        id: 'fam_2',
        name: 'Rohan Sharma',
        relation: 'Spouse',
        age: 36,
        phone: '9876543211',
        email: 'rohan.sharma@example.com',
        responsibilities: ['Vehicle servicing', 'Insurance renewals', 'School fee payments'],
        avatarColor: '#6C63FF',
      },
      {
        id: 'fam_3',
        name: 'Meera Sharma',
        relation: 'Mother',
        age: 62,
        phone: '9876543212',
        email: 'meera.sharma@example.com',
        responsibilities: ['Evening medicine schedule', 'Garden care'],
        avatarColor: '#28A745',
      },
      {
        id: 'fam_4',
        name: 'Aarav Sharma',
        relation: 'Son',
        age: 9,
        phone: '',
        email: '',
        responsibilities: ['Homework before 7 PM', 'Keep school bag ready'],
        avatarColor: '#E07A2E',
      },
    ],
    activities: [
      {
        id: 'act_1',
        member: 'Rohan Sharma',
        action: 'Paid the monthly broadband internet bill',
        date: addDaysISO(-2),
      },
      {
        id: 'act_2',
        member: ownerName,
        action: 'Updated house rent reminder for next month',
        date: addDaysISO(-1),
      },
      {
        id: 'act_3',
        member: 'Meera Sharma',
        action: 'Confirmed dental checkup appointment date',
        date: getTodayISO(),
      },
    ],
  };
}

export function createSeedBills() {
  return [
    {
      id: 'bill_1',
      name: 'Electricity Bill',
      category: 'Electricity',
      provider: 'BESCOM',
      amount: 2450,
      dueDate: addDaysISO(3),
      status: 'Pending',
      notes: 'Auto-reminder set 3 days before due date.',
    },
    {
      id: 'bill_2',
      name: 'House Rent',
      category: 'House Rent',
      provider: 'Green Valley Apartments',
      amount: 22000,
      dueDate: addDaysISO(8),
      status: 'Pending',
      notes: 'Pay via UPI or bank transfer to landlord.',
    },
    {
      id: 'bill_3',
      name: 'Broadband Internet',
      category: 'Internet',
      provider: 'Airtel Xstream',
      amount: 999,
      dueDate: addDaysISO(-2),
      status: 'Paid',
      paidDate: addDaysISO(-2),
      notes: '200 Mbps family plan.',
    },
    {
      id: 'bill_4',
      name: 'Water Bill',
      category: 'Water',
      provider: 'City Water Board',
      amount: 420,
      dueDate: addDaysISO(12),
      status: 'Pending',
      notes: 'Monthly apartment water charge.',
    },
    {
      id: 'bill_5',
      name: 'Mobile Postpaid Plan',
      category: 'Mobile',
      provider: 'Jio Family Plan',
      amount: 749,
      dueDate: addDaysISO(-5),
      status: 'Paid',
      paidDate: addDaysISO(-6),
      notes: 'Covers 3 family SIM numbers.',
    },
    {
      id: 'bill_6',
      name: 'Society Maintenance',
      category: 'Other',
      provider: 'Green Valley RWA',
      amount: 3200,
      dueDate: addDaysISO(1),
      status: 'Pending',
      notes: 'Monthly security & lift upkeep.',
    },
  ];
}

export function createSeedDocuments() {
  return [
    {
      id: 'doc_1',
      title: 'Aadhaar Card - Ananya',
      category: 'Aadhaar Card',
      owner: 'Ananya Sharma',
      docNumber: 'XXXX-XXXX-4821',
      issueDate: '2016-05-14',
      expiryDate: '',
      notes: 'Stored safely in home folder and digital locker.',
      fileName: '',
      fileType: '',
      fileData: '',
    },
    {
      id: 'doc_2',
      title: 'PAN Card - Rohan',
      category: 'PAN Card',
      owner: 'Rohan Sharma',
      docNumber: 'ABCPS4910K',
      issueDate: '2014-09-21',
      expiryDate: '',
      notes: 'Required for tax filing and banking.',
      fileName: '',
      fileType: '',
      fileData: '',
    },
    {
      id: 'doc_3',
      title: 'Passport - Ananya',
      category: 'Passport',
      owner: 'Ananya Sharma',
      docNumber: 'P7834120',
      issueDate: '2017-01-10',
      expiryDate: addDaysISO(22),
      notes: 'Renewal appointment needs to be booked soon.',
      fileName: '',
      fileType: '',
      fileData: '',
    },
    {
      id: 'doc_4',
      title: 'Driving Licence - Rohan',
      category: 'Driving Licence',
      owner: 'Rohan Sharma',
      docNumber: 'KA05 20150048211',
      issueDate: '2015-03-11',
      expiryDate: addDaysISO(410),
      notes: 'Valid for two-wheeler and car.',
      fileName: '',
      fileType: '',
      fileData: '',
    },
    {
      id: 'doc_5',
      title: 'Family Health Insurance Policy',
      category: 'Insurance',
      owner: 'Sharma Family',
      docNumber: 'POL-HI-908124',
      issueDate: addDaysISO(-350),
      expiryDate: addDaysISO(15),
      notes: 'Annual floater policy renewal due soon.',
      fileName: '',
      fileType: '',
      fileData: '',
    },
  ];
}

export function createSeedVehicles() {
  return [
    {
      id: 'veh_1',
      name: 'Honda City VX',
      number: 'KA-05-MN-4821',
      type: 'Car',
      insuranceExpiry: addDaysISO(14),
      pucExpiry: addDaysISO(45),
      lastServiceDate: addDaysISO(-130),
      nextServiceDate: addDaysISO(20),
      notes: 'Authorized service center on MG Road.',
    },
    {
      id: 'veh_2',
      name: 'Honda Activa 6G',
      number: 'KA-05-JK-1904',
      type: 'Scooter',
      insuranceExpiry: addDaysISO(190),
      pucExpiry: addDaysISO(9),
      lastServiceDate: addDaysISO(-75),
      nextServiceDate: addDaysISO(55),
      notes: 'Used for daily groceries and school drop.',
    },
  ];
}

export function createSeedMedicines() {
  return [
    {
      id: 'med_1',
      name: 'Vitamin D3 Supplement',
      person: 'Ananya Sharma',
      dosage: '1 tablet',
      timing: 'Morning',
      timeLabel: '08:30 AM',
      frequency: 'After breakfast',
      takenDate: '',
    },
    {
      id: 'med_2',
      name: 'Blood Pressure Tablet',
      person: 'Meera Sharma',
      dosage: '1 tablet',
      timing: 'Morning',
      timeLabel: '08:00 AM',
      frequency: 'Before breakfast',
      takenDate: getTodayISO(),
    },
    {
      id: 'med_3',
      name: 'Calcium Supplement',
      person: 'Meera Sharma',
      dosage: '1 tablet',
      timing: 'Evening',
      timeLabel: '07:30 PM',
      frequency: 'After dinner',
      takenDate: '',
    },
  ];
}

export function createSeedAppointments() {
  return [
    {
      id: 'appt_1',
      doctorName: 'Dr. Kavita Rao',
      specialty: 'General Physician',
      hospital: 'City Care Clinic',
      person: 'Meera Sharma',
      date: addDaysISO(4),
      time: '10:30 AM',
      purpose: 'Routine health checkup',
      status: 'Upcoming',
    },
    {
      id: 'appt_2',
      doctorName: 'Dr. Arjun Nair',
      specialty: 'Dentist',
      hospital: 'Bright Smile Dental',
      person: 'Aarav Sharma',
      date: addDaysISO(11),
      time: '04:00 PM',
      purpose: 'Annual dental cleaning',
      status: 'Upcoming',
    },
    {
      id: 'appt_3',
      doctorName: 'Dr. Priya Menon',
      specialty: 'Eye Specialist',
      hospital: 'ClearView Eye Center',
      person: 'Ananya Sharma',
      date: addDaysISO(-10),
      time: '11:00 AM',
      purpose: 'Vision checkup',
      status: 'Completed',
    },
  ];
}

export function createSeedTasks() {
  return [
    {
      id: 'task_1',
      title: 'Pay electricity bill before due date',
      description: 'Check meter reading and clear the BESCOM bill online.',
      assignedTo: 'Ananya Sharma',
      priority: 'High',
      dueDate: getTodayISO(),
      status: 'Pending',
    },
    {
      id: 'task_2',
      title: 'Book PUC renewal for Activa',
      description: 'Visit the nearby emission testing center this week.',
      assignedTo: 'Rohan Sharma',
      priority: 'Medium',
      dueDate: addDaysISO(2),
      status: 'In Progress',
    },
    {
      id: 'task_3',
      title: 'Buy weekly fruits and vegetables',
      description: 'Apples, bananas, spinach, tomatoes, and milk.',
      assignedTo: 'Ananya Sharma',
      priority: 'Low',
      dueDate: getTodayISO(),
      status: 'Completed',
    },
    {
      id: 'task_4',
      title: 'Organize passport renewal papers',
      description: 'Keep address proof and old passport copies ready.',
      assignedTo: 'Ananya Sharma',
      priority: 'High',
      dueDate: addDaysISO(5),
      status: 'Pending',
    },
    {
      id: 'task_5',
      title: 'Help Aarav with science project chart',
      description: 'Complete solar system labels before Monday.',
      assignedTo: 'Rohan Sharma',
      priority: 'Medium',
      dueDate: addDaysISO(1),
      status: 'In Progress',
    },
    {
      id: 'task_6',
      title: 'Call plumber for kitchen sink check',
      description: 'Minor drip noticed under the sink pipe.',
      assignedTo: 'Meera Sharma',
      priority: 'Low',
      dueDate: addDaysISO(3),
      status: 'Pending',
    },
  ];
}

export function createSeedExpenses() {
  return [
    { id: 'exp_1', title: 'Monthly Groceries', category: 'Food', amount: 6400, date: addDaysISO(-1), notes: 'Supermarket bulk order' },
    { id: 'exp_2', title: 'Electricity Bill', category: 'Electricity', amount: 2310, date: addDaysISO(-6), notes: 'Previous cycle bill' },
    { id: 'exp_3', title: 'Petrol Refill - Car', category: 'Transport', amount: 3200, date: addDaysISO(-4), notes: 'Full tank' },
    { id: 'exp_4', title: 'School Books & Stationery', category: 'Education', amount: 1850, date: addDaysISO(-3), notes: 'New term notebooks' },
    { id: 'exp_5', title: 'Pharmacy Medicines', category: 'Medical', amount: 1240, date: addDaysISO(-2), notes: 'Monthly supplements' },
    { id: 'exp_6', title: 'Family Dinner Out', category: 'Food', amount: 1950, date: addDaysISO(-8), notes: 'Weekend dinner' },
    { id: 'exp_7', title: 'Kids Shoes & Clothes', category: 'Shopping', amount: 2799, date: addDaysISO(-11), notes: 'Festival shopping' },
    { id: 'exp_8', title: 'Home Cleaning Supplies', category: 'Other', amount: 780, date: addDaysISO(-9), notes: 'Detergents and brushes' },

    // Previous months for clean trend charts
    { id: 'exp_9', title: 'Groceries & Food', category: 'Food', amount: 7800, date: addMonthsISO(-1, 14), notes: 'Monthly household food' },
    { id: 'exp_10', title: 'Electricity & Bills', category: 'Electricity', amount: 2480, date: addMonthsISO(-1, 8), notes: 'Monthly power bill' },
    { id: 'exp_11', title: 'Car & Scooter Fuel', category: 'Transport', amount: 3600, date: addMonthsISO(-1, 19), notes: 'Fuel expenses' },
    { id: 'exp_12', title: 'Tuition Fees', category: 'Education', amount: 4200, date: addMonthsISO(-1, 5), notes: 'School tuition' },
    { id: 'exp_13', title: 'Clinic & Medicines', category: 'Medical', amount: 1650, date: addMonthsISO(-1, 22), notes: 'Checkup' },
    { id: 'exp_14', title: 'Household Food', category: 'Food', amount: 7200, date: addMonthsISO(-2, 12), notes: 'Monthly food' },
    { id: 'exp_15', title: 'Home Shopping', category: 'Shopping', amount: 4900, date: addMonthsISO(-2, 18), notes: 'Kitchen items' },
    { id: 'exp_16', title: 'Electricity Bill', category: 'Electricity', amount: 2150, date: addMonthsISO(-2, 6), notes: 'Utility bill' },
    { id: 'exp_17', title: 'Transport & Cab', category: 'Transport', amount: 2900, date: addMonthsISO(-2, 20), notes: 'Airport & fuel' },
    { id: 'exp_18', title: 'Groceries & Dining', category: 'Food', amount: 8100, date: addMonthsISO(-3, 10), notes: 'Family meals' },
    { id: 'exp_19', title: 'School Activity Fee', category: 'Education', amount: 5500, date: addMonthsISO(-3, 4), notes: 'Quarterly fee' },
    { id: 'exp_20', title: 'Fuel & Maintenance', category: 'Transport', amount: 3100, date: addMonthsISO(-3, 17), notes: 'Commute' },
    { id: 'exp_21', title: 'Monthly Food', category: 'Food', amount: 6900, date: addMonthsISO(-4, 15), notes: 'Groceries' },
    { id: 'exp_22', title: 'Clothing Shopping', category: 'Shopping', amount: 3800, date: addMonthsISO(-4, 11), notes: 'Seasonal wear' },
    { id: 'exp_23', title: 'Medical Checkup', category: 'Medical', amount: 2600, date: addMonthsISO(-4, 21), notes: 'Annual blood test' },
    { id: 'exp_24', title: 'Monthly Groceries', category: 'Food', amount: 7400, date: addMonthsISO(-5, 13), notes: 'Supermarket' },
    { id: 'exp_25', title: 'Electricity & Water', category: 'Electricity', amount: 2620, date: addMonthsISO(-5, 7), notes: 'Utilities' },
    { id: 'exp_26', title: 'Education Books', category: 'Education', amount: 2900, date: addMonthsISO(-5, 19), notes: 'Study material' },
  ];
}

export function createSeedCustomReminders() {
  return [
    {
      id: 'rem_1',
      title: 'Renew family gym membership',
      date: addDaysISO(6),
      category: 'Personal',
      notes: 'Ask for annual family discount.',
    },
  ];
}

export const DEFAULT_PREFS = {
  theme: 'light',
  fontSize: 'normal',
  currency: 'INR',
  dateFormat: 'DD MMM YYYY',
  notifications: {
    bills: true,
    documents: true,
    vehicles: true,
    health: true,
    tasks: true,
  },
};
