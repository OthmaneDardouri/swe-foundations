# Marking guide: exam 3

> Learner: stop here if you haven't taken the exam.

Partial points are fine. A right choice without a reason earns at most half.

**1 (3).** HTML to DOM and CSS to style tree (1). Render tree, layout, paint, composite (1). Mentions what blocks: CSS, scripts (1).

**2 (3).** Waiting happens outside the main thread (1). Replies are queued and handled one at a time (1). Computation holds the thread, so no clicks or drawing (1).

**3 (3).** Describe the screen for any state, the framework updates it (2). Prevents parts of the screen from contradicting each other (1).

**4 (3).** Who you are / what you may do (1). A bug in each, e.g. weak password reset; changing an ID in the URL (2).

**5 (4).** Two copies of the same fact, updated separately (2). One source of truth, and compute what can be derived (2).

**6 (4).** Three from: slow device, slow or unstable network, distance, larger data, old browser, interference from company proxy (2). Real-user data at p75 or p95, by device and location, LCP and INP (2).

**7 (4).** One point each for three, from different lessons; the fourth for how to tell them apart (logs, versions). Examples: lost update by another user (3, 12); optimistic interface that hid a failure (12); saved to a server's memory (1); read from a stale replica or cache (4, 18); restored after failover (18); saved without being valid and discarded later (2).

**8 (8).**
- Decisions: database. Position and filter: URL. Text being typed: local, with saved drafts. List: cached server data. Progress: computed (2).
- Loading, empty, error, partial, stale, finished, conflict, "changed by someone else" (2).
- Version number with a clear conflict message, or assigned sections (2).
- Real measures: highlight differences, require individual approval for safety sentences, no "approve all" on those, insert known errors to measure attention, sensible batch size (2). "Remind them to be careful" earns 0.

**9 (8).**
- Boundaries: upload, link visitor, chat text, *document content itself*, LLM provider (2).
- Four serious risks in a defensible order, e.g. customer data crossing over; open or guessable links; instructions hidden in the PDF; malicious files; cost abuse (3).
- Fitting controls, e.g. check tenant on every request; expiring links that can be cancelled, with login; read-only tools with the user's rights; isolated file processing and limits; quotas (2).
- An honest remaining risk (1).

**Below 28:** repeat the weakest: browser and speed (1, 2, 6), state (3, 5, 7, 8), security (4, 9).
