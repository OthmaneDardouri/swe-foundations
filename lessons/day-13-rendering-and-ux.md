# Day 13: rendering, speed and good UX

**Big question:** where should the page be built, and what does the user see when things go wrong?

## 1. The picture: who cooks?

```mermaid
flowchart LR
    subgraph CSR["CLIENT-SIDE (CSR): a meal kit"]
        direction TB
        A1["empty page"] --> A2["load JavaScript"] --> A3["fetch data"] --> A4["draw"]
    end
    subgraph SSR["SERVER-SIDE (SSR): a restaurant"]
        direction TB
        B1["server fetches data<br/>and builds HTML"] --> B2["page visible"] --> B3["load JavaScript"] --> B4["interactive"]
    end
    subgraph SSG["STATIC (SSG): a ready meal"]
        direction TB
        C1["built once,<br/>at release time"] --> C2["served from a CDN<br/>near the user"]
    end
    CSR ~~~ SSR ~~~ SSG
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class B1,C1 who
    class A4,B2,B4,C2 good
    class A1,A2,A3 ask
    style CSR fill:none,stroke:#8a93a6
    style SSR fill:none,stroke:#8a93a6
    style SSG fill:none,stroke:#8a93a6
```

*Figure 13.1: Three places to build a page, compared with three ways to eat.*

| | CSR | SSR | SSG |
|---|---|---|---|
| First view | slow | fast | fastest |
| Later clicks | very fast | depends | fast |
| Fresh data | yes | yes | only after a rebuild |
| Search engines | weaker | good | good |
| Server work | low | each request | almost none |
| Good for | internal dashboard | shop, news | docs, blog, landing page |

A **CDN** is a network of servers around the world that keep copies near users. It attacks the one thing you can't optimise: distance.

**LineSense:** the dashboard is behind a login and stays open all day, so CSR is fine. The public website should be static. **One product, two answers.** Modern frameworks such as Next.js let you mix them per page.

## 2. Three speeds users feel

Google's **Core Web Vitals** name them:

```mermaid
flowchart LR
    L["LCP<br/>When do I see<br/>the main thing?<br/>good: up to 2.5 s"] --> I["INP<br/>When I click,<br/>does it react?<br/>good: up to 200 ms"] --> C["CLS<br/>Does it jump<br/>around?<br/>good: up to 0.1"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    class C,I,L who
```

*Figure 13.2: The three Core Web Vitals, and what counts as good.*

Judged at the 75th percentile of real users, not on your laptop.

| Problem | Usual cause | Usual fix |
|---|---|---|
| Slow LCP | slow server, huge image, too much JavaScript | caching, right-size images, less code |
| Bad INP | long work on the main thread | split it, move it away (day 11) |
| Jumping page | images without reserved space | give them dimensions |

## 3. Every screen has at least five states

Designers draw the ideal one. Users live in all of them.

```mermaid
stateDiagram-v2
    [*] --> Loading
    Loading --> Data: arrived
    Loading --> Empty: nothing there
    Loading --> Error: failed
    Data --> Partial: one part failed
    Data --> Stale: connection lost
    Error --> Loading: try again
    Stale --> Data: reconnected
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class Empty,Loading who
    class Data good
    class Error bad
    class Partial,Stale ask
```

*Figure 13.3: The states of one screen. Most designs show only 'Data'.*

| State | Bad | Good |
|---|---|---|
| Loading | white screen | the page outline, or progress if it's long |
| Empty | "No data" | "No alerts in the last 24 hours. Last reading 2 minutes ago." |
| Error | "Error 500" | what happened, whether their work is safe, what to do |
| Partial | the whole page fails | the broken panel says so, the rest works |
| Stale | old numbers that look live | "Last updated 10:42, reconnecting" |

> **Stop and predict.** The temperature chart shows 60 degrees, calmly. The connection died 20 minutes ago. How bad is this?
>
> *Worse than an error. The technician trusts it. In monitoring, **silent staleness is the most dangerous state**. Always show the age of the data.*

## 4. UX principles an engineer needs

- **Always answer.** Under about 0.1 s feels instant. Around 1 s breaks the flow of thought. Past about 10 s, people leave, so show progress or let them continue elsewhere.
- **Prevent, then forgive.** Undo is better than "Are you sure?", which people click without reading. Keep confirmation for what really can't be undone, and name the thing: "Delete machine 42 and its 3 years of history?"
- **Keep what they typed.** A form that empties after an error is unforgivable.
- **Don't rely on colour alone.** About 1 in 12 men has some colour blindness. Add an icon or text.
- **Consistency.** People spend most of their time on *other* sites. Work the way they expect.

## 5. Real case: the BBC and the price of a second

**Situation.** You run a site where the content is excellent and free. Pages take a second longer than they could. Does it matter? Predict a number.

The BBC found that it lost **an additional 10% of users for every additional second** of load time.

```mermaid
flowchart LR
    A["Slow page"] --> B["Users leave before<br/>it loads"] --> C["They are missing<br/>from your statistics"] --> D["Your average user<br/>looks fast and happy"] --> E["You decide speed<br/>is fine"]
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class A,B bad
    class C,D,E ask
```

*Figure 13.4: Slow pages remove their own victims from the statistics.*

**Why it matters**
- The people hurt most don't appear in your data, since they left before it was recorded. You know this as **survivorship bias**.
- It's an observation from one site, not a law of physics. Slow pages may also be the heavier ones, or be seen on worse phones. Use it as a reason to measure *your* users, not as a formula.
- Speed is a feature that competes with others. Give it a budget, for example "no page over 200 KB of JavaScript", and check it automatically, or it will be lost a little at a time.

## 6. In real code

How a team makes sure nobody forgets a state: TypeScript refuses to compile until every one is handled.

**TypeScript (React)**

```tsx
type Panel =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "empty"; lastReading: string }
  | { kind: "data"; celsius: number; ageSeconds: number };

export function TemperaturePanel({ panel, retry }: { panel: Panel; retry: () => void }) {
  switch (panel.kind) {
    case "loading":
      return <p aria-busy="true">Loading temperature</p>;
    case "error":
      return (
        <p role="alert">
          {panel.message} <button onClick={retry}>Try again</button>
        </p>
      );
    case "empty":
      return <p>No readings today. The last one came at {panel.lastReading}.</p>;
    case "data": {
      const stale = panel.ageSeconds > 60;
      return (
        <p className={stale ? "stale" : ""}>
          {panel.celsius} degrees, {panel.ageSeconds} s ago
          {stale && <strong> Not live: connection lost</strong>}
        </p>
      );
    }
    default: {
      const forgotten: never = panel;      // a new kind added later? this won't compile
      return forgotten;
    }
  }
}
```

**What to notice**
- `celsius` exists *only* in the `data` state. You can't show a temperature while loading, because the type doesn't have one. It's day 6 again: make wrong states impossible.
- Compare the common version: `isLoading`, `isError` and `data` as three separate variables. That allows "loading *and* error *and* old data" at once.
- Staleness is computed from the age, and it's visible. The dangerous state isn't silent any more.

## 7. Look at it live

1. In Chrome press F12, open **Lighthouse** and test a news site, then a simple blog. Compare LCP and what caused it.
2. In **Network**, choose "Offline" and use a site that's already open. Which of the five states did they handle?

## 8. Hard questions

<details><summary>1. A colleague wants SSR for the internal dashboard because "it's the modern way". Decide.</summary>

SSR helps first view and search engines. The dashboard is behind a login (no search engines) and stays open all day (first view happens once). SSR adds a server to run and pages rendered in two places. CSR as static files is simpler. I'd change my mind if technicians open single alerts from a phone link on a weak factory network: there, first view matters every time.
</details>

<details><summary>2. Generating a report takes 40 seconds. Design the experience.</summary>

Confirm in under a second and start a background job with an ID in the URL. Show real stages ("Reading 3 months of data, step 2 of 4") rather than a fake bar. Let them leave: the job continues and they get a notification. Show partial results if useful. Survive refresh. On failure say what was kept and offer a retry. If it's an LLM, streaming the text makes the wait feel shorter, but mark it as a draft until validation has passed.
</details>

<details><summary>3. Average load time is 1.2 s. Users complain. What do you ask for?</summary>

The distribution: p75, p95 and p99, split by device, country and page. An average mixes a fast office with a slow factory phone. Then check whether it's loading (LCP) or reacting (INP), because "slow" can mean either. And check who isn't in the data.
</details>

<details><summary>4. The dashboard has 6 panels fed by 6 services. One service is down. What should the user see, and what does it require technically?</summary>

Five working panels and one that says "Vibration data unavailable since 10:42", with a retry. Technically: separate requests per panel, or an API that returns partial results with per-part status; a time limit on each; and an error boundary so a crash in one component doesn't remove the page. If the missing panel is safety-relevant, say so at the top as well.
</details>

<details><summary>5. Where can server-side rendering create a security or privacy problem that client-side doesn't have?</summary>

The server builds pages for many users. If a personalised page is cached by mistake, in a CDN or in the server's shared memory, one customer sees another's data. It is a real and recurring type of incident. Mark personal pages as private, never keep user data in shared module-level memory, and test with two accounts.
</details>

**Next:** [Day 14](day-14-security.md)
