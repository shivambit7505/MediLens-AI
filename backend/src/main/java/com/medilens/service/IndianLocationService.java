package com.medilens.service;

import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class IndianLocationService {

    public record LocationCoordinates(double latitude, double longitude, String placeName) {}

    private static final Map<String, LocationCoordinates> KNOWN_CITIES = new HashMap<>();
    private static final Map<String, LocationCoordinates> KNOWN_PINCODES = new HashMap<>();
    private static final Map<String, LocationCoordinates> PIN_PREFIX_MAP = new HashMap<>();

    static {
        // Major Cities
        KNOWN_CITIES.put("delhi", new LocationCoordinates(28.6139, 77.2090, "New Delhi, Delhi NCR"));
        KNOWN_CITIES.put("new delhi", new LocationCoordinates(28.6139, 77.2090, "New Delhi, Delhi NCR"));
        KNOWN_CITIES.put("noida", new LocationCoordinates(28.5355, 77.3910, "Noida, UP"));
        KNOWN_CITIES.put("gurugram", new LocationCoordinates(28.4595, 77.0266, "Gurugram, Haryana"));
        KNOWN_CITIES.put("gurgaon", new LocationCoordinates(28.4595, 77.0266, "Gurugram, Haryana"));
        KNOWN_CITIES.put("agra", new LocationCoordinates(27.1850, 78.0050, "Agra, Uttar Pradesh"));
        KNOWN_CITIES.put("mumbai", new LocationCoordinates(19.0760, 72.8777, "Mumbai, Maharashtra"));
        KNOWN_CITIES.put("bengaluru", new LocationCoordinates(12.9716, 77.5946, "Bengaluru, Karnataka"));
        KNOWN_CITIES.put("bangalore", new LocationCoordinates(12.9716, 77.5946, "Bengaluru, Karnataka"));
        KNOWN_CITIES.put("lucknow", new LocationCoordinates(26.8467, 80.9462, "Lucknow, Uttar Pradesh"));
        KNOWN_CITIES.put("jaipur", new LocationCoordinates(26.9124, 75.7873, "Jaipur, Rajasthan"));
        KNOWN_CITIES.put("hyderabad", new LocationCoordinates(17.3850, 78.4867, "Hyderabad, Telangana"));
        KNOWN_CITIES.put("chennai", new LocationCoordinates(13.0827, 80.2707, "Chennai, Tamil Nadu"));
        KNOWN_CITIES.put("kolkata", new LocationCoordinates(22.5726, 88.3639, "Kolkata, West Bengal"));
        KNOWN_CITIES.put("pune", new LocationCoordinates(18.5204, 73.8567, "Pune, Maharashtra"));
        KNOWN_CITIES.put("varanasi", new LocationCoordinates(25.3176, 82.9739, "Varanasi, Uttar Pradesh"));
        KNOWN_CITIES.put("ahmedabad", new LocationCoordinates(23.0225, 72.5714, "Ahmedabad, Gujarat"));
        KNOWN_CITIES.put("chandigarh", new LocationCoordinates(30.7333, 76.7794, "Chandigarh, UT"));
        KNOWN_CITIES.put("bhopal", new LocationCoordinates(23.2599, 77.4126, "Bhopal, Madhya Pradesh"));
        KNOWN_CITIES.put("indore", new LocationCoordinates(22.7196, 75.8577, "Indore, Madhya Pradesh"));
        KNOWN_CITIES.put("patna", new LocationCoordinates(25.5941, 85.1376, "Patna, Bihar"));
        KNOWN_CITIES.put("kochi", new LocationCoordinates(9.9312, 76.2673, "Kochi, Kerala"));

        // Exact Pin Codes
        KNOWN_PINCODES.put("110001", new LocationCoordinates(28.6304, 77.2177, "Connaught Place, New Delhi (110001)"));
        KNOWN_PINCODES.put("110029", new LocationCoordinates(28.5672, 77.2100, "Safdarjung / AIIMS, New Delhi (110029)"));
        KNOWN_PINCODES.put("282001", new LocationCoordinates(27.1850, 78.0050, "Agra Cantt / Sadar, Agra (282001)"));
        KNOWN_PINCODES.put("282002", new LocationCoordinates(27.1875, 78.0106, "M.G. Road / SNMC, Agra (282002)"));
        KNOWN_PINCODES.put("282003", new LocationCoordinates(27.1920, 78.0250, "Belanganj / Yamuna Kinara, Agra (282003)"));
        KNOWN_PINCODES.put("282004", new LocationCoordinates(27.2280, 78.0160, "Dayalbagh / New Agra, Agra (282004)"));
        KNOWN_PINCODES.put("282005", new LocationCoordinates(27.2140, 78.0210, "Kamla Nagar / Balkeshwar, Agra (282005)"));
        KNOWN_PINCODES.put("282006", new LocationCoordinates(27.1600, 78.0420, "Tajganj / Fatehabad Road, Agra (282006)"));
        KNOWN_PINCODES.put("282007", new LocationCoordinates(27.2150, 77.9780, "Sikandra / Guru Ka Tal, Agra (282007)"));
        KNOWN_PINCODES.put("282008", new LocationCoordinates(27.2020, 77.9650, "Bodla / Awas Vikas Colony, Agra (282008)"));
        KNOWN_PINCODES.put("282009", new LocationCoordinates(27.1950, 78.0080, "Sanjay Place / Civil Lines, Agra (282009)"));
        KNOWN_PINCODES.put("282010", new LocationCoordinates(27.1815, 77.9834, "Shahganj / Saket Colony, Agra (282010)"));
        KNOWN_PINCODES.put("281122", new LocationCoordinates(27.3230, 77.7550, "HCST / Farah, Mathura-Agra Highway (281122)"));
        KNOWN_PINCODES.put("400001", new LocationCoordinates(18.9322, 72.8347, "Fort / South Mumbai (400001)"));
        KNOWN_PINCODES.put("400012", new LocationCoordinates(19.0028, 72.8427, "Parel / KEM Hospital, Mumbai (400012)"));
        KNOWN_PINCODES.put("560001", new LocationCoordinates(12.9779, 77.5952, "MG Road, Bengaluru (560001)"));
        KNOWN_PINCODES.put("560029", new LocationCoordinates(12.9345, 77.5997, "NIMHANS, Bengaluru (560029)"));
        KNOWN_PINCODES.put("226001", new LocationCoordinates(26.8500, 80.9500, "Hazratganj, Lucknow (226001)"));
        KNOWN_PINCODES.put("226014", new LocationCoordinates(26.7450, 80.9380, "SGPGI / Raebareli Rd, Lucknow (226014)"));
        KNOWN_PINCODES.put("302001", new LocationCoordinates(26.9196, 75.8034, "MI Road, Jaipur (302001)"));
        KNOWN_PINCODES.put("500001", new LocationCoordinates(17.3871, 78.4734, "Abids, Hyderabad (500001)"));
        KNOWN_PINCODES.put("500034", new LocationCoordinates(17.4168, 78.4382, "Banjara Hills, Hyderabad (500034)"));
        KNOWN_PINCODES.put("600001", new LocationCoordinates(13.0878, 80.2785, "George Town, Chennai (600001)"));
        KNOWN_PINCODES.put("600006", new LocationCoordinates(13.0604, 80.2496, "Greams Road, Chennai (600006)"));
        KNOWN_PINCODES.put("700001", new LocationCoordinates(22.5726, 88.3639, "BBD Bagh, Kolkata (700001)"));
        KNOWN_PINCODES.put("411001", new LocationCoordinates(18.5204, 73.8567, "Camp, Pune (411001)"));

        // Fallback Regional Prefixes
        PIN_PREFIX_MAP.put("11", new LocationCoordinates(28.6139, 77.2090, "Delhi Region"));
        PIN_PREFIX_MAP.put("12", new LocationCoordinates(28.4595, 77.0266, "Haryana / Gurugram Region"));
        PIN_PREFIX_MAP.put("20", new LocationCoordinates(28.5355, 77.3910, "Western UP / NCR"));
        PIN_PREFIX_MAP.put("28", new LocationCoordinates(27.1850, 78.0050, "Agra / Southwest UP"));
        PIN_PREFIX_MAP.put("22", new LocationCoordinates(26.8467, 80.9462, "Lucknow / Central UP"));
        PIN_PREFIX_MAP.put("40", new LocationCoordinates(19.0760, 72.8777, "Mumbai Region"));
        PIN_PREFIX_MAP.put("41", new LocationCoordinates(18.5204, 73.8567, "Pune / Western Maharashtra"));
        PIN_PREFIX_MAP.put("56", new LocationCoordinates(12.9716, 77.5946, "Bengaluru / South Karnataka"));
        PIN_PREFIX_MAP.put("50", new LocationCoordinates(17.3850, 78.4867, "Hyderabad / Telangana"));
        PIN_PREFIX_MAP.put("60", new LocationCoordinates(13.0827, 80.2707, "Chennai / Northern TN"));
        PIN_PREFIX_MAP.put("70", new LocationCoordinates(22.5726, 88.3639, "Kolkata / South Bengal"));
        PIN_PREFIX_MAP.put("30", new LocationCoordinates(26.9124, 75.7873, "Jaipur / Rajasthan"));
        PIN_PREFIX_MAP.put("38", new LocationCoordinates(23.0225, 72.5714, "Ahmedabad / Gujarat"));
        PIN_PREFIX_MAP.put("16", new LocationCoordinates(30.7333, 76.7794, "Chandigarh / Punjab"));
        PIN_PREFIX_MAP.put("45", new LocationCoordinates(22.7196, 75.8577, "Indore / MP"));
        PIN_PREFIX_MAP.put("46", new LocationCoordinates(23.2599, 77.4126, "Bhopal / MP"));
        PIN_PREFIX_MAP.put("80", new LocationCoordinates(25.5941, 85.1376, "Patna / Bihar"));
        PIN_PREFIX_MAP.put("68", new LocationCoordinates(9.9312, 76.2673, "Kochi / Kerala"));
    }

    public Optional<LocationCoordinates> resolveLocation(String locationInput) {
        if (locationInput == null || locationInput.trim().isEmpty()) {
            return Optional.empty();
        }

        String cleaned = locationInput.trim().toLowerCase();

        // 1. Check exact 6-digit PIN code
        String digits = cleaned.replaceAll("[^0-9]", "");
        if (digits.length() == 6) {
            if (KNOWN_PINCODES.containsKey(digits)) {
                return Optional.of(KNOWN_PINCODES.get(digits));
            }
            String prefix = digits.substring(0, 2);
            if (PIN_PREFIX_MAP.containsKey(prefix)) {
                LocationCoordinates c = PIN_PREFIX_MAP.get(prefix);
                return Optional.of(new LocationCoordinates(c.latitude(), c.longitude(), "PIN " + digits + " (" + c.placeName() + ")"));
            }
        }

        // 2. Check known city names
        for (Map.Entry<String, LocationCoordinates> entry : KNOWN_CITIES.entrySet()) {
            if (cleaned.contains(entry.getKey())) {
                return Optional.of(entry.getValue());
            }
        }

        return Optional.empty();
    }

    public double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth radius in km
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(R * c * 10.0) / 10.0;
    }
}
