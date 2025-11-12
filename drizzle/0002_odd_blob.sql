CREATE TABLE `admissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_id` integer NOT NULL,
	`bed_id` integer,
	`admission_date` text NOT NULL,
	`admission_time` text NOT NULL,
	`admission_type` text,
	`attending_doctor_id` integer,
	`diagnosis` text,
	`status` text DEFAULT 'admitted' NOT NULL,
	`discharge_date` text,
	`discharge_time` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bed_id`) REFERENCES `beds`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text,
	`action_type` text NOT NULL,
	`module` text NOT NULL,
	`record_id` text,
	`description` text,
	`ip_address` text,
	`user_agent` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `beds` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ward_id` integer NOT NULL,
	`bed_number` text NOT NULL,
	`bed_type` text,
	`status` text DEFAULT 'available' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`ward_id`) REFERENCES `wards`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bill_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bill_id` integer NOT NULL,
	`item_type` text NOT NULL,
	`item_name` text NOT NULL,
	`quantity` integer NOT NULL,
	`unit_price` real NOT NULL,
	`amount` real NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `bills` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_id` integer NOT NULL,
	`bill_type` text,
	`bill_date` text NOT NULL,
	`total_amount` real NOT NULL,
	`discount_amount` real DEFAULT 0,
	`tax_amount` real DEFAULT 0,
	`net_amount` real NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `insurance_claims` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_id` integer NOT NULL,
	`provider_id` integer NOT NULL,
	`bill_id` integer,
	`claim_number` text NOT NULL,
	`claim_date` text NOT NULL,
	`claim_amount` real NOT NULL,
	`approved_amount` real,
	`status` text DEFAULT 'draft' NOT NULL,
	`documents` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`provider_id`) REFERENCES `insurance_providers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `insurance_providers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`provider_name` text NOT NULL,
	`provider_type` text,
	`contact_person` text,
	`contact_email` text,
	`contact_phone` text,
	`coverage_details` text,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `inventory_categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`category_name` text NOT NULL,
	`category_type` text,
	`description` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `inventory_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`category_id` integer,
	`item_name` text NOT NULL,
	`item_code` text NOT NULL,
	`quantity` integer DEFAULT 0 NOT NULL,
	`unit` text,
	`reorder_level` integer,
	`location` text,
	`status` text DEFAULT 'available' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `inventory_categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inventory_items_item_code_unique` ON `inventory_items` (`item_code`);--> statement-breakpoint
CREATE TABLE `lab_orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`medical_record_id` integer,
	`patient_id` integer NOT NULL,
	`doctor_id` integer,
	`test_type` text,
	`test_name` text NOT NULL,
	`priority` text DEFAULT 'routine' NOT NULL,
	`status` text DEFAULT 'ordered' NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `lab_results` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lab_order_id` integer NOT NULL,
	`test_name` text NOT NULL,
	`result_value` text,
	`unit` text,
	`reference_range` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`verified_by` text,
	`verified_at` text,
	`report_file_url` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`lab_order_id`) REFERENCES `lab_orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `lab_samples` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lab_order_id` integer NOT NULL,
	`sample_barcode` text NOT NULL,
	`collection_date` text NOT NULL,
	`collection_time` text NOT NULL,
	`collected_by` text,
	`sample_type` text,
	`status` text DEFAULT 'collected' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`lab_order_id`) REFERENCES `lab_orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lab_samples_sample_barcode_unique` ON `lab_samples` (`sample_barcode`);--> statement-breakpoint
CREATE TABLE `medical_records` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_id` integer NOT NULL,
	`doctor_id` integer,
	`visit_date` text NOT NULL,
	`chief_complaint` text,
	`vital_signs` text,
	`allergies` text,
	`past_medical_history` text,
	`family_history` text,
	`current_medications` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `ot_schedules` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_id` integer NOT NULL,
	`surgeon_id` integer,
	`surgery_type` text,
	`ot_room` text,
	`scheduled_date` text NOT NULL,
	`scheduled_time` text NOT NULL,
	`duration_minutes` integer,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`anesthesia_type` text,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `patient_insurance` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_id` integer NOT NULL,
	`provider_id` integer NOT NULL,
	`policy_number` text NOT NULL,
	`policy_holder_name` text NOT NULL,
	`relationship` text,
	`coverage_start_date` text,
	`coverage_end_date` text,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`provider_id`) REFERENCES `insurance_providers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bill_id` integer NOT NULL,
	`payment_date` text NOT NULL,
	`payment_method` text NOT NULL,
	`amount` real NOT NULL,
	`transaction_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`bill_id`) REFERENCES `bills`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `pharmacy_inventory` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`medication_name` text NOT NULL,
	`generic_name` text,
	`category` text,
	`dosage_form` text,
	`strength` text,
	`quantity` integer DEFAULT 0 NOT NULL,
	`unit` text,
	`reorder_level` integer,
	`expiry_date` text,
	`batch_number` text,
	`supplier_id` integer,
	`unit_price` real,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `prescription_dispensing` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`prescription_id` integer NOT NULL,
	`patient_id` integer NOT NULL,
	`medication_name` text NOT NULL,
	`quantity` integer NOT NULL,
	`dispensed_by` text,
	`dispensed_date` text,
	`amount` real,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`prescription_id`) REFERENCES `prescriptions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `prescriptions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`medical_record_id` integer,
	`doctor_id` integer,
	`patient_id` integer NOT NULL,
	`prescription_date` text NOT NULL,
	`medications` text,
	`instructions` text,
	`valid_until` text,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `purchase_orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vendor_id` integer NOT NULL,
	`order_date` text NOT NULL,
	`expected_delivery_date` text,
	`total_amount` real NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `radiology_orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_id` integer NOT NULL,
	`doctor_id` integer,
	`study_type` text,
	`modality` text,
	`body_part` text,
	`priority` text DEFAULT 'routine' NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`scheduled_date` text,
	`scheduled_time` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `radiology_reports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`radiology_order_id` integer NOT NULL,
	`radiologist_id` text,
	`findings` text,
	`impression` text,
	`images` text,
	`report_date` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`radiology_order_id`) REFERENCES `radiology_orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `soap_notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`medical_record_id` integer NOT NULL,
	`subjective` text,
	`objective` text,
	`assessment` text,
	`plan` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `staff_profiles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`department_id` integer,
	`specialization` text,
	`license_number` text,
	`qualifications` text,
	`years_of_experience` integer,
	`shift_schedule` text,
	`contact_number` text,
	`emergency_contact` text,
	`joining_date` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vendor_name` text NOT NULL,
	`contact_person` text,
	`contact_email` text,
	`contact_phone` text,
	`address` text,
	`vendor_type` text,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `wards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ward_name` text NOT NULL,
	`ward_type` text,
	`floor_number` integer,
	`total_beds` integer NOT NULL,
	`available_beds` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `user` ADD `role` text;--> statement-breakpoint
ALTER TABLE `user` ADD `status` text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `user` ADD `employee_id` text;