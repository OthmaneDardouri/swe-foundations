# SWE Foundations: 4 weeks, theory first

A 20-day program to understand how real software is designed, built and run, and **why** engineers make the choices they make. You don't write code here. You look at diagrams, study real failures, defend decisions and answer hard questions.

**Time:** 2 to 2.5 hours a day, 5 days a week. Hard limit: 3 hours.

## The whole map

```mermaid
flowchart LR
    W1["WEEK 1<br/>How a system works<br/>request, API, data, state"] --> W2["WEEK 2<br/>How to design it well<br/>principles, architecture, tests"]
    W2 --> W3["WEEK 3<br/>What users touch<br/>browser, UI state, security"]
    W3 --> W4["WEEK 4<br/>How it survives production<br/>deploy, observe, scale, AI"]
    W4 --> F["FINAL<br/>Design a system<br/>and defend it"]
```

## Start here

1. Open this repo in Claude Code, or attach it to a chat with Claude.
2. Say **"start today's session"**.
3. Claude reads [CLAUDE.md](CLAUDE.md) (how to teach you) and [PROGRESS.md](PROGRESS.md) (where you are), then runs the session.

At the end of each session Claude updates `PROGRESS.md` and commits it. That file is your memory between sessions.

| File | What it is for |
|---|---|
| [ROADMAP.md](ROADMAP.md) | The 20 days, what each one proves, and a fast lane |
| [PROGRESS.md](PROGRESS.md) | Scores, weak spots, what to review and when |
| [CHOICES.md](CHOICES.md) | One-page cheat sheet: "when do I pick what?" |
| [CASES.md](CASES.md) | All the real cases, with their original sources |
| `lessons/` | 16 lessons |
| `exams/` | 3 weekly exams and the final |
| `exams/rubrics/` | Marking guides. Don't open these before the exam |
| `notes/` | Your own words, one file per day |

## What a day looks like

```mermaid
flowchart LR
    A["Recall quiz<br/>15 min<br/>no notes"] --> B["Lesson<br/>40 min<br/>redraw the diagrams"]
    B --> C["Real case<br/>25 min<br/>predict, then read"]
    C --> D["Look at it live<br/>15 min<br/>observe, no coding"]
    D --> E["Hard questions<br/>40 min<br/>answer out loud"]
    E --> F["Log<br/>10 min<br/>scores and weak spots"]
```

## The running example: LineSense

Every lesson uses the same **invented** product, so ideas build on each other.

> **LineSense** monitors packaging machines. Sensors send temperature and vibration readings. The backend stores them and raises alerts. Technicians watch a dashboard. Later, an AI assistant drafts maintenance reports. Several factories (customers) use it.

```mermaid
flowchart LR
    M["Machines<br/>with sensors"] -->|readings| API["Backend API"]
    API --> DB[("Database")]
    API --> Q["Job queue"]
    Q --> W["Workers<br/>alerts, AI reports"]
    W --> DB
    UI["Dashboard<br/>in the browser"] <-->|HTTP| API
    T["Technician"] --> UI
```

## Two honest limits

- **Theory will not replace hands-on practice.** After this program you should be able to follow a design discussion, review a proposal and ask the right questions. Fast debugging and deployment skills only come from doing. The "look at it live" parts reduce the gap; your real work closes it.
- **Keep employer code, data and internal details out of this repo.** Describe work situations in general terms only.
