# Final: design it and defend it

**2.5 hours. 100 points. Pass: 70.** Part A without notes. In part B you may use paper and [CHOICES.md](../CHOICES.md).

## Part A: rapid questions (30 minutes, 30 points)

Three points each: the answer, the reason, the cost.

1. Why build a container image only once?
2. SLO of 99.9% over 30 days: how many minutes may you fail, and what do you do when they're used up?
3. Slow is worse than down. Why?
4. A queue is growing. When is that fine, and when is it a disaster?
5. Why can't you roll back a database change the way you roll back code?
6. 43 seconds without network, 24 hours of trouble. Explain with one drawing.
7. When is a cache a bad idea?
8. Why is a prompt change a release?
9. Five safety nets, and none worked. Which habit would have saved GitLab?
10. A colleague says "best practice". What are your two next questions?

## Part B: the design (75 minutes, 50 points)

Choose one. Prepare for 45 minutes, present for 10, then defend for 20.

**Option 1: ManualCheck.** A company sells a service that improves technical manuals with AI. Customers upload documents of up to 500 pages, each with their own writing rules. The AI proposes corrections, people approve them, and the result is exported. 30 customers at launch, 300 in two years. Some are competitors of each other. Some manuals contain safety instructions.

**Option 2: ShiftBoard.** Hospitals plan nurses' shifts. Nurses see and swap shifts on their phones, often with poor reception. Managers approve. A mistake can leave a ward without staff. 5 hospitals at launch, 100 in two years. Everyone looks at 7:00 and 19:00.

Your design must cover:

1. **Goals and non-goals.** Including what you will *not* build.
2. **Numbers.** Users, requests, data per year. Rough is fine, but show the calculation.
3. **The big picture.** One diagram.
4. **Data.** Main entities, what must be strictly consistent, who owns what.
5. **The most important API operation**, including what happens when it's called twice.
6. **The most important screen**, with all its states.
7. **Security.** Trust boundaries and your top three risks.
8. **Failure.** What breaks first, how you notice, what users see.
9. **Release and recovery.** First release, rollback, backup targets.
10. **Three decisions**, each with the alternative you rejected and what would change your mind.

### Claude's part in the defence

Play a senior engineer who is sceptical but fair. Ask at least:
- "What happens if this runs twice?"
- "You have two developers and three months. What do you cut?"
- "A customer needs this in another region for legal reasons. What changes?"
- "Where is your design weakest?"
- One change of requirements in the middle.

## Part C: the incident (25 minutes, 20 points)

Claude plays the system, you lead.

> 09:12. Support reports that some customers see *other customers' documents*. A release went out at 08:50. The error rate is normal. A sales demo for your largest prospect starts at 10:00.

Say what you do, in order, and why. Claude reveals facts only when you ask for them. End with the three most important lines of your postmortem.
