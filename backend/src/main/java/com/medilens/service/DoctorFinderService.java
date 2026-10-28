package com.medilens.service;

import com.medilens.dto.provider.CareNavigationResponseDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.dto.provider.SpecialtyRecommendationDto;
import com.medilens.model.Measurement;
import com.medilens.model.MeasurementStatus;
import com.medilens.model.Report;
import com.medilens.repository.MeasurementRepository;
import com.medilens.repository.ReportRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class DoctorFinderService {

    private final ReportRepository reportRepository;
    private final MeasurementRepository measurementRepository;
    private final com.medilens.provider.ProviderAdapterRegistry providerAdapterRegistry;
    private final IndianLocationService locationService;

    private static final List<ProviderDto> PROVIDER_DIRECTORY = new ArrayList<>();

    static {
        // ==========================================
        // HOSPITALS & CLINICAL MEDICAL CENTERS (AGRA)
        // ==========================================
        addHospital("h01", "S.N. Medical College & Hospital", "Teaching / Tertiary Multispecialty",
                "M.G. Road, Moti Katra, Agra", "282002", "+91 562 2260353",
                27.1875476, 78.0106136, 4.8, 480,
                List.of("Emergency Trauma", "ICU", "All Specialty OPDs", "Free / Subsidized Healthcare", "Pathology Lab"));

        addHospital("h02", "Saket Hospital", "Multispecialty Private Hospital & Surgical Center",
                "Plot 4, Saket Colony, Shahganj, Agra", "282010", "+91 562 2210450",
                27.1815064, 77.9834289, 4.7, 320,
                List.of("Cardiology", "Neurology", "Nephrology & Dialysis", "Laparoscopic Surgery", "Advanced ICU"));

        addHospital("h03", "Agra Heart Centre", "Dedicated Cardiac & Multispecialty Institute",
                "5 Church Road, Civil Lines, Ram Nagar Colony, Agra", "282002", "+91 562 2521020",
                27.1985000, 78.0055000, 4.9, 510,
                List.of("Interventional Cardiology", "Cath Lab", "Echocardiography", "Preventive Cardiac Health", "Cardiac ICU"));

        addHospital("h04", "District Hospital Agra (Pandit Deen Dayal)", "Government General Hospital",
                "M.G. Road, Agra", "282002", "+91 562 2420100",
                27.1708300, 78.0104240, 4.4, 290,
                List.of("General OPD", "Emergency 24x7", "Maternity Wing", "Generic Pharmacy"));

        addHospital("h05", "Pushpanjali Hospital & Research Centre", "Super Specialty Hospital",
                "Pushpanjali Palace, Hari Parbat Chauraha, Delhi Gate, Agra", "282002", "+91 562 4034444",
                27.1969945, 77.9973051, 4.8, 620,
                List.of("Cardiac Sciences", "Neurosciences", "Orthopedics & Joint Replacement", "Critical Care"));

        addHospital("h06", "Rainbow Hospital", "Multispecialty & Emergency Hospital",
                "NH-2, Near Guru Ka Tal Gurudwara, Agra", "282007", "+91 562 2600001",
                27.2114783, 77.9622081, 4.6, 410,
                List.of("Pediatric & Neonatal ICU", "General Surgery", "Emergency Medicine", "Diagnostics"));

        addHospital("h07", "Asopa Hospital", "Multispecialty & Urology Institute",
                "Gailana Road Bye Pass, Sikandra Road, Agra", "282007", "+91 562 2641555",
                27.2151938, 77.9780313, 4.6, 210,
                List.of("Reconstructive Urology", "General Medicine", "Orthopedics", "Diagnostic Imaging"));

        addHospital("h08", "Ram Raghu Hospital", "Multispecialty Hospital",
                "MG Road, Opp. LIC Building, Agra", "282002", "+91 562 2850040",
                27.2011781, 78.0034366, 4.5, 180,
                List.of("Internal Medicine", "General Surgery", "Gynecology", "Trauma"));

        addHospital("h09", "Sen Maternity & Eye Hospital", "Maternity & Eye Specialty Hospital",
                "Gajanan Nagar, Kothimina Bazar, B.M. Khan, Agra", "282010", "+91 562 2511222",
                27.1833671, 77.9883626, 4.6, 175,
                List.of("Obstetrics & Gynecology", "High-Risk Pregnancy", "Cataract & Lasik", "Glaucoma"));

        addHospital("h10", "Mental Hospital Agra (IMHH)", "Government Institute of Mental Health & Psychiatry",
                "Billochpura, Agra", "282002", "+91 562 2960241",
                27.2009100, 77.9862700, 4.5, 340,
                List.of("Psychiatry", "Clinical Psychology", "Addiction De-addiction", "Neuro-psychiatry"));

        addHospital("h11", "Lady Lyall Hospital", "Government Women & Child Hospital",
                "Raja Ki Mandi Noori Gate, Agra", "282002", "+91 562 2261500",
                27.1950000, 78.0020000, 4.3, 190,
                List.of("Maternity Care", "Neonatal Nursery", "Immunization", "Gynecological OPD"));

        addHospital("h12", "Centre Jalma Institute for Leprosy & OMD", "National Research Institute Hospital",
                "Tajganj, Agra", "282001", "+91 562 2331751",
                27.1687524, 78.0509193, 4.7, 130,
                List.of("Leprosy Care", "Mycobacterial Research", "Dermatology", "Immunology"));

        // ==========================================
        // S.N. MEDICAL COLLEGE FACULTY & DOCTORS
        // Coordinates: 27.1875476, 78.0106136
        // ==========================================
        addDoc("d01", "Dr. Basant Kumar Gupta", "Associate Professor (Contract)", "Cardiology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 160, true, true,
                List.of("Hypertension", "Coronary Artery Disease", "Cardiac Rhythm Disorders", "Heart Failure Management"));

        addDoc("d02", "Dr. Apoorva Jain", "Professor (Contract)", "Nephrology",
                "S.N. Medical College & Saket Hospital", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 210, false, true,
                List.of("Chronic Kidney Disease (CKD)", "Hemodialysis", "Electrolyte Imbalances", "Diabetic Nephropathy", "Glomerulonephritis"));

        addDoc("d03", "Dr. Pradeep Kumar Maheshwari", "Professor (Contract)", "Neurology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 195, true, true,
                List.of("Stroke Rehabilitation", "Epilepsy", "Headache & Migraine", "Neuropathy", "Parkinsonism"));

        addDoc("d04", "Dr. Raghav Singhal", "Assistant Professor (Contract)", "Gastroenterology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 140, true, true,
                List.of("Liver Cirrhosis", "Hepatitis & Jaundice", "GERD & Acidity", "GI Endoscopy", "Inflammatory Bowel Disease"));

        addDoc("d05", "Dr. Prashant Prakash", "Professor", "Pulmonary Medicine",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 185, true, true,
                List.of("Bronchial Asthma", "COPD", "Tuberculosis & Chest Infection", "Sleep Apnea", "Pneumonia"));

        addDoc("d06", "Dr. Santosh Kumar", "Professor & Head", "Respiratory Medicine",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 220, true, true,
                List.of("Refractory Asthma", "Pulmonary Fibrosis", "Chest Infections", "Smoking Cessation", "Bronchoscopy"));

        addDoc("d07", "Dr. Animesh Gupta", "Assistant Professor (Contract)", "Oncology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 130, true, true,
                List.of("Medical Oncology", "Chemotherapy Protocols", "Solid Tumors", "Lymphoma", "Cancer Screening"));

        addDoc("d08", "Dr. Tej Pal Singh", "Professor & Head", "General Medicine",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 310, true, true,
                List.of("Diabetes Mellitus Management", "Hypertension", "Infectious Fevers (Dengue, Typhoid)", "Multisystem Disorders"));

        addDoc("d09", "Dr. Mridul Chaturvedi", "Professor", "General Medicine",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 250, true, true,
                List.of("Internal Medicine", "Metabolic Syndrome", "Elderly Geriatric Care", "Endocrine Disorders"));

        addDoc("d10", "Dr. Amrit Goyal", "Professor & Head", "Orthopedics",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 275, false, true,
                List.of("Complex Trauma & Fractures", "Joint Replacement", "Osteoarthritis", "Spine Pain Management"));

        addDoc("d11", "Dr. Yatendra Singh Chahar", "Associate Professor & Head", "Dermatology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 215, true, true,
                List.of("Psoriasis", "Eczema & Atopic Dermatitis", "Fungal Skin Infections", "Acne & Cosmetology", "Alopecia"));

        addDoc("d12", "Dr. Vishal Sinha", "Professor & Head", "Psychiatry",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 190, true, true,
                List.of("Depression & Mood Disorders", "Anxiety & Panic Attacks", "Bipolar Disorder", "Insomnia & Sleep Therapy"));

        addDoc("d13", "Dr. Pankaj Kumar", "Professor", "Pediatrics",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 230, true, true,
                List.of("Child Growth & Nutrition", "Pediatric Infections", "Neonatal Care", "Childhood Asthma"));

        addDoc("d14", "Dr. Shikha Singh", "Professor & Head", "Obstetrics & Gynecology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 290, true, true,
                List.of("Antenatal Care & Safe Delivery", "Infertility Management", "PCOD / PCOS", "High-Risk Pregnancy"));

        addDoc("d15", "Dr. Snigdha Sen", "Professor & Head", "Ophthalmology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 205, false, true,
                List.of("Cataract Phaco Surgery", "Diabetic Retinopathy", "Glaucoma Screening", "Refractive Errors"));

        addDoc("d16", "Dr. Ritu Gupta", "Professor & Head", "ENT",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 180, true, true,
                List.of("Sinusitis & Endoscopic Sinus Surgery", "Hearing Loss & Vertigo", "Tonsillitis", "Voice Disorders"));

        addDoc("d17", "Dr. Rajesh Gupta", "Professor & Head", "General Surgery",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 240, false, true,
                List.of("Laparoscopic Gallbladder Surgery", "Hernia Repair", "Appendicitis", "Abdominal Trauma Surgery"));

        addDoc("d18", "Dr. Deepa Rani", "Professor & Head", "Pathology",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.9, 190, true, true,
                List.of("Clinical Hematology", "Bone Marrow Analysis", "Biopsy & Histopathology", "Immunoassay Diagnostics"));

        addDoc("d19", "Dr. Kamna Singh", "Associate Professor & Head", "Biochemistry",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.7, 95, true, true,
                List.of("Clinical Enzymology", "Metabolic Profiling", "Lipid & Protein Chemistry", "Electrolyte Studies"));

        addDoc("d20", "Dr. Hari Singh", "Professor & Head", "Radiodiagnosis",
                "S.N. Medical College", "Moti Katra, Agra", "282002",
                27.1875476, 78.0106136, 4.8, 160, false, true,
                List.of("Digital X-Ray & USG", "CT & MRI Imaging", "Color Doppler Studies", "Guided Interventions"));

        // ==========================================
        // SAKET HOSPITAL SPECIALISTS & CONSULTANTS
        // Coordinates: 27.1815064, 77.9834289
        // ==========================================
        addDoc("d21", "Dr. Manish Sharma", "DM Cardiology", "Cardiology",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.9, 280, true, true,
                List.of("Angiography & Angioplasty", "Pacemaker Implantation", "Cardiomyopathy", "Hypertension Control"));

        addDoc("d22", "Dr. M.P. Singh", "DM Neurology", "Neurology",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.9, 240, true, true,
                List.of("Neurovascular Emergencies", "Brain Stroke ICU", "Movement Disorders", "Epilepsy Management"));

        addDoc("d23", "Dr. Alok Agarwal", "M.Ch. Neurosurgery", "Neurosurgery",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.8, 195, false, true,
                List.of("Brain Tumor Surgery", "Spine Microdiscectomy", "Head Injury Craniotomy", "Cervical Spondylosis"));

        addDoc("d24", "Dr. Vivek Agarwal", "MBBS, MD, DM Gastroenterology", "Gastroenterology",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.9, 260, true, true,
                List.of("Therapeutic Endoscopy & Colonoscopy", "Fatty Liver & NAFLD", "Pancreatitis", "Bleeding Peptic Ulcer"));

        addDoc("d25", "Dr. L.K. Sharma", "M.Ch. Urology", "Urology",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.9, 270, false, true,
                List.of("Kidney Stone Laser Removal (PCNL / RIRS)", "Prostate Enlargement (TURP)", "Urinary Incontinence", "Urological Cancers"));

        addDoc("d26", "Dr. Amit Gupta", "MD Chest Medicine", "Pulmonology",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.8, 175, true, true,
                List.of("Allergic Bronchitis", "Chronic Cough", "Pneumonia ICU Care", "Post-COVID Lung Care"));

        addDoc("d27", "Dr. Ashutosh Saxena", "MBBS, MD Internal Medicine", "General Medicine",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.8, 230, true, true,
                List.of("Type 2 Diabetes Intensive Care", "Hypertension", "Fever Syndromes", "Preventive Health Checkups"));

        addDoc("d28", "Dr. Nidhi Agarwal", "MS Gynecology & Obstetrics", "Obstetrics & Gynecology",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.9, 260, true, true,
                List.of("Normal & Cesarean Delivery", "Laparoscopic Hysterectomy", "Ovarian Cyst Surgery", "Menstrual Irregularities"));

        addDoc("d29", "Dr. Abhishek Gupta", "MBBS, MS, FIJR Orthopedics", "Orthopedics",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.9, 290, false, true,
                List.of("Robotic Total Knee Replacement", "Total Hip Replacement", "Sports Ligament Arthroscopy", "Fracture Fixation"));

        addDoc("d30", "Dr. Anil Agarwal", "MD Pediatrics", "Pediatrics",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.8, 195, true, true,
                List.of("Pediatric Immunization", "Neonatal Intensive Care", "Child Infection Management", "Growth Tracking"));

        addDoc("d31", "Dr. Swati Dwivedi", "MBBS, DNB Pediatrics", "Pediatrics",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.8, 160, true, true,
                List.of("Well Child Care", "Pediatric Allergy & Asthma", "Childhood Nutrition & Anemia", "Infectious Fevers"));

        addDoc("d32", "Dr. Prashant Gupta", "MS General Surgery", "General Surgery",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.7, 185, false, true,
                List.of("Advanced Laparoscopic Surgery", "Laser Piles & Fistula Surgery", "Hernia Repair", "Gallbladder Stones"));

        addDoc("d33", "Dr. Rajat Kapoor", "MS ENT", "ENT",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.8, 165, true, true,
                List.of("Micro Ear Surgery for Tympanoplasty", "Endoscopic Septoplasty", "Throat Infections", "Vertigo Clinic"));

        addDoc("d34", "Dr. Puneet Kumar Bharadwaj", "M.Ch. Plastic Surgery", "Plastic Surgery",
                "Saket Hospital", "Plot 4, Saket Colony, Shahganj, Agra", "282010",
                27.1815064, 77.9834289, 4.9, 145, false, true,
                List.of("Reconstructive Burn Surgery", "Trauma Microvascular Surgery", "Facial Trauma & Scar Revision"));

        // ==========================================
        // AGRA HEART CENTRE & CIVIL LINES SPECIALISTS
        // Coordinates: 27.1985000, 78.0055000
        // ==========================================
        addDoc("d35", "Dr. C. R. Rawat", "Consultant Cardiologist", "Cardiology",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.9, 390, true, true,
                List.of("Preventive Cardiology", "Echocardiography (TTE/TEE)", "Ischemic Heart Disease", "Lipid & Cholesterol Management"));

        addDoc("d36", "Dr. Mukesh Goyal", "Consultant Cardiologist", "Cardiology",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.8, 220, true, true,
                List.of("Angina & Chest Pain Evaluation", "Holter ECG Monitoring", "Cardiac Rehabilitation", "Hypertension"));

        addDoc("d37", "Dr. Deepak Agarwal", "Consultant Cardiologist", "Cardiology",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.8, 190, true, true,
                List.of("Clinical Cardiology", "Heart Failure Clinic", "Treadmill Stress Test (TMT)", "Coronary Risk Assessment"));

        addDoc("d38", "Dr. Shammi Kalra", "Consultant Physician", "General Medicine",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.8, 240, true, true,
                List.of("Adult Medicine", "Diabetes & Glycemic Control", "Thyroid Disorders", "Preventive Health"));

        addDoc("d39", "Dr. Ashok Vij", "Consultant Orthopedic Surgeon", "Orthopedics",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.8, 205, false, true,
                List.of("Spine & Backache Treatment", "Joint Arthritis", "Bone Mineral Density / Osteoporosis", "Sports Injuries"));

        addDoc("d40", "Dr. Meera Sharma", "Consultant Obstetrician & Gynecologist", "Obstetrics & Gynecology",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.8, 230, true, true,
                List.of("Women Wellness Clinic", "Menopause Management", "Infertility Counseling", "Uterine Fibroids"));

        addDoc("d41", "Dr. Sandeep Agarwal", "Consultant Cancer Surgeon", "Oncology",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.9, 180, false, true,
                List.of("Surgical Oncology", "Head & Neck Cancer Surgery", "Breast Cancer Lumpectomy/Mastectomy", "GI Tumor Resection"));

        addDoc("d42", "Dr. Avinash Gupta", "Consultant Neurologist", "Neurology",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.8, 195, true, true,
                List.of("Chronic Headache & Neuralgia", "Epileptic Seizures", "Vertigo & Balance Disorders", "Peripheral Neuropathy"));

        addDoc("d43", "Dr. Ajay Mahajan", "Consultant ENT Surgeon", "ENT",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.7, 160, true, true,
                List.of("Sinusitis", "Nasal Polyps & Allergy", "Ear Drum Perforation", "Snoring & Sleep Apnea"));

        addDoc("d44", "Dr. Shailendra", "Consultant Dermatologist", "Dermatology",
                "Agra Heart Centre", "5 Church Road, Civil Lines, Agra", "282002",
                27.1985000, 78.0055000, 4.8, 175, true, true,
                List.of("Dermatitis & Hives", "Vitiligo / White Patches", "Laser Skin Therapy", "Hair Fall Treatment"));

        // ==========================================
        // DISTRICT HOSPITAL AGRA LEADERSHIP
        // Coordinates: 27.1708300, 78.0104240
        // ==========================================
        addDoc("d45", "Dr. Sunita Rathore", "MD (Medicine), DipGO; Superintendent in Chief", "General Medicine",
                "District Hospital Agra", "M.G. Road, Agra", "282002",
                27.1708300, 78.0104240, 4.7, 310, true, true,
                List.of("Community Medicine", "Maternal Health & General Medicine", "Public Health Programs", "Emergency Protocol"));
    }

    private static void addHospital(String code, String name, String facilityTypeDesc, String address, String zip,
                                    String phone, double lat, double lng, double rating, int reviews,
                                    List<String> keyServices) {
        PROVIDER_DIRECTORY.add(new ProviderDto(
                UUID.nameUUIDFromBytes(code.getBytes()),
                name,
                facilityTypeDesc,
                "Multispecialty Hospital",
                name,
                address, "Agra", "UP", zip, phone,
                rating, reviews, 2.5,
                true, true,
                List.of(name),
                keyServices,
                lat, lng,
                "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng,
                "HOSPITAL"
        ));
    }

    private static void addDoc(String code, String name, String title, String specialty, String clinic,
                              String address, String zip, double lat, double lng, double rating, int reviews,
                              boolean telehealth, boolean accepting, List<String> interests) {
        PROVIDER_DIRECTORY.add(new ProviderDto(
                UUID.nameUUIDFromBytes(code.getBytes()),
                name,
                title,
                specialty,
                clinic,
                address, "Agra", "UP", zip, "+91 562 2260353",
                rating, reviews, 2.8,
                telehealth, accepting,
                List.of(clinic),
                interests,
                lat, lng,
                "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng,
                "DOCTOR"
        ));
    }

    public DoctorFinderService(ReportRepository reportRepository, MeasurementRepository measurementRepository) {
        this(reportRepository, measurementRepository, null, new IndianLocationService());
    }

    @org.springframework.beans.factory.annotation.Autowired
    public DoctorFinderService(ReportRepository reportRepository,
                               MeasurementRepository measurementRepository,
                               @org.springframework.beans.factory.annotation.Autowired(required = false) com.medilens.provider.ProviderAdapterRegistry providerAdapterRegistry,
                               @org.springframework.beans.factory.annotation.Autowired(required = false) IndianLocationService locationService) {
        this.reportRepository = reportRepository;
        this.measurementRepository = measurementRepository;
        this.providerAdapterRegistry = providerAdapterRegistry;
        this.locationService = locationService != null ? locationService : new IndianLocationService();
    }

    public CareNavigationResponseDto getCareNavigationForUser(UUID userId) {
        List<SpecialtyRecommendationDto> recommendations = new ArrayList<>();

        if (userId != null) {
            List<Report> reports = reportRepository.findTop5ByUserIdOrderByCreatedAtDesc(userId);
            if (!reports.isEmpty()) {
                Report latest = reports.get(0);
                List<Measurement> measurements = measurementRepository.findByReportIdAndUserId(latest.getId(), userId);

                Map<String, List<Measurement>> abnormalBySystem = new HashMap<>();

                for (Measurement m : measurements) {
                    if (m.getStatus() == MeasurementStatus.HIGH ||
                        m.getStatus() == MeasurementStatus.LOW ||
                        m.getStatus() == MeasurementStatus.CRITICAL) {

                        String category = m.getBiomarker() != null ? m.getBiomarker().getCategory() : "General";
                        String canonName = m.getBiomarker() != null ? m.getBiomarker().getCanonicalName() : m.getExtractedName();
                        String system = mapCategoryToSystem(category, canonName);
                        abnormalBySystem.computeIfAbsent(system, k -> new ArrayList<>()).add(m);
                    }
                }

                for (Map.Entry<String, List<Measurement>> entry : abnormalBySystem.entrySet()) {
                    recommendations.add(buildSpecialtyRecommendation(entry.getKey(), entry.getValue()));
                }
            }
        }

        if (recommendations.isEmpty()) {
            recommendations.add(new SpecialtyRecommendationDto(
                    "Internal Medicine",
                    "Routine general health maintenance and ongoing clinical observation.",
                    "ROUTINE",
                    Collections.emptyList(),
                    "Discuss annual wellness checkup, lifestyle optimizations, and routine preventive blood work scheduling."
            ));
        }

        List<ProviderDto> directory = (providerAdapterRegistry != null)
                ? providerAdapterRegistry.searchAll(new com.medilens.provider.ProviderSearchCriteria())
                : PROVIDER_DIRECTORY;
        if (directory.isEmpty()) {
            directory = PROVIDER_DIRECTORY;
        }

        return new CareNavigationResponseDto(
                recommendations,
                directory,
                "DISCLAIMER: MediLens AI care navigation suggestions and provider directory listings are compiled for informational routing and connecting patients with verified facilities and doctors. In case of acute medical emergencies, please visit the nearest hospital emergency room (S.N. Medical College / Saket Hospital) immediately."
        );
    }

    public List<ProviderDto> searchProviders(String specialty, String query, Boolean telehealthOnly) {
        return searchProviders(specialty, query, null, null, null, null, null, telehealthOnly, false);
    }

    public List<ProviderDto> searchProviders(String specialty, String query, String city, String pinCode,
                                            Double lat, Double lon, Double radiusKm,
                                            Boolean telehealthOnly, Boolean verifiedOnly) {
        if (providerAdapterRegistry != null) {
            com.medilens.provider.ProviderSearchCriteria criteria = new com.medilens.provider.ProviderSearchCriteria(
                    query, specialty, city, pinCode, lat, lon, radiusKm, telehealthOnly, verifiedOnly
            );
            List<ProviderDto> results = providerAdapterRegistry.searchAll(criteria);
            if (!results.isEmpty()) {
                return results;
            }
        }
        return searchProvidersFallback(specialty, query, telehealthOnly);
    }

    public Optional<ProviderDto> getProviderById(String id) {
        if (providerAdapterRegistry != null) {
            return providerAdapterRegistry.findDoctorById(id);
        }
        return PROVIDER_DIRECTORY.stream()
                .filter(p -> p.getId() != null && p.getId().toString().equalsIgnoreCase(id))
                .findFirst();
    }

    private List<ProviderDto> searchProvidersFallback(String specialty, String query, Boolean telehealthOnly) {
        return PROVIDER_DIRECTORY.stream()
                .filter(p -> {
                    if (specialty != null && !specialty.isBlank() && !specialty.equalsIgnoreCase("ALL")) {
                        String specFilter = specialty.trim().toLowerCase();
                        if (specFilter.equalsIgnoreCase("hospital")) {
                            if (!"HOSPITAL".equalsIgnoreCase(p.getType())) return false;
                        } else if (specFilter.equalsIgnoreCase("doctor")) {
                            if (!"DOCTOR".equalsIgnoreCase(p.getType())) return false;
                        } else {
                            boolean matchesSpecialty = p.getSpecialty() != null && p.getSpecialty().toLowerCase().contains(specFilter);
                            if (!matchesSpecialty) return false;
                        }
                    }

                    if (query != null && !query.isBlank()) {
                        String q = query.trim().toLowerCase();
                        boolean matchesName = p.getName().toLowerCase().contains(q);
                        boolean matchesClinic = p.getClinicName() != null && p.getClinicName().toLowerCase().contains(q);
                        boolean matchesCity = p.getCity() != null && p.getCity().toLowerCase().contains(q);
                        boolean matchesSpecialty = p.getSpecialty() != null && p.getSpecialty().toLowerCase().contains(q);
                        boolean matchesAddress = p.getAddress() != null && p.getAddress().toLowerCase().contains(q);
                        boolean matchesKeywords = matchesMedicalSynonyms(p, q);

                        if (!matchesName && !matchesClinic && !matchesCity && !matchesSpecialty && !matchesAddress && !matchesKeywords) {
                            return false;
                        }
                    }

                    if (telehealthOnly != null && telehealthOnly) {
                        if (!p.isTelehealthAvailable()) return false;
                    }

                    return true;
                })
                .collect(Collectors.toList());
    }

    private boolean matchesMedicalSynonyms(ProviderDto p, String q) {
        String spec = (p.getSpecialty() + " " + String.join(" ", p.getClinicalInterests())).toLowerCase();

        if (q.contains("heart") || q.contains("cardio") || q.contains("dil") || q.contains("chest") || q.contains("bp") || q.contains("blood pressure")) {
            return spec.contains("cardio") || spec.contains("heart") || spec.contains("hypertension");
        }
        if (q.contains("kidney") || q.contains("renal") || q.contains("gurda") || q.contains("dialysis") || q.contains("creatinine")) {
            return spec.contains("nephro") || spec.contains("kidney") || spec.contains("uro");
        }
        if (q.contains("sugar") || q.contains("diabetes") || q.contains("glucose") || q.contains("insulin")) {
            return spec.contains("diabetes") || spec.contains("endo") || spec.contains("general medicine");
        }
        if (q.contains("brain") || q.contains("nerve") || q.contains("stroke") || q.contains("headache") || q.contains("migraine") || q.contains("dimag")) {
            return spec.contains("neuro") || spec.contains("brain");
        }
        if (q.contains("lung") || q.contains("asthma") || q.contains("cough") || q.contains("breathing") || q.contains("khasi") || q.contains("saans")) {
            return spec.contains("pulmonary") || spec.contains("respiratory") || spec.contains("chest");
        }
        if (q.contains("liver") || q.contains("jaundice") || q.contains("stomach") || q.contains("pet") || q.contains("gastric") || q.contains("digest")) {
            return spec.contains("gastro") || spec.contains("liver") || spec.contains("endoscopy");
        }
        if (q.contains("bone") || q.contains("fracture") || q.contains("joint") || q.contains("arthritis") || q.contains("haddi") || q.contains("knee")) {
            return spec.contains("ortho") || spec.contains("joint") || spec.contains("fracture");
        }
        if (q.contains("skin") || q.contains("allergy") || q.contains("rash") || q.contains("chamdi") || q.contains("eczema")) {
            return spec.contains("derma") || spec.contains("skin");
        }
        if (q.contains("child") || q.contains("baby") || q.contains("bachha") || q.contains("pediatric")) {
            return spec.contains("pediatric");
        }
        if (q.contains("women") || q.contains("pregnancy") || q.contains("delivery") || q.contains("mahila") || q.contains("gynae")) {
            return spec.contains("gynecol") || spec.contains("maternity") || spec.contains("obstetrics");
        }
        if (q.contains("cancer") || q.contains("tumor") || q.contains("chemo")) {
            return spec.contains("oncol") || spec.contains("cancer");
        }
        if (q.contains("eye") || q.contains("aankh") || q.contains("vision") || q.contains("cataract")) {
            return spec.contains("ophthalm") || spec.contains("eye");
        }
        if (q.contains("ear") || q.contains("nose") || q.contains("throat") || q.contains("kaan") || q.contains("gala") || q.contains("ent")) {
            return spec.contains("ent") || spec.contains("sinus");
        }
        if (q.contains("hospital") || q.contains("clinic")) {
            return "HOSPITAL".equalsIgnoreCase(p.getType());
        }

        return false;
    }

    private String mapCategoryToSystem(String category, String biomarker) {
        String b = biomarker.toLowerCase();
        if (b.contains("glucose") || b.contains("a1c")) return "General Medicine";
        if (b.contains("creatinine") || b.contains("potassium") || b.contains("sodium") || b.contains("bun") || b.contains("urea")) return "Nephrology";
        if (b.contains("cholesterol") || b.contains("lipid") || b.contains("triglyceride") || b.contains("troponin") || b.contains("ck-mb")) return "Cardiology";
        if (b.contains("hemoglobin") || b.contains("platelet") || b.contains("wbc") || b.contains("rbc") || b.contains("mcv")) return "Pathology";
        if (b.contains("bilirubin") || b.contains("alt") || b.contains("ast") || b.contains("sgot") || b.contains("sgpt") || b.contains("alkaline")) return "Gastroenterology";
        if (b.contains("calcium") || b.contains("vitamin d") || b.contains("uric acid")) return "Orthopedics";
        if (b.contains("tsh") || b.contains("t3") || b.contains("t4")) return "General Medicine";
        return "General Medicine";
    }

    private SpecialtyRecommendationDto buildSpecialtyRecommendation(String specialty, List<Measurement> abnormalMeds) {
        List<String> names = abnormalMeds.stream()
                .map(m -> {
                    String bName = m.getBiomarker() != null ? m.getBiomarker().getCanonicalName() : m.getExtractedName();
                    Double val = m.getNormalizedValueNumeric() != null ? m.getNormalizedValueNumeric().doubleValue() :
                            (m.getObservedValueNumeric() != null ? m.getObservedValueNumeric().doubleValue() : null);
                    String u = m.getNormalizedUnit() != null ? m.getNormalizedUnit() : m.getExtractedUnit();
                    return String.format("%s (%s %s - %s)",
                            bName,
                            val != null ? String.format("%.2f", val) : "N/A",
                            u != null ? u : "",
                            m.getStatus());
                })
                .toList();

        boolean isCritical = abnormalMeds.stream().anyMatch(m -> m.getStatus() == MeasurementStatus.CRITICAL);
        String urgency = isCritical ? "URGENT" : "ROUTINE";

        String reason = switch (specialty) {
            case "Cardiology" -> "Comprehensive cardiovascular evaluation based on out-of-range lipid/cardiac biomarkers. Consult Dr. Basant Kumar Gupta or Dr. Manish Sharma at S.N. Medical College / Saket Hospital / Agra Heart Centre.";
            case "Nephrology" -> "Assessment of elevated renal clearance or electrolyte markers (e.g. Potassium / Creatinine). Consult Dr. Apoorva Jain (Professor of Nephrology at S.N. Medical College & Saket Hospital).";
            case "Gastroenterology" -> "Investigation of abnormal liver enzymes or digestive biomarkers. Consult Dr. Raghav Singhal (S.N. Medical College) or Dr. Vivek Agarwal (Saket Hospital).";
            case "Pathology" -> "Follow-up for abnormal blood counts (Hemoglobin, WBC, Platelets) to investigate cytopenia, anemia, or infections. Consult Dr. Deepa Rani (Professor & Head Pathology, S.N. Medical College).";
            case "Orthopedics" -> "Evaluation of bone, joint, or metabolic markers. Consult Dr. Amrit Goyal (S.N. Medical College) or Dr. Abhishek Gupta (Saket Hospital).";
            default -> "Follow-up consultation to correlate laboratory findings with physical examination. Consult Dr. Tej Pal Singh or Dr. Ashutosh Saxena.";
        };

        String questions = switch (specialty) {
            case "Cardiology" -> "1. Does my lipid profile indicate need for statin or anti-hypertensive therapy? 2. Are ECG or 2D-Echocardiogram tests recommended?";
            case "Nephrology" -> "1. What is my estimated GFR and what does this creatinine/potassium level indicate? 2. Do I need dietary restrictions on potassium or protein?";
            case "Gastroenterology" -> "1. Are these elevated liver markers indicative of fatty liver (NAFLD) or medication effects? 2. Should an abdominal ultrasound be performed?";
            case "Pathology" -> "1. What is the suspected underlying cause of my abnormal blood cell counts? 2. Are further peripheral blood smear or iron studies indicated?";
            case "Orthopedics" -> "1. Do my calcium or uric acid readings indicate joint inflammation or gout? 2. What preventive steps are recommended?";
            default -> "1. How do these laboratory findings correlate with my medical history? 2. When should these tests be repeated to confirm trends?";
        };

        return new SpecialtyRecommendationDto(specialty, reason, urgency, names, questions);
    }
}
