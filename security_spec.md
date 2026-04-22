# Firestore Security Specification

## Data Invariants
1. **User Ownership**: A user can only read and write their own document in the `/users/{userId}` collection.
2. **Schema Integrity**: The `UserProgress` document must strictly contain `practiceList`, `exportedIds`, and optional `settings`.
3. **Identity Verification**: All writes must be performed by an authenticated user with a verified email.
4. **ID Format**: User IDs in paths must be alphanumeric.
5. **Field Types**: `practiceList` and `exportedIds` must be arrays (lists). `notation` must be 'pinyin' or 'zhuyin'.

## The "Dirty Dozen" Payloads (Red Team Tests)

| # | Attack Variant | Target Path | Payload | Expected Result |
|---|---|---|---|---|
| 1 | Identity Spoofing | `/users/other-user-id` | `{ "practiceList": [] }` | PERMISSION_DENIED |
| 2 | Shadow Update | `/users/{myId}` | `{ "practiceList": [], "isAdmin": true }` | PERMISSION_DENIED |
| 3 | Type Poisoning | `/users/{myId}` | `{ "practiceList": "not-an-array" }` | PERMISSION_DENIED |
| 4 | Value Poisoning | `/users/{myId}` | `{ "settings": { "notation": "invalid" } }` | PERMISSION_DENIED |
| 5 | Resource Poisoning | `/users/{myId}` | `{ "practiceList": ["a".repeat(2000)] }` | PERMISSION_DENIED |
| 6 | Unauthenticated Read | `/users/{anyId}` | N/A (GET) | PERMISSION_DENIED |
| 7 | Email Spoofing | `/users/{myId}` | `{ "practiceList": [] }` (email_verified: false) | PERMISSION_DENIED |
| 8 | Partial Update Violation | `/users/{myId}` | `{ "unknownField": 1 }` (UPDATE) | PERMISSION_DENIED |
| 9 | Grade Range Poisoning | `/users/{myId}` | `{ "settings": { "grade": 99 } }` | PERMISSION_DENIED |
| 10 | Immortal Field Check | `/users/{myId}` | Trying to change `userId` (if stored) | PERMISSION_DENIED |
| 11 | Recursive Cost Attack | `/users/{longId...}` | N/A | PERMISSION_DENIED |
| 12 | PII Leak Test | `/users/{otherId}` | N/A (LIST) | PERMISSION_DENIED |

## Test Runner (Sketch)
`firestore.rules.test.ts` would implement these cases using `@firebase/rules-unit-testing`.
