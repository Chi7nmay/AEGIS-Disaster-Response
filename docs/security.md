# Supply desk security

Use a dedicated HTTPS origin and trusted, updated devices. Keep clocks aligned. Open one tab per device. Each SUPPLY-1 request contains a random UUID, creation time, public site, item, quantity and unit. A receipt includes the request ID and SHA-256 digest of the signed request, an issue time and desk label. The courier forwards unchanged messages. A device stores an ECDSA P-256 key in IndexedDB. Each signed envelope carries its own public key. A different person can generate a new key, claim a desk name or issue a false acknowledgement. Confirm the handoff in person or through an independently trusted channel.

The protocol rejects invalid signatures, messages over 1,250 bytes, timestamps over five minutes ahead and messages aged 24 hours or more. A receipt requires an unexpired matching local record. Removing a record retains its ID and expiry inside the encrypted log. The device blocks that ID until expiry, then drops it on the next write. Clearing browser data resets this protection. Separate desks can independently accept a copy. Use a single desk and reconcile discrepancies manually.

The supply log uses AES-256-GCM with a fresh random 96-bit IV for every save and a non-exportable key stored with the ciphertext in IndexedDB. Each save compares revisions inside a write transaction. A stale tab must reload. Close old tabs before upgrading. The first load verifies signed messages from the previous localStorage log, saves the encrypted copy, then removes the plaintext log. If storage validation fails, the log stays locked to avoid overwriting it.

Encryption protects against reading a copied ciphertext alone and detects changes to that ciphertext. A person with an unlocked browser or script running on the same origin can still access records. The key cannot prevent a complete store replacement or rollback. QR images, transfer codes and CSV exports remain readable. Avoid personal details, sensitive locations and medical information. Expiry stops processing but does not erase the record. After reconciliation remove records on each device and delete saved downloads according to group policy. Clearing site data removes keys and cached files too. Browser eviction or a lost device may destroy the only copy. Keep paper records available.

## Training relay trust model

Use one authoritative dispatch desk and fictional data. An observer, a person who finds a phone, a malicious courier or a compromised browser can see plaintext. Browser storage, device security, an accurate clock and the integrity of the served app are assumed. The desk alone reserves units. An assignment receipt records a historical assertion. It does not prove arrival, continued availability or real identity.

## Pair a drill

1. Preload each profile over HTTPS or localhost. Set the same new drill identifier and clear samples before pairing. Reset replaces the local record including pins, seen IDs and outbox. A device key is scoped to the origin and persists across drills. Use separate browser profiles for role separation.
2. In **Relay → Device keys** exchange public keys directly. Compare the entire public key with the peer on a known device. Never trust a key solely because it arrived in the same message. The shelter and desk pin the courier. The courier adds the shelter and desk separately. Each device must pin all direct peers.
3. Enable signing and the paired-only requirement on every device. An unsigned packet must then fail. Leave open mode only for legacy drill compatibility. No operator registry or certificate authority binds keys to real people.
4. Save a request and carry the QR or transfer text. Use **Retry last outgoing QR** to retry an interruption. The outbox retains the most recent send, not an unlimited delivery queue. Superseded and expired packets must be regenerated where applicable. Replay the same signed message after a receiver reload to verify duplicate refusal.
5. If a device is lost, stop the exercise, export the ledger, reset all peers with a fresh drill and pair known devices again. Clearing origin storage destroys the device key and local drill. There is no remote key revocation or recovery service.

## Protocol

Legacy NASHIK-1 uses an FNV error check, a UUID, request fields, one-hour expiry, hop counter and optional ordered assignment or release event. Content under an existing request ID must match. The protocol does not support editing an issued request in place. Make a fresh request and reconcile manually. New desk events supersede earlier revisions. Stale and conflicting receipts are rejected, while an unseen release cannot be inferred.

AEGIS-S1 wraps the unchanged payload with a fresh UUID and raw P-256 public key. Web Crypto signs the JSON array of version, ID, key and payload using ECDSA with SHA-256. The private key is nonextractable and stored in IndexedDB. Verification checks the pinned last hop, signature, seen IDs and the inner protocol. Accepted envelope IDs, signer and time are saved alongside the request under the same revision check. Every forward is signed anew. The courier can substitute its own content. This is hop verification, not proof of origin or confidentiality. Strict mode is a device preference, not a tamper-proof policy. A compromised origin could use keys without exporting them.

LocalStorage retains the newest 200 activity records. Concurrent tabs are unsupported. Version checks reduce stale overwrites but are not transactional across processes. Clearing data clears duplicate memory. Physical camera reliability, malicious insiders, key rotation and a signed three-device field exercise remain open.
