# AEGIS relay • first component

Fictional training only. Run `node --test` from this directory with Node 24. No dependencies. No browser or camera integration yet.

The caller supplies a trusted, validated local request with drill and request identifiers, positive revision, allowed unit strings, expiry in Unix milliseconds and a history array specific to that request. The input text is a JSON array ordered as follows.

    ["reply/1", drill, requestId, revision, sequence, event, unit, expiresAt]

Use positive integer sequence numbers per revision from one simulated desk. Events are assigned or released. Store only the returned history under that request, serializing simultaneous imports. Keep dispatch state separate. Display observations with time and an unverified label. Never use this return value to remove a waiting request or confirm an assignment. A duplicate adds nothing. Conflicts and the 32-entry limit require human review.

A newer observed sequence can flag a delayed older one. An unseen release is undetectable. A fabricated sequence can interfere with later observations. There is no authentication, clock synchronization, durable storage or guarantee of actual delivery. The byte limit applies after scanning. Never use real incident information.

## Team integration priorities

1. Implement request creation, revision handling and local persistence. Preserve pending state through a reload and QR generation.
2. Connect the courier and desk on isolated devices. Keep the assignment ledger at the desk. Distinguish local assignment from an unverified reply.
3. Verify one round trip in airplane mode with real cameras, then deliberately withhold a reply and repeat a scan. Record evidence separately from unit tests.
