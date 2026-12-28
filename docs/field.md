# How to test AEGIS in a supervised drill

This is a protocol and blank log, with no participant results. Stay indoors, use made-up reports, agree on a stop signal and arrange supervision and consent. Never call public responders for a test. Do not enter a hazard area.

## Start with a need

Ask a school safety lead how they currently handle an outage, who records a request, how they verify delivery, and which errors matter most. Ask for examples without collecting personal information. Let them reject scenarios or suggest a safer workflow. Seek review of the script before testing it. For a real service integration, obtain written approval, an agency sandbox, a data agreement and review of operator authority, cancellation and failure handling. There is no outbound dispatch connector in this project.

## Three-device QR test

1. Load the same build on three independent devices. Wait for offline readiness, then switch to airplane mode with Wi-Fi off. Reload. Use the roles Shelter, Courier and Desk. Keep one decision maker.
2. Use two comparable sets of fictional reports, such as School with 5 people needing supplies and Library with 7 needing evacuation. Run five pairs of manual transcription versus QR handoffs. Alternate the method that goes first and rotate reports and roles. Keep the walking distance and return path identical.
3. Start a timer at report creation. Record arrival at Desk and receipt back at Shelter. Compare type, label, count and priority against the original. Attempt a duplicate. For QR, close Burnside before assignment and check that the proposed route avoids it. For the manual baseline, write the same assignment on paper.
4. Stop each trial at 180 seconds. Count timeouts and wrong fields as failures. Report attempts and successes, median successful time, errors, retries, and unresolved failures for each method. Do not omit failures from the denominator. No names, personal notes or device identifiers in the log.
5. Reset the drill, reload to clear ephemeral state, disconnect boards and remove saved QR images and downloaded logs. Ask participants which step was confusing. Obtain permission before quoting anyone.

[Blank results CSV](trials.csv)

## Optional Wi-Fi mesh test

Use three ESP32 DevKit boards and data-capable USB cables. This is a different build from the earlier LoRa experiment. The mesh uses the painlessMesh library for automatic Wi-Fi neighbor discovery and broadcast forwarding. There is no cloud broker. A browser user initiates a broadcast and the receiver reviews packets manually. Browser support requires Web Serial in a secure desktop context.

From the repository root with PlatformIO installed, run the following once for the group.

    cd mesh
    python setup.py
    pio run

The generated src/room.h is ignored by Git. Keep it local. Flash that same build to each board, selecting its port separately.

    pio run -t upload --upload-port COM4

Use the actual USB port on each computer. Close any serial monitors. Power the middle board independently. At both desks open Relay, expand Encrypted ESP32 mesh and connect the respective USB boards. Generate one room key and copy it privately to both desks before connecting. Synchronize clocks. Wait for peers, then create a fictional SOS and select Broadcast over mesh. Open Relay at the other end and import the pending packet. Broadcast a receipt the same way. USB write confirmation does not prove delivery.

First test nearby. Then use a supervised layout where the endpoints cannot connect directly. Check for failure without the middle board, recovery with it, and loss again after removing it. Allow time for the network to reform. Record board counts, delays, failures and duplicate arrivals. A successful nearby broadcast alone cannot prove multiple hops. Do not equate QR handoff counts with physical Wi-Fi hops. No measurements of range or successful wireless delivery have been collected.

## Trust boundaries

Browser-to-browser mesh payloads use Web Crypto AES-256-GCM with random 96-bit nonces, a generated 32-byte group key, five-minute timestamp tolerance and bounded replay tracking in memory. The inbox holds 32 packets. Lost packets have no guaranteed retry. Restarting clears replay state. Anyone holding the key can impersonate a peer. Reconnect with a new key for each drill. The radio network password is separate. Plain QR images, text, local browser storage and downloaded logs are readable to anyone with access. A content security policy restricts script execution to the built bundles. There is no device identity, revocation service, encrypted database, independent security assessment or operational monitoring. Treat imported content as unverified.
