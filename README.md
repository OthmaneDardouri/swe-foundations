# SWE Foundations: 4 weeks, theory first

**The goal:** when you finish, you can design and lead a proof of concept (PoC), make sound engineering choices, and explain what each one costs and when it would be wrong.

A 20-day program to understand how real software is designed, built and run, and **why** engineers make the choices they make. You don't write code here, but you read some: short, tested examples in Python, C#/.NET, SQL and React show how each idea looks in reality. The rest is diagrams, simulations, real failures and hard questions.

**Time:** 2 to 2.5 hours a day, 5 days a week. Hard limit: 3 hours.

## The whole map

```mermaid
flowchart LR
    W1["WEEK 1<br/>How a system works<br/>request, API, data, state"] --> W2["WEEK 2<br/>How to design it well<br/>principles, architecture, tests"]
    W2 --> W3["WEEK 3<br/>What users touch<br/>browser, UI state, security"]
    W3 --> W4["WEEK 4<br/>How it survives production<br/>deploy, observe, scale, AI"]
    W4 --> F["FINAL<br/>Design a system<br/>and defend it"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class W1 who
    class W3 good
    class F bad
    class W2 ask
    class W4 data
```

## The course site

Open [`site/index.html`](site/index.html) in your browser (download or clone the repo first; GitHub only shows its source). It contains the whole course:

- **16 lessons.** Each has an experiment to try, numbered figures, a real case with its source, code to read, and a *design exercise*: a decision, then one condition changes and you decide again.
- **3 checkpoints**, one for each of the first three weeks.
- **Trade-offs:** one card per lesson with what a choice gives, what it costs, and when it's wrong.
- **PoC case studies.** You lead a PoC for three different clients. The twelve decisions are the same, the best answers are not. You leave with a written design record.

The neon signs on the first page are links to lessons. Sound is off until you press the speaker at the top right. If your computer is set to reduce motion, the page stays still.

Read the [PoC playbook](PLAYBOOK.md) before the case studies.

## Start here

1. Open this repo in Claude Code, or attach it to a chat with Claude.
2. Say **"start today's session"**.
3. Claude reads [CLAUDE.md](CLAUDE.md) (how to teach you) and [PROGRESS.md](PROGRESS.md) (where you are), then runs the session.

At the end of each session Claude updates `PROGRESS.md` and commits it. That file is your memory between sessions.

| File | What it is for |
|---|---|
| [ROADMAP.md](ROADMAP.md) | The 20 days, what each one proves, and a fast lane |
| [PROGRESS.md](PROGRESS.md) | Scores, weak spots, what to review and when |
| [PLAYBOOK.md](PLAYBOOK.md) | How to scope, build, lead and close a PoC |
| [CHOICES.md](CHOICES.md) | One-page cheat sheet: "when do I pick what?" |
| [CASES.md](CASES.md) | All the real cases, with their original sources |
| `site/` | The course site, generated from the lessons |
| `lessons/` | 16 lessons |
| `exams/` | 3 weekly exams and the final |
| `exams/rubrics/` | Marking guides. Don't open these before the exam |
| `notes/` | Your own words, one file per day |

## What a day looks like

```mermaid
flowchart LR
    A["Recall quiz<br/>15 min<br/>no notes"] --> S["Simulation<br/>5 min<br/>predict, then play"]
    S --> B["Lesson<br/>35 min<br/>redraw the diagrams"]
    B --> C["Real case<br/>20 min<br/>predict, then read"]
    C --> K["Real code<br/>10 min<br/>explain it in words"]
    K --> D["Look at it live<br/>10 min<br/>observe"]
    D --> E["Hard questions<br/>40 min<br/>answer out loud"]
    E --> F["Log<br/>10 min<br/>scores"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class A,F who
    class D,S good
    class C,E ask
    class K data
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
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class T,UI who
    class DB,Q data
```

## Two honest limits

- **Theory will not replace hands-on practice.** After this program you should be able to follow a design discussion, review a proposal and ask the right questions. Fast debugging and deployment skills only come from doing. The "look at it live" parts reduce the gap; your real work closes it.
- **Keep employer code, data and internal details out of this repo.** Describe work situations in general terms only.
