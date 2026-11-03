package com.medilens.dto.provider;

import java.util.ArrayList;
import java.util.List;

public class SpecialtyRecommendationDto {
    private String specialty;
    private String clinicalReason;
    private List<String> triggeringBiomarkers = new ArrayList<>();
    private String suggestedQuestionsForDoctor;

    public SpecialtyRecommendationDto() {}

    public SpecialtyRecommendationDto(String specialty, String clinicalReason,
                                      List<String> triggeringBiomarkers, String suggestedQuestionsForDoctor) {
        this.specialty = specialty;
        this.clinicalReason = clinicalReason;
        this.triggeringBiomarkers = triggeringBiomarkers;
        this.suggestedQuestionsForDoctor = suggestedQuestionsForDoctor;
    }

    public String getSpecialty() {
        return specialty;
    }

    public void setSpecialty(String specialty) {
        this.specialty = specialty;
    }

    public String getClinicalReason() {
        return clinicalReason;
    }

    public void setClinicalReason(String clinicalReason) {
        this.clinicalReason = clinicalReason;
    }

    public List<String> getTriggeringBiomarkers() {
        return triggeringBiomarkers;
    }

    public void setTriggeringBiomarkers(List<String> triggeringBiomarkers) {
        this.triggeringBiomarkers = triggeringBiomarkers;
    }

    public String getSuggestedQuestionsForDoctor() {
        return suggestedQuestionsForDoctor;
    }

    public void setSuggestedQuestionsForDoctor(String suggestedQuestionsForDoctor) {
        this.suggestedQuestionsForDoctor = suggestedQuestionsForDoctor;
    }
}
