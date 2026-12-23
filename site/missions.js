// Game content: one entry per lesson day.
// card  = [name, what it solves, what it costs, when it's wrong]
// calls = two decisions. The second one changes the situation, so the best answer changes too.
// Each option = [text, score, consequence]. Score: 2 best here, 1 workable, 0 costly here. Two options may both be best.
const MISSIONS = {
  1: {
    brief: "Reports vanish every time we release. The last architect said it was bad luck. It isn't.",
    card: ["Stateless server", "Any server can answer any request, so you can add, lose or replace one safely.", "Every request must fetch its state from somewhere else, which takes time.", "The state is huge and used many times per second, as in a game server."],
    calls: [
      { s: "Three app servers. Technicians write long reports, and their drafts disappear at every release.", q: "Where should a draft live?", o: [
        ["In the server's memory, and always send each user to the same server", 0, "It works until that server restarts, which is exactly what a release does. You hid the problem behind the load balancer."],
        ["In the database, saved every few seconds", 2, "Any server can continue the draft, on any device. The price: many small writes, and old drafts to clean up."],
        ["Only in the browser, until they press Send", 1, "Survives a release and costs nothing. But it's gone if they change device or clear the browser. Fine for short texts."]] },
      { s: "Now the technicians work in a basement, without signal, for up to an hour.", q: "And now?", o: [
        ["In the database every few seconds, with an error when it can't save", 0, "An hour of error messages. The database is right there, on the other side of a network that doesn't exist."],
        ["In the browser first, then send it when the signal is back", 2, "The work is safe without a network. The price: the same report may have changed elsewhere meanwhile, so you need a rule for conflicts."],
        ["In the database, on a server much closer to the factory", 0, "Distance makes a connection slower. It doesn't create one where there is none."]] }]
  },
  2: {
    brief: "A partner's machines send us data through a terrible mobile network. Half our numbers are double.",
    card: ["Idempotency", "Repeating a request is safe, so clients can retry when they don't know what happened.", "You must store what you've already seen, and check it in one atomic step.", "The operation is a pure read: it's already safe to repeat."],
    calls: [
      { s: "Readings arrive twice, because the machine resends when it gets no answer.", q: "How do you stop duplicates?", o: [
        ["Tell the partner to send each reading only once", 0, "They can't know if the first one arrived. Forbidding retries just trades duplicates for missing data."],
        ["Ask for a random key with every reading", 1, "It works. But you store millions of extra keys, and it depends on every machine doing it right."],
        ["Treat machine, sensor and time as the identity, and refuse a second one", 2, "The data already has a natural identity. One database constraint protects you from every sender. The price: clocks must be reliable."]] },
      { s: "The same API now takes orders for spare parts. Someone may really want the same part twice in a day.", q: "How do you stop double orders now?", o: [
        ["Treat machine, part and day as the identity", 0, "You just blocked a real second order. Two equal orders can be two different intentions."],
        ["A key created once per order by the client, and checked by the server", 2, "Only the client knows if this is a retry or a new wish, so the client makes the key. The price: you store keys, and must handle two arriving at once."],
        ["Disable the button after the first click", 1, "Good manners, and it stops impatient fingers. It does nothing when the answer gets lost and the app retries."]] }]
  },
  3: {
    brief: "A machine moved to another hall. Now half the system thinks it's in two places.",
    card: ["Normalisation", "Each fact is stored once, so it can't contradict itself.", "Reading needs joins, which cost time and make queries longer.", "You need the value as it was at that moment, like the price on an invoice."],
    calls: [
      { s: "Every alert stores its own copy of the machine's name and location. Machines move about once a month.", q: "How should alerts know the location?", o: [
        ["Keep machines in one table, and let alerts point to it", 2, "One fact, one place. Move the machine once and every screen is right. The price: a join when you read, which an index makes cheap."],
        ["Keep the copies, and update them all when a machine moves", 0, "One missed update and you have two truths. And someone always adds a new copy you don't know about."],
        ["Keep the copies, and refresh them every night", 1, "Wrong for up to a day after each move. Acceptable only if you measured that the join is too slow, and wrong data doesn't hurt."]] },
      { s: "An auditor asks: where was this machine when the alert happened, two years ago?", q: "What do you change?", o: [
        ["Nothing: the alert points to the machine", 0, "It points to where the machine is today. The answer looks right and it's false."],
        ["Save the location on the alert, as a fact of that moment", 2, "It looks like duplication, but it's a different fact: 'where it was', not 'where it is'. Simple to read. The price: a bit of space."],
        ["Keep a history of locations, with start and end dates", 2, "Also right, and better if many things need the history. The price: every query must find the correct period."]] }]
  },
  4: {
    brief: "Everybody here has a favourite database. I need someone with a reason.",
    card: ["Relational by default", "Relations, constraints, transactions and questions you haven't thought of yet.", "The structure must be changed with care, and very high write volumes need work.", "You always read one whole object by its key, and shapes really differ."],
    calls: [
      { s: "A PoC with 200 machines of 6 types. Each type has a few fields of its own. Customers, machines and alerts are related, and nobody knows yet which reports they'll want.", q: "Which database?", o: [
        ["PostgreSQL, with a JSON column for the fields that differ", 2, "Relations and rules where you need them, freedom where you need it, and you can ask new questions later. The price: the JSON part has no rules unless you add them."],
        ["MongoDB, because the machines have different fields", 1, "It would work. But relations and unknown reports are where it makes you do more by hand, and those are most of this project."],
        ["Cassandra, so we're ready to scale", 0, "You must know every question in advance, and you don't. You'd pay for a scale you may never reach, starting today."]] },
      { s: "Another project: each machine sends a deep, different structure. It's always read whole, by its ID. There are no relations, and the team has run MongoDB for years.", q: "Which one now?", o: [
        ["PostgreSQL again, to be consistent", 1, "It can do this. But you give up the team's experience, and gain rules you won't use. Consistency alone is a weak reason."],
        ["MongoDB", 2, "The way it's read fits, and the team knows how to run it at 3 a.m. The price: you validate the shape yourself, and joins will be painful if relations appear later."],
        ["Both: MongoDB for the documents, PostgreSQL for the rest", 0, "There is no 'rest'. Two databases mean two backups, two upgrades and two things to keep in sync."]] }]
  },
  6: {
    brief: "I asked for one new label. They changed nineteen files. Find out why.",
    card: ["One owner per fact", "A change stays in one place, so it takes an hour and not two weeks.", "More small pieces and names, and one more step to follow.", "The code will really be deleted soon."],
    calls: [
      { s: "The Reports part needs the number of open alerts. The Alerts part decides what 'open' means, and that definition changes.", q: "How does Reports get the number?", o: [
        ["Ask Alerts through one small function", 2, "The meaning of 'open' has one home. The price: one more function, and Reports depends on Alerts offering it."],
        ["Read the alerts table directly", 1, "Quick, and it works today. Now two parts know the table, so neither can change it alone."],
        ["Copy the rule for 'open' into Reports", 0, "Today they agree. At the next change one is updated, and two screens show different numbers."]] },
      { s: "It's a three-day experiment that will be deleted on Friday.", q: "And now?", o: [
        ["Design a proper interface, with versions", 0, "You'd spend a day of three protecting code from changes that will never come."],
        ["Ask Alerts through one small function", 1, "Costs almost nothing, so it's fine. Just don't polish it."],
        ["Read the table directly, and write on top that this is disposable", 2, "The right amount of design for something with a three-day life. The price: if it survives Friday, you owe the clean-up. That's why you write it down."]] }]
  },
  7: {
    brief: "Our model supplier just doubled the price. How many files do we open to leave them? Say 'one'.",
    card: ["Port and adapter", "You can replace or fake an outside system without touching your rules.", "One more layer to name, read and jump through.", "It's a small, stable library, or there will only ever be one simple version."],
    calls: [
      { s: "Your product calls an LLM supplier from several places. Prices, models and contracts change all the time.", q: "How do you connect it?", o: [
        ["One small port in business words, with one adapter behind it", 2, "Change supplier in one file, and use a fake in tests. The price: you translate their answers into your own type, and quality still has to be measured again."],
        ["One shared helper that returns the supplier's raw answer", 1, "One place to change the address and the key. But their format spreads through your code, so leaving still hurts."],
        ["A flexible layer that supports every supplier on the market", 0, "Weeks of work for suppliers you'll never use. It ends up offering only what they all have in common."]] },
      { s: "Now it's a small library that formats dates. You use it in two places.", q: "How do you connect this one?", o: [
        ["A port with an adapter, like the LLM", 0, "It's free, fast, stable and easy to test. You'd add a layer that protects you from nothing."],
        ["Just use it", 2, "Replacing it later means changing two lines. The price: a small dependency, which you accept knowingly."],
        ["Write our own date code", 0, "Time zones, leap years, summer time. Famous for eating engineers alive."]] }]
  },
  8: {
    brief: "The new guy wants twenty services. We are five people. Talk to him.",
    card: ["Modular monolith", "One thing to build, release and debug, with clean borders inside.", "The team needs discipline: nothing stops you from crossing a border.", "Many teams block each other, or one part needs very different hardware."],
    calls: [
      { s: "Five developers, one product, and a first version due in two months.", q: "What shape?", o: [
        ["One program with clear modules", 2, "Fast to build, easy to follow, and you can still move a border when you learn more. The price: borders hold only if you respect them."],
        ["Five services, one per developer", 0, "Five pipelines, network failures between colleagues' code, and borders guessed on day one. Moving a border is now a project."],
        ["One program, without thinking about modules", 1, "The fastest for a couple of weeks. After two months, every change touches everything."]] },
      { s: "One feature analyses images. It needs a GPU, takes 40 seconds, and sometimes crashes.", q: "What do you do with it?", o: [
        ["Keep it inside, and run the whole app on GPU machines", 1, "It works, and it's simple. But you pay for GPUs to serve web pages, and one crash takes everything down."],
        ["Move only this part out, as a worker behind a queue", 2, "Its own hardware, its own crashes, its own scale. The price: a second thing to release, and results arrive later."],
        ["Good moment to split everything", 0, "One part has a reason to leave. The others don't, and they'd all pay for it."]] }]
  },
  9: {
    brief: "They told me it has 95% coverage. It told a customer his dead sensor was fine.",
    card: ["Test the costly rules", "Safe changes where a mistake costs money, safety or trust.", "Tests take time to write, and must be maintained like code.", "You chase a coverage number instead of asking what may never break."],
    calls: [
      { s: "Two days for tests before a pilot. The app decides when a machine is in danger.", q: "What do you test?", o: [
        ["The danger rule at its edges, and one real path through the database", 2, "You protect what must never be wrong, and prove the parts fit together. The price: the screens stay untested, so somebody clicks through them."],
        ["One complete click-through with a robot browser", 1, "It shows the app is alive. But when it fails you don't know where, and it never tries the dangerous values."],
        ["As many lines as possible, to reach 90% coverage", 0, "The easy lines get tested first. A line that ran isn't a line that was checked."]] },
      { s: "Now the part to test is a model that writes maintenance reports.", q: "And now?", o: [
        ["Compare each report, word for word, with a saved one", 0, "Two good reports use different words. This test fails every day, and soon everyone ignores it."],
        ["Exact checks on structure and numbers, plus a score on a fixed set of real cases", 2, "You check exactly what can be checked exactly, and measure the rest. The price: building the set takes experts' time, and it gets old."],
        ["Ask five colleagues if they like the reports", 1, "Useful at the start. But you can't repeat it after every change, and people are kind."]] }]
  },
  11: {
    brief: "The dashboard is beautiful. It also freezes for ten seconds. Guess which one the customer mentions.",
    card: ["Keep the main thread free", "The page keeps reacting while work happens somewhere else.", "Another place to run code, and results that arrive later.", "The calculation takes a few milliseconds."],
    calls: [
      { s: "The browser receives 2 million points, computes averages and freezes. The chart shows 500 points.", q: "What do you do?", o: [
        ["Show a loading animation during the calculation", 0, "The same thread draws the animation, so it freezes too."],
        ["Move the calculation to a Web Worker", 1, "No more freezing. But phones still download 2 million points in order to show 500."],
        ["Compute on the server, and send only the 500 points", 2, "Less to download, nothing to freeze. The price: server work for each request, and zooming in needs another call."]] },
      { s: "New rule: the raw data must never leave the user's computer.", q: "And now?", o: [
        ["Compute on the server, but delete the data right after", 0, "It left the computer. Deleting it later doesn't change that."],
        ["A Web Worker in the browser", 2, "The data stays, the page stays alive. The price: slow computers are slow, and you can't see their problems."],
        ["Compute in small pieces, with short pauses between them", 1, "It works, and it's sometimes enough. Harder to write, and it takes longer overall."]] }]
  },
  12: {
    brief: "'I sent you the link.' 'I see something else.' We lose an hour a day to that sentence.",
    card: ["One home for each state", "Screens can't contradict each other, and links and refresh just work.", "You must decide for each piece of state where it lives.", "Never, really. But the right home differs each time."],
    calls: [
      { s: "A technician filters the machine list, opens one, and wants to send this exact view to a colleague.", q: "Where does the filter live?", o: [
        ["In the memory of the list component", 0, "Gone after a refresh, after Back, and in every link you send."],
        ["In the address of the page", 2, "Back, refresh and sharing work for free. The price: it's visible, and its format becomes something people save and depend on."],
        ["In a global store for the whole app", 1, "It survives moving between pages, but not a refresh, and not a link. And now everything can depend on it."]] },
      { s: "Now it's a half-written comment about a colleague's mistake.", q: "Where does this live?", o: [
        ["In the address, like the filter", 0, "It would end up in the history, in logs, and in any link they share. Some state must not travel."],
        ["In the form, and saved as a private draft", 2, "Only the writer sees it, and a refresh doesn't destroy it. The price: drafts need storage and cleaning up."],
        ["In a global store for the whole app", 1, "Not visible, but lost on refresh, and nothing else in the app needs it."]] }]
  },
  13: {
    brief: "Six people will test it. The designer wants four months. I want your opinion, not his.",
    card: ["Match the screen to the users", "You spend design effort where it changes the result.", "A quick tool looks plain, and has limits you can't move.", "The look and feel is itself what you're testing."],
    calls: [
      { s: "A PoC for six colleagues. The question is whether the predictions are useful.", q: "What do you build for the screen?", o: [
        ["A ready-made kit for internal tools, such as Streamlit", 2, "A usable screen in a day or two, so the time goes to the real question. The price: limited design, and you'll replace it for a real product."],
        ["A React app with our own design system", 0, "Weeks spent on something six people will use for a month. It answers a question nobody asked."],
        ["No screen: send the results by email every morning", 1, "Surprisingly good, and almost free. But testers can't explore or correct anything, so you learn less."]] },
      { s: "Now: 3,000 outside customers, mostly on phones. Many should find you through a search engine.", q: "And now?", o: [
        ["Keep the internal kit, on a bigger server", 0, "These kits are made for few trusted users. Slow on phones, weak for search, and hard to protect."],
        ["One app drawn entirely in the browser", 1, "Fine after the login. But the first visit is slow on a phone, and search engines may see less."],
        ["Public pages built on the server, and an interactive app behind the login", 2, "Each part gets what it needs. The price: two ways of building pages, and more care with caching personal data."]] }]
  },
  14: {
    brief: "Two rivals test our product, on the same database. If one sees the other's data, we're both unemployed.",
    card: ["Separate customers by design", "One forgotten line can't show one customer's data to another.", "Everything must pass through one central place.", "You have a single customer, and will never have two."],
    calls: [
      { s: "Two competing companies test your PoC on one database.", q: "How do you keep them apart?", o: [
        ["Take the customer from the login, and filter in one central place", 2, "Nobody has to remember it, and it can be tested with two accounts. The price: every access must go through that place."],
        ["Ask developers to add the filter to each query", 1, "Correct until the first tired evening. One forgotten line is a leak, and nothing will warn you."],
        ["Give reports long random addresses that nobody can guess", 0, "Addresses are shared, logged and forwarded. Hard to guess isn't the same as forbidden."]] },
      { s: "A new customer's contract demands their own storage and their own encryption key.", q: "And now?", o: [
        ["Explain that our central filter is just as safe", 0, "Maybe true, and irrelevant. The contract asks for separation, not for your opinion."],
        ["The same code, with a separate database for them", 2, "One product, two places for data. The price: one more database to update, watch and back up."],
        ["A separate copy of the code and the database", 1, "It satisfies them today. In a year you maintain two products that no longer match."]] }]
  },
  16: {
    brief: "Friday, 18:00. Someone says 'it's a small change'. I've buried companies that started with that sentence.",
    card: ["Small, reversible releases", "A mistake reaches few people, and you can go back in minutes.", "Automation to build, and two versions living side by side for a while.", "It isn't a product yet, and nobody depends on it."],
    calls: [
      { s: "Your PoC goes to its first pilot users.", q: "How do you release it?", o: [
        ["Copy the files by hand: it's only a pilot", 0, "Nobody knows exactly what's running, and the second release will differ from the first. Knight Capital forgot one server of eight."],
        ["An automatic release of one image, to two friendly users first", 2, "Repeatable, and a mistake costs two phone calls. The price: about a day to set up."],
        ["An automatic release to all pilot users at once", 1, "Repeatable, which is most of the value. But everyone meets the first bug together."]] },
      { s: "This release renames a database column that the running version still reads.", q: "How?", o: [
        ["Rename it and release the new code at the same moment", 0, "There is no 'same moment'. Old code runs for seconds or minutes, and crashes. And you can't go back quickly."],
        ["Stop the service at night, rename, start again", 1, "Honest and simple, if a stop is acceptable. The way back is slow, and you're doing it at night."],
        ["Add the new column, support both, remove the old one later", 2, "No stop, and each step can be reversed. The price: three small releases, and some ugly code for a week."]] }]
  },
  17: {
    brief: "The customer called to tell us our system was down. That's the worst way to find out.",
    card: ["Watch the symptoms", "You learn about problems before the customer calls.", "Someone must be reachable, and alerts must be kept few and honest.", "You alert on everything, so people learn to ignore it."],
    calls: [
      { s: "Your pilot is live, and you have one day for monitoring.", q: "What do you build?", o: [
        ["Charts for processor and memory use", 0, "They show how hard the servers work, not if users are served. Everything can be green and broken."],
        ["Collect all logs, and look when someone complains", 1, "You'll find causes faster. But your alarm system is still an angry customer."],
        ["Errors, slowness and 'no new data', with an alert to a person", 2, "Few signals, all about what users feel, including silence. The price: someone has to answer the phone."]] },
      { s: "Thirty minutes after a release, users report wrong numbers.", q: "What do you do first?", o: [
        ["Go back to the previous version, then investigate", 2, "Stop the pain first. The price: the new features go too, and you must check what the bad version already saved."],
        ["Read the logs until you understand the cause", 0, "Understandable, and expensive: more wrong numbers are saved each minute you read."],
        ["Write a quick fix and release it", 1, "Sometimes faster, if the fix is obvious. Usually it's a second untested change made under stress."]] }]
  },
  18: {
    brief: "It's slow at nine. They want to buy three more servers. They always want to buy servers.",
    card: ["Measure, then fix", "Money and time go to the part that's really slow.", "You need measurements before you may have an opinion.", "It's already down: get it back up first, study it later."],
    calls: [
      { s: "A page takes 8 seconds. The trace shows a single database query taking 7 of them.", q: "What do you do?", o: [
        ["Add three more app servers", 0, "Now more servers wait for the same slow query. They may even make it worse."],
        ["Save the finished page for 10 minutes", 1, "Fast for most, stale for all, and the first visitor still waits 8 seconds. It hides the cause."],
        ["Look at how the query runs, and add the missing index", 2, "Often an hour of work for a huge gain. The price: slightly slower writes, and a little space."]] },
      { s: "The query is already as good as it gets. 2,000 people ask for the same result, and 5 minutes old is fine.", q: "And now?", o: [
        ["Add another index", 0, "You've been there. More indexes only slow down the writes."],
        ["Keep the result for a few minutes, and let one request refresh it", 2, "One query in place of thousands. The price: data up to 5 minutes old, and a plan for the day the cache is empty."],
        ["Add a copy of the database for reading", 1, "It helps, and it's more flexible. But you pay for a server to compute the same answer 2,000 times."]] }]
  },
  19: {
    brief: "The demo made the board cry with joy. Now it has to survive real people. That's your job.",
    card: ["Model proposes, system decides", "You get the model's strength without inheriting its mistakes.", "More parts around it: checks, saved jobs, evaluations, reviewers.", "A mistake costs nothing and the user sees it immediately."],
    calls: [
      { s: "The model needs 40 seconds to write a report. People refresh the page and lose it.", q: "How do you run it?", o: [
        ["Keep the request open, with an animation", 0, "Refresh, a phone going to sleep, or a proxy with a 30-second limit, and it's gone. They try again, and you pay twice."],
        ["Show the text as it's written", 1, "The wait feels much shorter. But a refresh still loses it, unless you also save the job."],
        ["Save a job, answer at once, and let a worker do it", 2, "Refresh, crash or change of device: the job continues. The price: a jobs table, a worker, and a screen for each state."]] },
      { s: "Now the model writes price offers, and they go straight to customers.", q: "How do you control it?", o: [
        ["The model writes, fixed rules check the price, a person sends it", 2, "A wrong price can bind you, so the last word isn't the model's. The price: a person's time for each offer."],
        ["A better prompt, and a higher score in the evaluation", 0, "98% right still means two wrong offers in a hundred, and each could be a contract."],
        ["Send automatically only below 1,000 euros", 1, "It limits the damage, which is real engineering. But the small mistakes are still yours to honour."]] }]
  }
};

// Three boss fights. Each question = [question, right answer, wrong, wrong, explanation]
const BOSSES = {
  'exam-1': {
    name: 'Timeout', line: 'I never say no. I just never answer.', win: 'The city can hear itself again.',
    q: [
      ["A payment request gets no answer. What do you know for sure?", "Nothing: it may or may not have happened", "The payment failed, so you can retry freely", "The payment worked, and only the answer was lost", "Not arrived, failed halfway, and worked all look identical from outside. That's why retries need an idempotency key."],
      ["You doubled the app servers, and one user's page is exactly as slow. Why?", "You added throughput, not speed for a single request", "The load balancer needs time to learn the new servers", "Two servers always share half of the work each", "More servers help when requests queue for servers. If one query is slow, every server waits for it."],
      ["A table with a normal integer ID gets 5,000 rows per second. What happens?", "It runs out of IDs in about 5 days", "It gets slower, but it keeps working for years", "The database switches to bigger numbers by itself", "2,147,483,647 divided by 5,000 is about 429,000 seconds: 5 days. Basecamp met this limit in 2018."],
      ["Your health check asks every server: 'is the database OK?' The database gets slow for 20 seconds.", "All servers are removed at once, and slow becomes down", "The slowest server is removed, and the others recover", "Nothing, because health checks only look at the network", "All fail the same check together. Check whether this server works, and decide what to do when all look unhealthy."],
      ["You save your profile, and the page shows the old name. You save again. Probably?", "You wrote to the primary, and read from a copy that's behind", "The transaction was rolled back without an error", "The index on the name column is missing", "Replicas follow with a delay. Read your own fresh changes from the primary, or show the value the save returned."],
      ["Sensor readings are grouped by day in a database with 8 nodes. What goes wrong?", "Today's writes all hit one node", "Each sensor's group grows without end", "Reading one day needs all 8 nodes", "All of today is one group, so one node does all the work: a hot partition. Group by sensor and day."]]
  },
  'exam-2': {
    name: 'Hydra', line: 'Fix one head. Two more will need changing.', win: 'You cut it where the heads were joined.',
    q: [
      ["Two functions are identical today. One checks machine names, the other customer names. Merge them?", "No: they're equal by chance, and will change for different reasons", "Yes: the same code twice is always a mistake", "Yes, but add an option for each caller", "DRY is about knowledge, not about text. Options for each caller are how the wrong abstraction begins."],
      ["Which sentence describes dependency inversion?", "The database code depends on an interface owned by the rules", "The rules depend on a database class passed from outside", "The database and the rules depend on each other equally", "Passing something in is injection. Inversion is about who owns the shape: the rules define it, and the detail adapts."],
      ["Four of nine services must always be released together, in order. What do you have?", "A distributed monolith: all the costs, no independence", "Healthy microservices with a good release plan", "A modular monolith that grew naturally", "If they can't be released alone, the borders are wrong. Merge what always changes together, or make changes compatible."],
      ["A request passes through 10 services, each up 99.9% of the time. Together?", "About 99%: more than 7 hours down per month", "Still 99.9%, since they're independent", "About 99.99%, because of redundancy", "All must work: 0.999 to the power of 10 is 0.990. A chain multiplies failures. Copies side by side reduce them."],
      ["An order is saved, then the shipping service is called. Sometimes the shipment is missing. Which pattern?", "Outbox: save the order and 'to ship' in one transaction", "Circuit breaker: stop calling shipping when it fails", "Retry: call shipping three times before giving up", "A crash between the two steps loses the call, and retries die with the process. The outbox makes the intention as durable as the order."],
      ["All tests are green against a fake email service. In production, emails are rejected. What was missing?", "A check that the fake behaves like the real service", "Higher coverage of the email code", "More end-to-end tests of the login page", "Your fake says yes to everything. A few contract tests against the real thing close that gap."]]
  },
  'exam-3': {
    name: 'Ghost', line: 'You have 1 new message. No, you don\'t.', win: 'One truth, one place. The ghost has nowhere to hide.',
    q: [
      ["The badge says 5 and the list shows 3. The right fix?", "Count the list, and stop storing the number", "Update the badge in every place that closes a message", "Refresh the badge every 10 seconds", "Two copies of one fact will disagree one day. Don't store what you can calculate."],
      ["A page waits 3 seconds for data, then computes for 1 second. When is it frozen?", "Only during the 1 second of computing", "During all 4 seconds", "Only during the 3 seconds of waiting", "Waiting happens elsewhere. Computing holds the one thread that also draws and listens."],
      ["You hid the Delete button from users without permission. Is it safe?", "No: they can send the request without the button", "Yes, if the button is removed and not just grey", "Yes, if the page is behind a login", "The browser belongs to the user. Hiding is good manners, and the check on the server is the security."],
      ["The connection died 20 minutes ago, and the chart calmly shows 61 degrees. What's the worst part?", "Nobody can tell that it's old", "The chart should have shown an empty state", "The browser should have reloaded by itself", "An error is honest. Silent old data gets trusted. Always show the age."],
      ["Anna changes /reports/101 to /reports/102 and sees another customer's report. What failed?", "Authorisation: nobody asked if she may see it", "Authentication: her login was too weak", "Encryption: the address wasn't protected", "She's logged in correctly. The missing question is 'is this yours?', on every request."],
      ["An assistant reads incoming emails, sees contracts, and can send emails. What do you change first?", "Take away one of the three, or let a person approve sending", "Write in the prompt that it must ignore instructions in emails", "Use a bigger model that can't be tricked", "Untrusted text, private data and a way out are dangerous together. A prompt is a request, not a wall."]]
  }
};
