package com.medilens.service;

import com.medilens.exception.ResourceNotFoundException;
import com.medilens.exception.UnauthorizedException;
import com.medilens.model.Measurement;
import com.medilens.model.Report;
import com.medilens.model.User;
import com.medilens.repository.MeasurementRepository;
import com.medilens.repository.ReportRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class PdfExportService {

    private static final Logger log = LoggerFactory.getLogger(PdfExportService.class);

    private final ReportRepository reportRepository;
    private final MeasurementRepository measurementRepository;

    public PdfExportService(ReportRepository reportRepository, MeasurementRepository measurementRepository) {
        this.reportRepository = reportRepository;
        this.measurementRepository = measurementRepository;
    }

    public byte[] generateReportPdf(UUID userId, UUID reportId) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report", "id", reportId));

        if (!report.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("Unauthorized to access this report");
        }

        User user = report.getUser();
        List<Measurement> measurements = measurementRepository.findByReportIdAndUserId(reportId, userId);

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {

            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);

            PDType1Font fontBold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PDType1Font fontRegular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font fontOblique = new PDType1Font(Standard14Fonts.FontName.HELVETICA_OBLIQUE);

            try (PDPageContentStream cs = new PDPageContentStream(document, page)) {
                float y = 790;
                float margin = 50;

                // --- HEADER ---
                cs.beginText();
                cs.setFont(fontBold, 18);
                cs.newLineAtOffset(margin, y);
                cs.showText("MEDILENS AI");
                cs.endText();

                cs.beginText();
                cs.setFont(fontRegular, 10);
                cs.newLineAtOffset(margin + 130, y + 2);
                cs.showText("Clinical Laboratory Analysis & Healthcare Intelligence");
                cs.endText();

                y -= 15;
                cs.setLineWidth(1.5f);
                cs.moveTo(margin, y);
                cs.lineTo(545, y);
                cs.stroke();

                // --- REPORT & PATIENT METADATA ---
                y -= 25;
                cs.beginText();
                cs.setFont(fontBold, 11);
                cs.newLineAtOffset(margin, y);
                cs.showText("PATIENT DEMOGRAPHICS & RECORD");
                cs.endText();

                y -= 16;
                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(margin, y);
                cs.showText(String.format("Patient Name: %s %s       Gender: %s       DOB: %s",
                        user.getFirstName(), user.getLastName(),
                        user.getGender() != null ? user.getGender() : "N/A",
                        user.getDateOfBirth() != null ? user.getDateOfBirth().toString() : "N/A"));
                cs.endText();

                y -= 14;
                DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneId.of("UTC"));
                String createdStr = report.getCreatedAt() != null ? fmt.format(report.getCreatedAt()) : "N/A";
                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(margin, y);
                cs.showText(String.format("Report File: %s       Processed: %s UTC",
                        report.getOriginalFilename(), createdStr));
                cs.endText();

                y -= 14;
                cs.beginText();
                cs.setFont(fontRegular, 9);
                cs.newLineAtOffset(margin, y);
                cs.showText(String.format("Report ID: %s       Status: %s",
                        report.getId(), report.getStatus()));
                cs.endText();

                y -= 20;
                cs.setLineWidth(0.5f);
                cs.moveTo(margin, y);
                cs.lineTo(545, y);
                cs.stroke();

                // --- MEASUREMENTS TABLE HEADER ---
                y -= 20;
                cs.beginText();
                cs.setFont(fontBold, 11);
                cs.newLineAtOffset(margin, y);
                cs.showText("VERIFIED CLINICAL BIOMARKERS");
                cs.endText();

                y -= 18;
                // Table header bar
                cs.beginText();
                cs.setFont(fontBold, 8);
                cs.newLineAtOffset(margin, y);
                cs.showText("BIOMARKER");
                cs.newLineAtOffset(160, 0);
                cs.showText("VALUE");
                cs.newLineAtOffset(60, 0);
                cs.showText("UNIT");
                cs.newLineAtOffset(80, 0);
                cs.showText("REF. INTERVAL");
                cs.newLineAtOffset(110, 0);
                cs.showText("STATUS");
                cs.endText();

                y -= 6;
                cs.setLineWidth(0.5f);
                cs.moveTo(margin, y);
                cs.lineTo(545, y);
                cs.stroke();

                // --- MEASUREMENTS ROWS ---
                y -= 14;
                if (measurements.isEmpty()) {
                    cs.beginText();
                    cs.setFont(fontOblique, 9);
                    cs.newLineAtOffset(margin, y);
                    cs.showText("No structured biomarkers extracted for this report.");
                    cs.endText();
                    y -= 15;
                } else {
                    for (Measurement m : measurements) {
                        if (y < 120) {
                            // Bottom of page threshold
                            break;
                        }

                        String bName = m.getBiomarker() != null ? m.getBiomarker().getCanonicalName() : m.getExtractedName();
                        if (bName.length() > 24) bName = bName.substring(0, 22) + "..";

                        Double val = m.getNormalizedValueNumeric() != null ? m.getNormalizedValueNumeric().doubleValue() :
                                (m.getObservedValueNumeric() != null ? m.getObservedValueNumeric().doubleValue() : null);
                        String valStr = val != null ? String.format("%.2f", val) : m.getObservedValueRaw();
                        String unitStr = m.getNormalizedUnit() != null ? m.getNormalizedUnit() :
                                (m.getExtractedUnit() != null ? m.getExtractedUnit() : "");
                        String refStr = m.getExtractedReferenceText() != null ? m.getExtractedReferenceText() : "See Notes";
                        if (refStr.length() > 18) refStr = refStr.substring(0, 16) + "..";
                        String statusStr = m.getStatus() != null ? m.getStatus().name() : "UNKNOWN";

                        cs.beginText();
                        cs.setFont(fontRegular, 8);
                        cs.newLineAtOffset(margin, y);
                        cs.showText(bName);
                        cs.newLineAtOffset(160, 0);
                        cs.showText(valStr);
                        cs.newLineAtOffset(60, 0);
                        cs.showText(unitStr);
                        cs.newLineAtOffset(80, 0);
                        cs.showText(refStr);
                        cs.newLineAtOffset(110, 0);

                        if ("CRITICAL".equalsIgnoreCase(statusStr) || "HIGH".equalsIgnoreCase(statusStr) || "LOW".equalsIgnoreCase(statusStr)) {
                            cs.setFont(fontBold, 8);
                        }
                        cs.showText(statusStr);
                        cs.endText();

                        y -= 14;
                    }
                }

                // --- FOOTER & STATUTORY DISCLAIMER ---
                y = 80;
                cs.setLineWidth(0.5f);
                cs.moveTo(margin, y);
                cs.lineTo(545, y);
                cs.stroke();

                y -= 14;
                cs.beginText();
                cs.setFont(fontBold, 7);
                cs.newLineAtOffset(margin, y);
                cs.showText("STATUTORY SAFETY DISCLAIMER & CLINICAL INTENT NOTICE:");
                cs.endText();

                y -= 10;
                cs.beginText();
                cs.setFont(fontOblique, 6.5f);
                cs.newLineAtOffset(margin, y);
                cs.showText("MediLens AI is an academic clinical data extraction platform. All biological ranges and status evaluations");
                cs.endText();

                y -= 9;
                cs.beginText();
                cs.setFont(fontOblique, 6.5f);
                cs.newLineAtOffset(margin, y);
                cs.showText("are deterministic. This document does not constitute a doctor's diagnosis, clinical order, or prescription.");
                cs.endText();

                y -= 9;
                cs.beginText();
                cs.setFont(fontRegular, 6.5f);
                cs.newLineAtOffset(margin, y);
                cs.showText("Always discuss abnormal or critical findings with your licensed healthcare provider immediately.");
                cs.endText();
            }

            // --- PAGE 2: CLINICAL FINDINGS & PATIENT EDUCATION SUMMARY ---
            PDPage page2 = new PDPage(PDRectangle.A4);
            document.addPage(page2);

            try (PDPageContentStream cs2 = new PDPageContentStream(document, page2)) {
                buildPatientSummaryPage(cs2, report, user, measurements, fontBold, fontRegular, fontOblique);
            }

            document.save(baos);
            return baos.toByteArray();
        } catch (IOException e) {
            log.error("Failed to generate report PDF for report ID {}", reportId, e);
            throw new RuntimeException("Failed to generate clinical PDF export", e);
        }
    }

    private void buildPatientSummaryPage(
            PDPageContentStream cs,
            Report report,
            User user,
            List<Measurement> measurements,
            PDType1Font fontBold,
            PDType1Font fontRegular,
            PDType1Font fontOblique
    ) throws IOException {
        float y = 790;
        float margin = 50;
        float maxWidth = 495;

        // Header
        cs.beginText();
        cs.setFont(fontBold, 15);
        cs.newLineAtOffset(margin, y);
        cs.showText("MEDILENS AI - PATIENT CLINICAL GUIDE & SUMMARY");
        cs.endText();

        y -= 13;
        cs.beginText();
        cs.setFont(fontRegular, 9.5f);
        cs.newLineAtOffset(margin, y);
        cs.showText("Detailed Educational Biomarker Interpretations & Recommended Next Steps");
        cs.endText();

        y -= 12;
        cs.setLineWidth(1.5f);
        cs.moveTo(margin, y);
        cs.lineTo(545, y);
        cs.stroke();

        y -= 18;

        // Overall Health Status Banner
        boolean hasCritical = measurements.stream().anyMatch(m -> m.getStatus() != null && "CRITICAL".equalsIgnoreCase(m.getStatus().name()));
        boolean hasAbnormal = measurements.stream().anyMatch(m -> m.getStatus() != null && ("HIGH".equalsIgnoreCase(m.getStatus().name()) || "LOW".equalsIgnoreCase(m.getStatus().name())));

        cs.beginText();
        cs.setFont(fontBold, 10.5f);
        cs.newLineAtOffset(margin, y);
        if (hasCritical) {
            cs.showText("OVERALL STATUS: URGENT CLINICAL ATTENTION REQUIRED");
        } else if (hasAbnormal) {
            cs.showText("OVERALL STATUS: ABNORMAL FINDINGS DETECTED - PHYSICIAN REVIEW ADVISED");
        } else {
            cs.showText("OVERALL STATUS: ALL TESTED BIOMARKERS WITHIN STANDARD DEMOGRAPHIC RANGES");
        }
        cs.endText();

        y -= 14;
        String statusSummary;
        if (hasCritical) {
            statusSummary = "One or more lab values are within a critical threshold. Critical values indicate significant physiological deviation that requires immediate consultation with an emergency department or qualified healthcare provider.";
        } else if (hasAbnormal) {
            statusSummary = "Certain biomarkers deviated above or below the expected reference intervals. While not classified as immediate emergencies, abnormal results warrant review by your primary doctor to determine appropriate lifestyle, dietary, or medical adjustments.";
        } else {
            statusSummary = "Your extracted laboratory biomarkers are all within established normal physiological reference intervals. Continue routine preventive health screenings and balanced lifestyle habits.";
        }

        y = drawWrappedText(cs, statusSummary, margin, y, maxWidth, 12, fontRegular, 8.5f);
        y -= 10;

        cs.setLineWidth(0.5f);
        cs.moveTo(margin, y);
        cs.lineTo(545, y);
        cs.stroke();

        // 1. Detailed Biomarker Interpretations
        y -= 16;
        cs.beginText();
        cs.setFont(fontBold, 10);
        cs.newLineAtOffset(margin, y);
        cs.showText("1. WHAT YOUR BIOMARKERS MEAN (PLAIN-LANGUAGE EXPLANATION)");
        cs.endText();
        y -= 14;

        int count = 0;
        for (Measurement m : measurements) {
            if (y < 230 || count >= 5) break;

            String bName = m.getBiomarker() != null ? m.getBiomarker().getCanonicalName() : m.getExtractedName();
            String status = m.getStatus() != null ? m.getStatus().name() : "UNKNOWN";
            Double val = m.getNormalizedValueNumeric() != null ? m.getNormalizedValueNumeric().doubleValue() : null;
            String valStr = val != null ? String.format("%.2f", val) : m.getObservedValueRaw();
            String unitStr = m.getNormalizedUnit() != null ? m.getNormalizedUnit() : (m.getExtractedUnit() != null ? m.getExtractedUnit() : "");

            cs.beginText();
            cs.setFont(fontBold, 8.5f);
            cs.newLineAtOffset(margin, y);
            cs.showText(String.format("- %s (%s %s) - Status: %s", bName, valStr, unitStr, status));
            cs.endText();
            y -= 11;

            String explanation = getBiomarkerExplanation(bName, status, val);
            y = drawWrappedText(cs, "  Explanation: " + explanation, margin + 6, y, maxWidth - 6, 11, fontRegular, 8.0f);

            String guidance = getBiomarkerGuidance(bName, status);
            y = drawWrappedText(cs, "  Guidance: " + guidance, margin + 6, y, maxWidth - 6, 11, fontOblique, 7.5f);
            y -= 4;
            count++;
        }

        // 2. Questions for your Doctor
        y -= 6;
        if (y > 130) {
            cs.setLineWidth(0.5f);
            cs.moveTo(margin, y);
            cs.lineTo(545, y);
            cs.stroke();
            y -= 14;

            cs.beginText();
            cs.setFont(fontBold, 9.5f);
            cs.newLineAtOffset(margin, y);
            cs.showText("2. RECOMMENDED QUESTIONS TO DISCUSS WITH YOUR DOCTOR");
            cs.endText();
            y -= 12;

            String[] questions = {
                "1. What underlying factors or lifestyle habits could explain my current lab values?",
                "2. Are repeat laboratory tests or specialized diagnostic panels recommended?",
                "3. Do any of these findings necessitate adjustments to my medications or diet?"
            };

            for (String q : questions) {
                if (y < 90) break;
                cs.beginText();
                cs.setFont(fontRegular, 8);
                cs.newLineAtOffset(margin + 5, y);
                cs.showText(q);
                cs.endText();
                y -= 11;
            }
        }

        // Footer Disclaimer
        y = 50;
        cs.setLineWidth(0.5f);
        cs.moveTo(margin, y);
        cs.lineTo(545, y);
        cs.stroke();

        y -= 10;
        cs.beginText();
        cs.setFont(fontOblique, 6.5f);
        cs.newLineAtOffset(margin, y);
        cs.showText("DISCLAIMER: MediLens AI is an academic clinical data extraction platform. This report provides evidence-grounded educational");
        cs.endText();

        y -= 8;
        cs.beginText();
        cs.setFont(fontOblique, 6.5f);
        cs.newLineAtOffset(margin, y);
        cs.showText("explanations and does not replace professional medical judgment. Always seek advice from your physician.");
        cs.endText();
    }

    private float drawWrappedText(
            PDPageContentStream cs,
            String text,
            float x,
            float y,
            float maxWidth,
            float lineHeight,
            PDType1Font font,
            float fontSize
    ) throws IOException {
        String clean = text.replaceAll("[^\\x00-\\x7F]", "");
        String[] words = clean.split(" ");
        StringBuilder line = new StringBuilder();
        for (String word : words) {
            String testLine = line.length() == 0 ? word : line + " " + word;
            float textWidth = font.getStringWidth(testLine) / 1000 * fontSize;
            if (textWidth > maxWidth && line.length() > 0) {
                cs.beginText();
                cs.setFont(font, fontSize);
                cs.newLineAtOffset(x, y);
                cs.showText(line.toString());
                cs.endText();
                y -= lineHeight;
                line = new StringBuilder(word);
            } else {
                line = new StringBuilder(testLine);
            }
        }
        if (line.length() > 0) {
            cs.beginText();
            cs.setFont(font, fontSize);
            cs.newLineAtOffset(x, y);
            cs.showText(line.toString());
            cs.endText();
            y -= lineHeight;
        }
        return y;
    }

    private String getBiomarkerExplanation(String name, String status, Double val) {
        String lower = name.toLowerCase();
        if (lower.contains("hemoglobin") || lower.contains("hgb")) {
            if ("CRITICAL".equalsIgnoreCase(status) || "HIGH".equalsIgnoreCase(status)) {
                return "Hemoglobin carries oxygen in red blood cells. Elevated levels may indicate hemoconcentration, chronic hypoxia, pulmonary disease, or dehydration.";
            } else if ("LOW".equalsIgnoreCase(status)) {
                return "Low hemoglobin indicates anemia, meaning body tissues receive less oxygen. Common causes include iron deficiency, chronic blood loss, or vitamin deficiencies.";
            } else {
                return "Hemoglobin is at a healthy concentration, supporting adequate oxygen transport to vital organs.";
            }
        } else if (lower.contains("white blood") || lower.contains("wbc") || lower.contains("leukocyte")) {
            if ("HIGH".equalsIgnoreCase(status) || "CRITICAL".equalsIgnoreCase(status)) {
                return "White Blood Cells defend against pathogens. High WBC (Leukocytosis) suggests active infection, tissue inflammation, immune response, or severe stress.";
            } else if ("LOW".equalsIgnoreCase(status)) {
                return "Low WBC (Leukopenia) indicates diminished infection resistance, sometimes linked to viral illness, bone marrow suppression, or medication side effects.";
            } else {
                return "WBC count is normal, indicating balanced immune defense.";
            }
        } else if (lower.contains("platelet") || lower.contains("plt")) {
            if ("LOW".equalsIgnoreCase(status) || "CRITICAL".equalsIgnoreCase(status)) {
                return "Platelets facilitate blood clotting. Low platelets (Thrombocytopenia) increase risk of easy bruising, petechiae, or prolonged bleeding.";
            } else if ("HIGH".equalsIgnoreCase(status)) {
                return "High platelet count (Thrombocytosis) can occur reactively due to systemic inflammation or marrow proliferation.";
            } else {
                return "Platelet levels are normal, supporting standard hemostasis.";
            }
        } else if (lower.contains("glucose") || lower.contains("blood sugar")) {
            if ("HIGH".equalsIgnoreCase(status) || "CRITICAL".equalsIgnoreCase(status)) {
                return "Fasting glucose is elevated, reflecting insulin resistance, diabetes mellitus, or acute stress hyperglycemia.";
            } else if ("LOW".equalsIgnoreCase(status)) {
                return "Low glucose (Hypoglycemia) can cause dizziness, shakiness, and requires timely carbohydrate intake.";
            } else {
                return "Fasting glucose is in the normal range, indicating good glycemic equilibrium.";
            }
        } else if (lower.contains("potassium")) {
            if ("CRITICAL".equalsIgnoreCase(status) || "HIGH".equalsIgnoreCase(status)) {
                return "Potassium regulates heart rhythm and neuromuscular impulses. Markedly high potassium poses acute arrhythmia risks and requires urgent care.";
            } else if ("LOW".equalsIgnoreCase(status)) {
                return "Low potassium can cause muscle cramps and cardiac irritability.";
            } else {
                return "Potassium levels are well-balanced within safe physiological limits.";
            }
        } else if (lower.contains("creatinine")) {
            if ("HIGH".equalsIgnoreCase(status) || "CRITICAL".equalsIgnoreCase(status)) {
                return "Creatinine is a waste product filtered by the kidneys. Elevated levels suggest impaired renal clearance or acute kidney injury.";
            } else {
                return "Creatinine is within normal limits, reflecting healthy kidney filtration.";
            }
        }
        return "Biomarker categorized as " + status + ". Compare with demographic reference intervals and consult your physician for comprehensive clinical correlation.";
    }

    private String getBiomarkerGuidance(String name, String status) {
        String lower = name.toLowerCase();
        if ("CRITICAL".equalsIgnoreCase(status)) {
            return "URGENT: Contact your doctor or visit an urgent care / emergency facility promptly for clinical confirmation.";
        } else if ("HIGH".equalsIgnoreCase(status) || "LOW".equalsIgnoreCase(status)) {
            if (lower.contains("glucose")) {
                return "Monitor fasting levels, reduce refined sugars, and schedule an HbA1c evaluation with your physician.";
            } else if (lower.contains("hemoglobin")) {
                return "Review hydration status, consider dietary iron or nutritional evaluation under doctor supervision.";
            } else if (lower.contains("white blood") || lower.contains("wbc")) {
                return "Look for signs of fever or localized infection; discuss with your doctor if symptoms persist.";
            }
            return "Discuss these results at your next clinical consultation. Do not start or alter prescription medications without medical advice.";
        }
        return "Maintain balanced nutrition, adequate hydration, and schedule standard periodic health reviews.";
    }
}
