# Real cases and sources

Read the original after the lesson. Learning to read a postmortem is part of the program.

| Day | Case | Source |
|---|---|---|
| 1 | Facebook outage, 4 October 2021 | [Engineering at Meta](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/), [view from outside by Cloudflare](https://blog.cloudflare.com/october-2021-facebook-outage) |
| 2 | Stripe idempotency keys | [Stripe blog](https://stripe.com/blog/idempotency), [API reference](https://docs.stripe.com/api/idempotent_requests) |
| 3 | Basecamp read-only outage, November 2018 | [Postmortem](https://signalvnoise.com/svn3/postmortem-on-the-read-only-outage-of-basecamp-on-november-9th-2018/) |
| 4 | Discord message storage | [2017: billions](https://discord.com/blog/how-discord-stores-billions-of-messages), [2023: trillions](https://discord.com/blog/how-discord-stores-trillions-of-messages) |
| 6 | Ariane 5 flight 501, 4 June 1996 | [Inquiry board report](https://www-users.cse.umn.edu/%7Earnold/disasters/ariane5rep.html), [ESA press release](https://www.esa.int/Newsroom/Press_Releases/Ariane_501_-_Presentation_of_Inquiry_Board_report) |
| 7 | Netflix and hexagonal architecture | [Netflix TechBlog](https://netflixtechblog.com/ready-for-changes-with-hexagonal-architecture-b315ec967749) |
| 8 | Segment, "Goodbye Microservices", 2018 | [Segment, now on Twilio's blog](https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices) |
| 9 | CrowdStrike Channel File 291, 19 July 2024 | [Root cause analysis (PDF)](https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf) |
| 11 | GOV.UK removes jQuery, 2022 | [How and why](https://insidegovuk.blog.gov.uk/2022/08/11/how-and-why-we-removed-jquery-from-gov-uk), [the impact](https://insidegovuk.blog.gov.uk/2022/08/15/the-impact-of-removing-jquery-on-our-web-performance) |
| 12 | Facebook chat and Flux, 2014 | [InfoQ report on the talk](https://www.infoq.com/news/2014/05/facebook-mvc-flux) |
| 13 | BBC and load time | [web.dev, Why speed matters](https://web.dev/learn/performance/why-speed-matters) |
| 14 | Capital One breach, 2019 | [Penalty and cause, CIO Dive](https://www.ciodive.com/news/capital-one-breach-penalty/583063/), [attack path, Huntress](https://www.huntress.com/threat-library/data-breach/capital-one-data-breach) |
| 16 | Knight Capital, 1 August 2012 | [SEC press release](https://www.sec.gov/news/press-release/2013-222), [full SEC order](https://contracts.justia.com/companies/kcg-holdings-inc-18985/contract/555902) |
| 17 | GitLab database outage, 31 January 2017 | [Postmortem](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) |
| 18 | GitHub incident, 21 October 2018 | [Post-incident analysis](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) |
| 19 | Moffatt v. Air Canada, 2024 BCCRT 149 | [Tribunal decision](https://decisions.civilresolutionbc.ca/crt/crtd/en/525448/1/document.do) |

## How to read a postmortem

```mermaid
flowchart LR
    A["What did<br/>users see?"] --> B["What was<br/>the trigger?"] --> C["What was already<br/>wrong before?"] --> D["Why did it<br/>take so long?"] --> E["What would have<br/>made it boring?"]
    classDef good fill:#d8f3e5,stroke:#00915a,color:#06402a
    classDef bad fill:#ffe0dd,stroke:#e6261f,color:#5e110d
    classDef ask fill:#fff0c7,stroke:#d99a00,color:#4d3700
    class E good
    class A bad
    class B,C,D ask
```

*Figure C.1: Five questions to ask of any postmortem.*

The trigger is usually small: a typo, a config change, a full column. The interesting part is what was already wrong before it.
