## The last crossing

**HackOut! · Sustainability · Community resilience**

AEGIS is a flood-response training exercise for student volunteers. It asks two questions. When should a team move before the roads close? How can a shelter pass a report when the internet is down?

### Inspiration

A student at a shelter can see who is waiting. A dispatcher across the river can see where the available teams are. Both pieces of information matter, and a closed bridge can make a late decision impossible to reverse.

### What it does

The [interactive research companion](../public/research/index.html) runs two dispatch policies on the same synthetic district. A judge can change the warning, the actual closure time and the distribution of calls. The experiment shows how a forecast can help and how it can leave teams on the wrong bank.

A separate Portland prototype uses 5,745 road nodes derived from OpenStreetMap. A volunteer can show another device an SOS QR code, carry it to a dispatch desk, and relay a matching receipt back. The software rejects a repeated report ID at a single desk. A person must physically carry the message. There is no automatic mesh network.

### What we tested

The benchmark holds two things fixed. The dispatcher expects six of nine calls west of the river, and the final bridge closes at minute eight. We vary the actual number of western calls. Every row below uses the same 250 seeds for both policies. Values are mean simulated headcounts reached by minute 24.

| Western calls | Wait | Stage early | Difference | Early wins / ties / losses |
| --- | ---: | ---: | ---: | ---: |
| 0 | 39.8 | 13.8 | −26.0 | 0 / 0 / 250 |
| 2 | 31.5 | 22.5 | −9.0 | 14 / 4 / 232 |
| 3 | 27.2 | 26.6 | −0.6 | 98 / 22 / 130 |
| 4 | 22.8 | 31.2 | +8.4 | 230 / 5 / 15 |
| 6 | 13.8 | 37.8 | +24.0 | 250 / 0 / 0 |
| 9 | 0.0 | 28.0 | +28.0 | 250 / 0 / 0 |

**The most informative case is three western calls.** Early staging wins 98 trials and loses 130. Its mean difference is −0.6 people with an approximate 95% interval of −1.3 to +0.1. That interval includes zero. The location of the calls matters more than a single impressive demo score.

### How it works

1. A seeded generator creates nine reports with onset times, locations and group sizes. Each pair shares the same input.

2. The warning rule sends two of three units west in the default exercise. The other policy keeps all units at their initial eastern positions until calls arrive.

3. Dijkstra’s algorithm chooses the shortest currently open route in the synthetic district. The Portland prototype separately uses A* and compares its assignment options through exact enumeration, a greedy baseline and an educational QAOA statevector simulation.

4. The experiment records waiting calls, team travel, time utilization, isolation, and people reached. A responder arriving at a node counts as reaching that group. This does not represent evacuation, treatment or lives saved.

5. There are no calls before minute eight. This deliberately favors a clean test of prepositioning. It also means that the reactive policy has no opportunity to cross before a minute-eight cutoff. Real emergencies can begin earlier. The model excludes congestion, uncertain travel times, finite vehicle capacity and team safety constraints.

### Validation and limitations

The research engine passed timing, count and closure consistency checks over 2,500 matched pairs. Separate browser tests of the Portland prototype exercised QR image handoffs through three isolated sessions and a return receipt. A synthetic camera feed verified scanning. Physical hardware and volunteer field trials remain unverified.

### What comes next

Ask a school safety lead to review a fictional scenario. Compare handwritten transcription and QR handoff with five supervised trials of each method. Record unsuccessful transfers as well as delivery time, transcription errors, retries and matching receipts. Collect no personal emergency information.

## 90-second live pitch

**0–15 seconds**  “A bridge closes at minute eight. The first request for help arrives at minute eight. Which side of the river should the teams already be on?”

**15–40 seconds**  Choose Compare, Likely isolation, then Replay. “Here are two versions of the same exercise. Both get the same nine calls. Only one sends teams across early. In this run it reaches 40 people versus 17.”

**40–60 seconds**  Choose Wrong bank. “Now keep that same warning but put every request on the east side. The team that moved early reaches 17 people. The team that waited reaches 46. That failure is why we built the comparison.”

**60–78 seconds**  Open Research. “Each row is 250 paired trials. By changing one assumption we can see where the strategy starts to hurt. Those are modeled arrivals, not real rescues.”

**78–90 seconds**  “Our goal is to give a school safety team a place to practice before a warning becomes a real decision.”

## Before submission

Confirm the current competition rules, eligibility, team size, dates, external libraries and AI disclosure requirements. The overview screenshot lists high-school students aged 13–18 in teams of two to four. The full scoring rubric and AI terms have not been independently verified.

**Contribution disclosure draft**  OpenAI Codex generated the prototype implementation, simulation tests and initial written material. Describe the team’s actual design decisions, changes, independent checks and field trials before submitting. Do not claim work that the team has not performed.

Map attribution for the Portland prototype belongs to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The synthetic exercise uses a constructed graph with no real place names. Both are for training only.
