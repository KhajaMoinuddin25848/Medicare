import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';

// Departments table
export const departments = sqliteTable('departments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description'),
  headDoctorId: integer('head_doctor_id').references(() => doctors.id),
  createdAt: text('created_at').notNull(),
});

// Doctors table
export const doctors = sqliteTable('doctors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  specialization: text('specialization').notNull(),
  departmentId: integer('department_id').references(() => departments.id),
  licenseNumber: text('license_number').notNull().unique(),
  yearsOfExperience: integer('years_of_experience'),
  availabilityStatus: text('availability_status').notNull().default('available'),
  profileImage: text('profile_image'),
  createdAt: text('created_at').notNull(),
});

// Patients table
export const patients = sqliteTable('patients', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  dateOfBirth: text('date_of_birth').notNull(),
  gender: text('gender').notNull(),
  address: text('address'),
  bloodType: text('blood_type'),
  emergencyContact: text('emergency_contact'),
  medicalHistory: text('medical_history'),
  createdAt: text('created_at').notNull(),
});

// Appointments table
export const appointments = sqliteTable('appointments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  doctorId: integer('doctor_id').references(() => doctors.id).notNull(),
  departmentId: integer('department_id').references(() => departments.id).notNull(),
  appointmentDate: text('appointment_date').notNull(),
  appointmentTime: text('appointment_time').notNull(),
  status: text('status').notNull().default('scheduled'),
  reason: text('reason').notNull(),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});


// Auth tables for better-auth
export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" })
    .$defaultFn(() => false)
    .notNull(),
  image: text("image"),
  role: text("role"),
  status: text("status").notNull().default('active'),
  employeeId: text("employee_id"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", {
    mode: "timestamp",
  }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", {
    mode: "timestamp",
  }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
});

// Staff Management
export const staffProfiles = sqliteTable('staff_profiles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => user.id).notNull(),
  departmentId: integer('department_id').references(() => departments.id),
  specialization: text('specialization'),
  licenseNumber: text('license_number'),
  qualifications: text('qualifications'),
  yearsOfExperience: integer('years_of_experience'),
  shiftSchedule: text('shift_schedule', { mode: 'json' }),
  contactNumber: text('contact_number'),
  emergencyContact: text('emergency_contact'),
  joiningDate: text('joining_date'),
  createdAt: text('created_at').notNull(),
});

// Clinical/EMR Tables
export const medicalRecords = sqliteTable('medical_records', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  doctorId: integer('doctor_id'),
  visitDate: text('visit_date').notNull(),
  chiefComplaint: text('chief_complaint'),
  vitalSigns: text('vital_signs', { mode: 'json' }),
  allergies: text('allergies'),
  pastMedicalHistory: text('past_medical_history'),
  familyHistory: text('family_history'),
  currentMedications: text('current_medications'),
  createdAt: text('created_at').notNull(),
});

export const soapNotes = sqliteTable('soap_notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  medicalRecordId: integer('medical_record_id').references(() => medicalRecords.id).notNull(),
  subjective: text('subjective'),
  objective: text('objective'),
  assessment: text('assessment'),
  plan: text('plan'),
  createdAt: text('created_at').notNull(),
});

export const prescriptions = sqliteTable('prescriptions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  medicalRecordId: integer('medical_record_id').references(() => medicalRecords.id),
  doctorId: integer('doctor_id'),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  prescriptionDate: text('prescription_date').notNull(),
  medications: text('medications', { mode: 'json' }),
  instructions: text('instructions'),
  validUntil: text('valid_until'),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
});

export const labOrders = sqliteTable('lab_orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  medicalRecordId: integer('medical_record_id').references(() => medicalRecords.id),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  doctorId: integer('doctor_id'),
  testType: text('test_type'),
  testName: text('test_name').notNull(),
  priority: text('priority').notNull().default('routine'),
  status: text('status').notNull().default('ordered'),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});

// Laboratory (LIS) Tables
export const labSamples = sqliteTable('lab_samples', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  labOrderId: integer('lab_order_id').references(() => labOrders.id).notNull(),
  sampleBarcode: text('sample_barcode').notNull().unique(),
  collectionDate: text('collection_date').notNull(),
  collectionTime: text('collection_time').notNull(),
  collectedBy: text('collected_by'),
  sampleType: text('sample_type'),
  status: text('status').notNull().default('collected'),
  createdAt: text('created_at').notNull(),
});

export const labResults = sqliteTable('lab_results', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  labOrderId: integer('lab_order_id').references(() => labOrders.id).notNull(),
  testName: text('test_name').notNull(),
  resultValue: text('result_value'),
  unit: text('unit'),
  referenceRange: text('reference_range'),
  status: text('status').notNull().default('pending'),
  verifiedBy: text('verified_by'),
  verifiedAt: text('verified_at'),
  reportFileUrl: text('report_file_url'),
  createdAt: text('created_at').notNull(),
});

// Radiology (RIS) Tables
export const radiologyOrders = sqliteTable('radiology_orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  doctorId: integer('doctor_id'),
  studyType: text('study_type'),
  modality: text('modality'),
  bodyPart: text('body_part'),
  priority: text('priority').notNull().default('routine'),
  status: text('status').notNull().default('scheduled'),
  scheduledDate: text('scheduled_date'),
  scheduledTime: text('scheduled_time'),
  createdAt: text('created_at').notNull(),
});

export const radiologyReports = sqliteTable('radiology_reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  radiologyOrderId: integer('radiology_order_id').references(() => radiologyOrders.id).notNull(),
  radiologistId: text('radiologist_id'),
  findings: text('findings'),
  impression: text('impression'),
  images: text('images', { mode: 'json' }),
  reportDate: text('report_date'),
  status: text('status').notNull().default('draft'),
  createdAt: text('created_at').notNull(),
});

// Pharmacy Tables
export const pharmacyInventory = sqliteTable('pharmacy_inventory', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  medicationName: text('medication_name').notNull(),
  genericName: text('generic_name'),
  category: text('category'),
  dosageForm: text('dosage_form'),
  strength: text('strength'),
  quantity: integer('quantity').notNull().default(0),
  unit: text('unit'),
  reorderLevel: integer('reorder_level'),
  expiryDate: text('expiry_date'),
  batchNumber: text('batch_number'),
  supplierId: integer('supplier_id'),
  unitPrice: real('unit_price'),
  createdAt: text('created_at').notNull(),
});

export const prescriptionDispensing = sqliteTable('prescription_dispensing', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  prescriptionId: integer('prescription_id').references(() => prescriptions.id).notNull(),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  medicationName: text('medication_name').notNull(),
  quantity: integer('quantity').notNull(),
  dispensedBy: text('dispensed_by'),
  dispensedDate: text('dispensed_date'),
  amount: real('amount'),
  status: text('status').notNull().default('pending'),
  createdAt: text('created_at').notNull(),
});

// Billing & Finance Tables
export const bills = sqliteTable('bills', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  billType: text('bill_type'),
  billDate: text('bill_date').notNull(),
  totalAmount: real('total_amount').notNull(),
  discountAmount: real('discount_amount').default(0),
  taxAmount: real('tax_amount').default(0),
  netAmount: real('net_amount').notNull(),
  paymentStatus: text('payment_status').notNull().default('pending'),
  createdAt: text('created_at').notNull(),
});

export const billItems = sqliteTable('bill_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  billId: integer('bill_id').references(() => bills.id).notNull(),
  itemType: text('item_type').notNull(),
  itemName: text('item_name').notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: real('unit_price').notNull(),
  amount: real('amount').notNull(),
  createdAt: text('created_at').notNull(),
});

export const payments = sqliteTable('payments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  billId: integer('bill_id').references(() => bills.id).notNull(),
  paymentDate: text('payment_date').notNull(),
  paymentMethod: text('payment_method').notNull(),
  amount: real('amount').notNull(),
  transactionId: text('transaction_id'),
  status: text('status').notNull().default('pending'),
  createdAt: text('created_at').notNull(),
});

// Insurance & TPA Tables
export const insuranceProviders = sqliteTable('insurance_providers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  providerName: text('provider_name').notNull(),
  providerType: text('provider_type'),
  contactPerson: text('contact_person'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  coverageDetails: text('coverage_details'),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
});

export const patientInsurance = sqliteTable('patient_insurance', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  providerId: integer('provider_id').references(() => insuranceProviders.id).notNull(),
  policyNumber: text('policy_number').notNull(),
  policyHolderName: text('policy_holder_name').notNull(),
  relationship: text('relationship'),
  coverageStartDate: text('coverage_start_date'),
  coverageEndDate: text('coverage_end_date'),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
});

export const insuranceClaims = sqliteTable('insurance_claims', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  providerId: integer('provider_id').references(() => insuranceProviders.id).notNull(),
  billId: integer('bill_id').references(() => bills.id),
  claimNumber: text('claim_number').notNull(),
  claimDate: text('claim_date').notNull(),
  claimAmount: real('claim_amount').notNull(),
  approvedAmount: real('approved_amount'),
  status: text('status').notNull().default('draft'),
  documents: text('documents', { mode: 'json' }),
  createdAt: text('created_at').notNull(),
});

// Bed/Ward/OT Management Tables
export const wards = sqliteTable('wards', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  wardName: text('ward_name').notNull(),
  wardType: text('ward_type'),
  floorNumber: integer('floor_number'),
  totalBeds: integer('total_beds').notNull(),
  availableBeds: integer('available_beds').notNull(),
  createdAt: text('created_at').notNull(),
});

export const beds = sqliteTable('beds', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  wardId: integer('ward_id').references(() => wards.id).notNull(),
  bedNumber: text('bed_number').notNull(),
  bedType: text('bed_type'),
  status: text('status').notNull().default('available'),
  createdAt: text('created_at').notNull(),
});

export const admissions = sqliteTable('admissions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  bedId: integer('bed_id').references(() => beds.id),
  admissionDate: text('admission_date').notNull(),
  admissionTime: text('admission_time').notNull(),
  admissionType: text('admission_type'),
  attendingDoctorId: integer('attending_doctor_id'),
  diagnosis: text('diagnosis'),
  status: text('status').notNull().default('admitted'),
  dischargeDate: text('discharge_date'),
  dischargeTime: text('discharge_time'),
  createdAt: text('created_at').notNull(),
});

export const otSchedules = sqliteTable('ot_schedules', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  patientId: integer('patient_id').references(() => patients.id).notNull(),
  surgeonId: integer('surgeon_id'),
  surgeryType: text('surgery_type'),
  otRoom: text('ot_room'),
  scheduledDate: text('scheduled_date').notNull(),
  scheduledTime: text('scheduled_time').notNull(),
  durationMinutes: integer('duration_minutes'),
  status: text('status').notNull().default('scheduled'),
  anesthesiaType: text('anesthesia_type'),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});

// Inventory & Procurement Tables
export const inventoryCategories = sqliteTable('inventory_categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  categoryName: text('category_name').notNull(),
  categoryType: text('category_type'),
  description: text('description'),
  createdAt: text('created_at').notNull(),
});

export const inventoryItems = sqliteTable('inventory_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  categoryId: integer('category_id').references(() => inventoryCategories.id),
  itemName: text('item_name').notNull(),
  itemCode: text('item_code').notNull().unique(),
  quantity: integer('quantity').notNull().default(0),
  unit: text('unit'),
  reorderLevel: integer('reorder_level'),
  location: text('location'),
  status: text('status').notNull().default('available'),
  createdAt: text('created_at').notNull(),
});

export const vendors = sqliteTable('vendors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  vendorName: text('vendor_name').notNull(),
  contactPerson: text('contact_person'),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  address: text('address'),
  vendorType: text('vendor_type'),
  status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(),
});

export const purchaseOrders = sqliteTable('purchase_orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  vendorId: integer('vendor_id').references(() => vendors.id).notNull(),
  orderDate: text('order_date').notNull(),
  expectedDeliveryDate: text('expected_delivery_date'),
  totalAmount: real('total_amount').notNull(),
  status: text('status').notNull().default('draft'),
  createdAt: text('created_at').notNull(),
});

// Audit & Activity Logs
export const auditLogs = sqliteTable('audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id'),
  actionType: text('action_type').notNull(),
  module: text('module').notNull(),
  recordId: text('record_id'),
  description: text('description'),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: text('created_at').notNull(),
});