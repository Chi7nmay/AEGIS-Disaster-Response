# AEGIS | Two minutes without internet

**HackOut! category — Sustainability, community flood resilience**

A school shelter and a rescue desk have lost connectivity. A volunteer moves between them. Can a report get through, and can the shelter find out that somebody received it?

## Before the judges arrive

Use three independent browsers or devices with the same build. Call them Shelter, Courier and Dispatch. Open the hosted app over HTTPS, allow camera access on devices that will scan, and wait for Offline ready. Alternatively, open the standalone HTML from disk on laptops. Some mobile file viewers block JavaScript. Test on your own hardware before the event.

Select Drill guide → Reset this device's drill on each browser. Disconnect Wi-Fi and cellular data. Keep the apps open. The scanner needs a sharp, unobstructed QR. Increase screen brightness and leave a white margin. Import QR also works with saved images transferred locally. If you use the text fallback, tell the judges.

## Live script

**0–20 seconds.** “You can walk a message across a dead zone. The harder part is making sure the next person can read it, avoid dispatching twice on one desk, and get an answer back. We're going to try all three with no internet.”

**20–45 seconds.** Invite a judge to choose a fictional shelter name and headcount on Shelter. Choose New SOS. Keep the default Old Town street pin for a predictable bridge crossing. Create the code. On Courier, open Relay → Scan QR. Choose Forward by QR. Dispatch scans Courier's screen. Show the hop count. If time permits, scan the same QR again to demonstrate duplicate rejection.

**45–75 seconds.** On Dispatch, choose View route. “This is real Portland street geometry with invented reports and closures. The nearest simulated unit is 1.21 km away.” Close Burnside in Flood controls. “Now it's a different unit, 1.71 km away across Steel Bridge.” Close all five bridges. Show that there is no modeled road route. Return to Stage 1.

**75–105 seconds.** Choose Dispatch R-01. The receipt appears. Courier scans it and selects Pass receipt back. Shelter scans Courier's return code. Show the matching label on the original device.

**105–120 seconds.** “The shelter knows a matching response came back. It still can't prove who sent it. This is a training tool, not a deployment-ready emergency network. Our next field test would measure delivery time and errors with a supervised group of volunteers.”

## Backup and technical questions

- On one device, use three separate browser profiles, Save QR, and Import QR. This tests the data path without testing an optical scan.
- Only one laptop and one browser? Show the Old Town reroute, test the all-closed condition, then reopen and compare simultaneous assignments under Allocation.
- No radio mesh is running. People physically carry stored messages. An eight-hop limit bounds forwarding. Receipts are plaintext, unverified, and never automatically move a local unit.
- No quantum computer is required. The exact solver makes the proposal. The quantum simulator is an experiment, and its most likely valid result may be worse.
- Avoid real names, medical information, and genuine emergencies. Do not claim physical testing that your team has not conducted.

## Evidence to collect

Run five trials each with a short note and a longer note. Log the time from creation to first delivery and from creation to return receipt, number of retries, whether a duplicate appeared, and whether the final name, location and headcount matched. Compare against volunteers manually retyping the same reports. Report failed trials and the sample size. Ask participants for consent and keep the drill anonymous.
