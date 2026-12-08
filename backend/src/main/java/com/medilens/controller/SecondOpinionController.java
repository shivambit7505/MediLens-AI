package com.medilens.controller;

import com.medilens.dto.secondopinion.SecondOpinionRequestDto;
import com.medilens.dto.secondopinion.SecondOpinionResponseDto;
import com.medilens.service.SecondOpinionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/second-opinion")
public class SecondOpinionController {

    private static final Logger logger = LoggerFactory.getLogger(SecondOpinionController.class);

    private final SecondOpinionService secondOpinionService;

    public SecondOpinionController(SecondOpinionService secondOpinionService) {
        this.secondOpinionService = secondOpinionService;
    }

    /**
     * Upload an image (photo of handwritten doctor prescription, consultation slip, or lab report)
     * to extract data via multimodal AI vision and get an automated second-doctor opinion.
     */
    @PostMapping(value = "/analyze-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SecondOpinionResponseDto> analyzePrescriptionImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "diagnosis", required = false) String diagnosis,
            @RequestParam(value = "latitude", required = false) Double latitude,
            @RequestParam(value = "longitude", required = false) Double longitude
    ) {
        logger.info("Received prescription image upload for Second Opinion: {}", file.getOriginalFilename());
        try {
            SecondOpinionResponseDto response = secondOpinionService.analyzeUploadedPrescription(
                    file,
                    diagnosis,
                    latitude,
                    longitude
            );
            return ResponseEntity.ok(response);
        } catch (IOException e) {
            logger.error("Failed to read uploaded file: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * Evaluate diagnostic concordance and treatment safety from structured inputs.
     */
    @PostMapping("/evaluate")
    public ResponseEntity<SecondOpinionResponseDto> evaluateSecondOpinion(
            @RequestBody SecondOpinionRequestDto request
    ) {
        logger.info("Received structured Second Opinion evaluation request for diagnosis: {}", request.doctorDiagnosis());
        SecondOpinionResponseDto response = secondOpinionService.evaluateConcordance(request);
        return ResponseEntity.ok(response);
    }
}
