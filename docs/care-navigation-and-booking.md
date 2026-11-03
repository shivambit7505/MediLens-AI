# Care navigation, provider search, and booking

## What is implemented

- The authenticated care navigator uses a selected report owned by the current user, or the latest completed report when no report ID is selected.
- Specialty guidance is based only on extracted measurements marked `HIGH`, `LOW`, or `CRITICAL`. Text describes report-range flags and possible clinician interpretation; it does not diagnose, prescribe, or assign urgency.
- The user can confirm a suggested specialty or enter another specialty, provide a city, and explicitly consent before searching.
- The provider search adapter receives only the chosen specialty, city, and telehealth filter. It does not receive report IDs or biomarker values.
- `ProviderDirectoryClient` is the backend integration boundary. The installed `UnavailableProviderDirectoryClient` deliberately returns no providers and reports `available: false`.
- `appointmentBookingAvailable` is always false until a provider-specific real-time slot and booking integration is implemented. No appointment request, slot hold, or booking is made by this version.
- Triage remains a separate deterministic flow. Specialty suggestions are not an emergency or urgency assessment.

## API contract

All provider endpoints require the user's JWT.

### `GET /api/v1/providers/recommendations`

Optional query parameter: `reportId` (UUID). If omitted, the latest completed report is used. A supplied report must belong to the authenticated user; otherwise the API returns `404`.

The response contains:

- `recommendations`: guidance and flagged values, or an empty array when no completed report or no flagged measurements are available.
- `providerDirectoryAvailable`: whether a real directory adapter is configured.
- `appointmentBookingAvailable`: currently `false`.
- `providerDirectoryMessage` and `statutoryDisclaimer`.

### `POST /api/v1/providers/search`

```json
{
  "specialty": "Cardiology",
  "city": "Boston",
  "telehealthOnly": false,
  "consentToShare": true
}
```

`specialty` and `city` are required (maximum 100 characters), and `consentToShare` must be `true`. The response is `{ "available": false, "providers": [], "message": "..." }` until the directory adapter is configured. The endpoint does not accept or forward health-report content.

There is intentionally no slot, appointment-request, or booking endpoint yet. Adding one before the selected provider's exact slot/booking semantics are known would risk stale availability or a false confirmation.

## Details needed to enable live services

No vendor or API documentation was provided, so this repository does not select a vendor, fabricate provider records, or contain provider credentials. To implement the directory adapter, supply:

1. Provider directory/vendor name, API documentation URL/version, sandbox, and the endpoints and parameters for specialty, city/geographic radius, telehealth, and provider detail searches.
2. The vendor's authentication method and required scopes, plus the names/types of credentials it requires (for example API key or OAuth client credentials). Supply credentials only through the deployment secret manager; do not paste or commit secret values.
3. Provider identity and verification data available from the source, address/geocoding and distance semantics, specialty taxonomy, acceptance/telehealth fields, attribution requirements, rate limits, and error/pagination behavior.

To implement real-time booking, also provide:

1. The booking vendor and its slot-search, hold/revalidation, confirmation, cancellation, and rescheduling API documentation and sandbox.
2. Slot timezone and expiration rules, idempotency requirements, and the definitive success/failure response that proves an appointment was booked.
3. The patient identity/contact fields and health information (if any) the vendor requires, consent language/legal basis, data retention rules, and any privacy/compliance requirements.
4. Webhook event types, signature verification, retries, and reconciliation requirements for cancellations or provider-side changes.
5. Credential names/types and rotation expectations for the selected vendor, to be supplied through a secret manager after the integration design is approved.

Until these details are provided and an adapter is tested against its sandbox, the UI must continue to state that provider search and online booking are unavailable. A failed or unsupported vendor call must never be shown as a successful booking.

## Frontend API base URL

Vite embeds the backend URL when building the frontend image. Set `VITE_API_BASE_URL` in the build environment (or `.env` used by Docker Compose); changing a container runtime environment variable after the static bundle was built does not change it. The default local value is `http://localhost:8080/api/v1`.
