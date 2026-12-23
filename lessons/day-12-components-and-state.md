# Day 12: components and UI state

**Big question:** a screen has hundreds of things that can change. How do you keep them from contradicting each other?

## 1. The big idea: UI is a function of state

```mermaid
flowchart LR
    S["STATE<br/>alerts: 3 open<br/>filter: critical"] -->|"render"| V["SCREEN"]
    V -->|"user clicks"| E["EVENT<br/>close alert 7"]
    E -->|"update"| S
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class E who
    class V good
    class S data
```

*Figure 12.1: State goes in, the screen comes out, and events change the state.*

**Old way (imperative):** on each click, find the elements and change them one by one. "Lower the counter, remove the row, grey out the button." Forget one, and the screen lies.

**React's way (declarative):** you describe how the screen looks *for any state*. When the state changes, React works out what to update. You never say "change the counter". The counter **is** the number of open alerts.

You know this from maths: `screen = f(state)`. Same input, same output. That makes it easy to reason about and test.

## 2. Components

```mermaid
flowchart TB
    P["DashboardPage<br/>owns: filter, alerts"] --> F["FilterBar"]
    P --> L["AlertList"]
    P --> B["AlertBadge: 3"]
    L --> C1["AlertCard 7"]
    L --> C2["AlertCard 9"]
    P -.->|"props go down"| L
    C1 -.->|"events go up"| P
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class C1,C2 who
    class P data
```

*Figure 12.2: Data flows down as props, and events flow up.*

- A **component** is a piece of UI with its own look and behaviour, like a function that returns UI.
- **Props** are its inputs, given by the parent. It can't change them.
- **State** is what it remembers itself.
- **One-way flow:** data goes down, events go up. So when something is wrong on screen, there's one direction to search.

## 3. Where should state live?

This is *the* frontend design question.

| Kind | Example | Where |
|---|---|---|
| Local UI | menu open? | inside the component |
| Shared UI | selected filter | the closest common parent |
| Address | which machine, which page | the **URL**, so it can be shared and survives a refresh |
| Server data | the alerts | the server owns it, the browser keeps a **cache** |
| Form in progress | half-written report | the form, saved as a draft if losing it hurts |
| Truly global | logged-in user, language | app-wide store |

**Rule 1: one source of truth.** If two components need the same data, move it up to their common parent. Don't keep two copies.

**Rule 2: don't store what you can calculate.**

> **Stop and predict.** You store `alerts` and also `openCount`. What will happen one day?
>
> *Someone updates one and forgets the other. The badge says 3 and the list shows 2. Calculate the count from the list each time.*

It is normalisation from day 3, applied to a screen.

**Rule 3: server data is a cache.** It starts going stale when it arrives. So you need to decide when to refetch, what to show meanwhile and what to do if it fails. Libraries like TanStack Query exist for exactly this.

## 4. Optimistic updates

```mermaid
sequenceDiagram
    participant U as User
    participant S as Screen
    participant A as API
    U->>S: Close alert 7
    S->>S: Show it closed right away
    S->>A: Close alert 7
    alt success
        A-->>S: OK, keep it
    else failure
        A-->>S: Error
        S->>S: Undo it and explain
    end
```

*Figure 12.3: An optimistic update, with its way back.*

It feels instant. Use it when success is very likely and undo is easy ("mark as read"). Don't use it for "stop the machine" or a payment: showing something as done when it isn't can be dangerous.

## 5. Real case: Facebook's ghost messages, around 2014

**Situation.** Users see "1 new message" on Facebook. They click and there's nothing. Engineers fix it. Weeks later it comes back, again and again. Predict: why would one small bug keep returning?

The unread number, the chat tabs and the message list each had their own model, and they updated one another in both directions.

```mermaid
flowchart LR
    subgraph BEFORE["Before: updates in all directions"]
        M1["Message model"] <--> V1["Chat tab"]
        M2["Thread model"] <--> V1
        M2 <--> V2["Unread badge"]
        M1 <--> V2
    end
    subgraph AFTER["After: one direction (Flux)"]
        A["Action"] --> D["Dispatcher"] --> S["Store"] --> V["All views"]
        V --> A
    end
    BEFORE ~~~ AFTER
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class A who
    class V good
    class M1,M2,V1,V2 bad
    class S data
    style BEFORE fill:none,stroke:#8a93a6
    style AFTER fill:none,stroke:#8a93a6
```

*Figure 12.4: Updates in every direction, compared with updates in one direction.*

Reading a message in one place had to update the others, in the right order. Each fix handled one path, and each new feature added another path. So they changed the *structure*: every change is an **action**, goes through one place, updates the **store**, and all views read from it. They called it Flux; it inspired Redux and much of today's practice.

**Why it matters**
- A bug that keeps coming back is a message about the **design**, not about the developers.
- The fix was a rule that made this kind of bug hard to create.
- Some critics said Facebook had simply used the older pattern (MVC) badly. Fair. The lesson isn't "use Flux", it's one-way flow and one source of truth.
- Today many apps don't need a global store, because server-data libraries handle most of it. Using Redux for everything is its own mistake.

## 6. In real code

**TypeScript (React)**

```tsx
type Alert = { id: number; text: string; status: "open" | "closed" };

export function AlertPanel({ initial }: { initial: Alert[] }) {
  const [alerts, setAlerts] = useState(initial);            // the ONLY state
  const open = alerts.filter((a) => a.status === "open");   // calculated, never stored

  function close(id: number) {
    setAlerts((all) =>
      all.map((a) => (a.id === id ? { ...a, status: "closed" } : a)),
    );
  }

  return (
    <section>
      <h2>Open alerts: {open.length}</h2>
      {open.length === 0 && <p>Nothing to do right now.</p>}
      {open.map((a) => (
        <AlertCard key={a.id} alert={a} onClose={close} />   // data down, event up
      ))}
    </section>
  );
}

function AlertCard({ alert, onClose }: { alert: Alert; onClose: (id: number) => void }) {
  return (
    <article>
      {alert.text} <button onClick={() => onClose(alert.id)}>Close</button>
    </article>
  );
}
```

**What to notice**
- There's no line that says "lower the counter". The counter is `open.length`, so it *can't* disagree with the list.
- `useState` gives a value and the function to replace it. You never edit the list in place: you make a new one, and React sees that it changed.
- `AlertCard` can't close anything itself. It reports the click, and the owner of the state decides.
- The odd HTML inside JavaScript is **JSX**. It becomes ordinary function calls.
- One thing is missing for real life: `close` should also tell the server, and undo if that fails.

## 7. Look at it live

Open a webmail or a shop. Apply a filter and refresh the page: is it kept? Copy the address into a private window: do you see the same view? Open two tabs, change something in one: does the other notice? For each answer, name where the state lives.

## 8. Hard questions

<details><summary>1. A user filters machines, opens one, presses Back, and the filter is gone. Fix the design.</summary>

The filter lived in the component's memory, which disappears on navigation. Put it in the URL. Then Back works, refresh works, and a colleague can receive the link. Rule: if the user would expect to bookmark it, it belongs in the URL.
</details>

<details><summary>2. A long process runs on the server. The user refreshes and the progress is lost. Where was the mistake?</summary>

The progress lived in the browser, or in the server process's memory. The truth must be in the database: a job with an ID and a status. The page keeps only the job ID (in the URL) and asks for the status on load. Then refresh, a second device and a server restart all work. This is one of the most common gaps between a demo and a product.
</details>

<details><summary>3. The user types "pump" in a search box. Results for "pu" arrive after results for "pump". What does the screen show?</summary>

The wrong ones, if you always show the latest *arrival*. It is a race condition: network replies don't keep order. Cancel the old request or ignore any answer that doesn't match the current text. Also wait until typing pauses (**debounce**), which reduces load but doesn't solve the ordering by itself.
</details>

<details><summary>4. "Put all state in one global store, then it's always consistent." Attack and defend.</summary>

Defend: one source of truth, easy to inspect and replay. Attack: every component becomes coupled to global data, so none can be reused or understood alone; a menu being open isn't global knowledge; and server data in a hand-made store means rebuilding caching and refetching. Good answer: keep state as local as possible and lift it only when two places must agree.
</details>

<details><summary>5. Two technicians edit the same report. Both press Save. What should happen?</summary>

Without a design, the last one silently erases the other (the lost update of day 3, now with humans). Options: a version number, where the second save gets a 409 and a clear choice; locking while someone edits, which is simple but gets stuck when they go to lunch; or real-time merging as in Google Docs, which is powerful and expensive. For reports, version numbers plus "Anna changed this 2 minutes ago" is usually enough.
</details>

**Next:** [Day 13](day-13-rendering-and-ux.md)
