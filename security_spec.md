# VeloPulse Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict User Isolation (PII & Workspace)**: Every document under `/users/{userId}` (including `accounts`, `chats`, `messages`, and `sessions`) is readable and writable **only** by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate**: No subcollection record (`accounts`, `chats`, `messages`, `sessions`) may be created unless the parent `/users/{userId}` document exists.
3. **Immutable Identity & Creation Time**: `ownerId` and `createdAt` can never change after creation, and `createdAt`/`updatedAt`/`lastActiveAt` must match `request.time`.
4. **Bounded Payloads**: Every string, array, and ID field has explicit type, regex, and max-length enforcement to block resource exhaustion and injection payloads.
5. **No Plaintext Credentials**: Passcode App Lock stores only a random salt and SHA-256 hash (`passcodeSalt`, `passcodeHash`) — never plaintext PINs.
6. **Zero Shadow Fields**: `create` enforces `hasAll` + `hasOnly`; `update` enforces `affectedKeys().hasOnly(...)` per action branch and calls `isValid[Entity](incoming())`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-user read**: User B attempts `get /users/userA`.
2. **Cross-user list**: User B attempts `list /users/userA/messages`.
3. **Unverified email spoof**: User with `email_verified: false` attempts `create /users/userA`.
4. **Identity spoofing**: User A creates `/users/userA/accounts/acc_1` with `ownerId: "userB"`.
5. **Shadow field injection**: User A creates `/users/userA` with extra ghost field `isAdmin: true`.
6. **ID poisoning**: User A creates `/users/userA/chats/` with ID `"bad id!!;drop"` or > 128 chars.
7. **Timestamp forgery**: User A creates `/users/userA/messages/m1` with `createdAt: 0` instead of `serverTimestamp()`.
8. **Immutable owner mutation**: User A updates `/users/userA/chats/c1` changing `ownerId`.
9. **Oversized message text**: User A creates a message with `text` length > 4000 characters.
10. **Invalid chat type**: User A creates a chat with `type: "secret_backdoor"`.
11. **Unbounded array injection**: User A updates `memberIds` to contain 100 items (> 35 limit).
12. **Blanket root collection access**: Any user reads/writes `/unknownCollection/doc1`.
