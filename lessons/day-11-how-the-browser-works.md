# Day 11: how the browser works

**Big question:** the server sends text. How does it become something you can see and click?

No frontend knowledge assumed. This week starts from zero.

## 1. The three languages

```mermaid
flowchart LR
    H["HTML<br/>WHAT is there<br/>the walls and rooms"] --- C["CSS<br/>HOW it looks<br/>paint and furniture"] --- J["JavaScript<br/>WHAT it does<br/>electricity and switches"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class H who
    class J good
    class C ask
```

*Figure 11.1: Three languages, three responsibilities.*

**TypeScript** is JavaScript with types: mistakes like "this can be empty" are found before running. Browsers don't run it directly; it's converted to JavaScript.

**Why three and not one?** Separation of concerns, from day 6. Content, look and behaviour change for different reasons.

## 2. From text to pixels

```mermaid
flowchart LR
    A["HTML text"] --> B["DOM<br/>a tree of elements"]
    C["CSS text"] --> D["CSSOM<br/>a tree of styles"]
    B --> R["Render tree<br/>what is visible"]
    D --> R
    R --> L["Layout<br/>where, how big"]
    L --> P["Paint<br/>pixels"]
    P --> K["Composite<br/>stack the layers"]
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef data fill:#1b2130,stroke:#1b2130,color:#fefefe
    class B,D who
    class K,P good
    class A,C data
```

*Figure 11.2: From text to pixels. A change to the layout repeats every later step.*

The **DOM** is the live tree of the page. JavaScript changes the tree and the browser redraws. HTML is the recipe, the DOM is the dish, and you can still add salt.

**Why it matters for speed.** Changing a colour needs only a repaint. Changing a width moves everything around it, so layout runs again. Moving something with a *transform* can skip both, which is why smooth animations use it.

**What blocks the page.** The browser won't show content before it has the CSS, or it would flash unstyled. A normal script stops the reading of HTML until it is downloaded *and* run. That's why scripts are marked `defer`: load alongside, run at the end.

## 3. One worker, one queue

JavaScript in a page runs on **one main thread**. The same thread handles clicks and drawing.

```mermaid
flowchart LR
    subgraph Q["Queue of tasks"]
        T1["click"] --> T2["data arrived"] --> T3["timer"]
    end
    Q --> M(("Main thread<br/>one task at a time"))
    M --> D["Redraw, if there's time<br/>(about 16 ms per frame at 60 Hz)"]
    D --> Q
    classDef who fill:#dce8ff,stroke:#0a5cff,color:#0b2255
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class T1,T2,T3 who
    class D good
    class M ask
    style Q fill:none,stroke:#8a93a6
```

*Figure 11.3: The event loop: one worker takes one task at a time.*

This is the **event loop**. Picture one waiter in a restaurant. He doesn't stand in the kitchen while your food cooks: he passes the order and serves others. That's **asynchronous** work, and it's how one thread handles many requests.

But if a customer makes him recite the whole menu, everyone waits. A calculation of 2 seconds **freezes the page**: no clicks, no scrolling.

> **Stop and predict.** The dashboard fetches data that takes 3 seconds to arrive, then spends 1 second computing averages. During which seconds is the page frozen?
>
> *Only the last one. Waiting for the network is free. Computing blocks. Move the computation to the server or a background thread (a Web Worker).*

If you know Python's asyncio, it is the same model, with the same trap.

## 4. Semantic HTML and accessibility

A button can be a real `<button>`, or a generic box that looks and clicks like one. On screen they are identical. Only the real one works with the keyboard, is announced by a screen reader and can be found by tools.

Good HTML gives you that for free. Rebuilding it on boxes takes a lot of code and is usually done badly. In the EU it's also a legal matter: the European Accessibility Act has applied to many consumer products and services since June 2025.

## 5. Real case: GOV.UK removes jQuery, 2022

**Situation.** jQuery is a library that for years made JavaScript bearable across different browsers. GOV.UK loaded it on every page: **32 KB** compressed, about the size of a small image. Browsers had since caught up. Is it worth months of work to remove 32 KB? Predict, and say who would notice.

They did it. JavaScript isn't like an image: after download it must be **parsed and executed on the main thread**. On a new laptop that's nothing. On an old, cheap phone it's a visible delay. GOV.UK measured less blocking time, most clearly for users with slow devices and connections.

```mermaid
flowchart LR
    subgraph IMG["32 KB image"]
        I1["download"] --> I2["decode"] --> I3["show"]
    end
    subgraph JS["32 KB JavaScript"]
        J1["download"] --> J2["unpack"] --> J3["parse"] --> J4["execute<br/>blocks the main thread"]
    end
    IMG ~~~ JS
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class I1,I2,I3 good
    class J4 bad
    class J1,J2,J3 ask
    style IMG fill:none,stroke:#8a93a6
    style JS fill:none,stroke:#8a93a6
```

*Figure 11.4: The same 32 KB cost very different amounts of work.*

**Why it matters**
- Their users are *everyone*, including people with old phones who need a benefit or a permit. The right choice depends on **who your users are**. For an internal tool on new laptops, it might be a waste.
- They looked at slow users (p75, p95), not the average.
- jQuery was a good choice when it was made. Dependencies need a review date.

## 6. In real code

All three languages in one small page. The two buttons look alike and behave very differently.

**HTML, CSS and JavaScript**

```html
<style>
  .hot { color: crimson; font-weight: 700; }        /* HOW it looks */
</style>

<h1>Machine 42</h1>                                 <!-- WHAT is there -->
<p id="temp">Loading</p>
<button id="load">Refresh</button>
<button id="heavy">Compute averages</button>

<script type="module">                              // WHAT it does
  const temp = document.querySelector("#temp");     // find a node in the DOM tree

  document.querySelector("#load").addEventListener("click", async () => {
    temp.textContent = "Loading";
    const response = await fetch("/machines/42/latest");   // waiting: page stays alive
    const reading = await response.json();
    temp.textContent = `${reading.celsius} degrees`;       // change the tree
    temp.classList.toggle("hot", reading.celsius > 80);    // the browser redraws
  });

  document.querySelector("#heavy").addEventListener("click", () => {
    let sum = 0;
    for (let i = 0; i < 3_000_000_000; i++) sum += i;      // computing: page is frozen
    temp.textContent = sum;
  });
</script>
```

**What to notice**
- `await` doesn't mean "stop everything". It means "wake me when it's here, and do other work meanwhile". The waiter leaves the kitchen.
- The loop has no `await`, so nothing else can run: no click, no scroll, no redraw. Try both in the simulation on the course site.
- `textContent` puts text in as *text*. Its cousin `innerHTML` would run it as HTML, which is how XSS happens (day 14).
- You find and change elements by hand here. With 3 elements it's fine. With 300 it's how Facebook got ghost messages. That's tomorrow.

## 7. Look at it live

On any site press F12.
1. **Elements** tab: double-click a heading and change its text. You just edited the DOM. Reload: why did it come back?
2. **Network** tab: set throttling to a slow mobile profile and reload. What appears first?
3. Press Tab repeatedly. Can you see where you are and reach everything?

## 8. Hard questions

<details><summary>1. You disable a button in the browser so users without permission can't delete machines. Is it secure?</summary>

No. The user controls the browser: they can edit the DOM or send the request without the page. Hiding the button is good UX. The *security* is the check on the server. Both are needed, for different reasons.
</details>

<details><summary>2. The dashboard shows 50,000 rows and scrolling is terrible. The data loads quickly. Explain and fix.</summary>

The cost is not the data but 50,000 DOM elements: layout and memory for each. Show only what is visible and reuse the rows while scrolling (**virtualisation**), or paginate. Better, question the requirement: nobody reads 50,000 rows. They need search, filters and a summary.
</details>

<details><summary>3. JavaScript has one thread, yet it handles 100 network requests at once. How?</summary>

The browser does the waiting outside the main thread. JavaScript registers "when it arrives, run this" and continues. The replies queue up and are processed one at a time. So it is excellent at *waiting* for many things and bad at *computing* many things.
</details>

<details><summary>4. A page is fully visible after 1 second, but buttons do nothing for 5 more. What's happening?</summary>

The HTML arrived complete from the server, so it looks ready. The JavaScript that attaches behaviour is still downloading and running on the main thread. Send less JavaScript, load parts only when needed, or use native elements (links, forms) that work without it. A page that looks ready and isn't is more annoying than one that shows it's loading.
</details>

<details><summary>5. When is "just add a library" right, and when is it wrong?</summary>

Right for hard, well-solved problems where mistakes are costly: dates and time zones, encryption, charts, accessible components. Wrong for ten lines you could own. Ask: size for the user, last update, who maintains it, how hard to remove, what else it pulls in. You're adding its bugs and its security problems to your product.
</details>

**Next:** [Day 12](day-12-components-and-state.md)
