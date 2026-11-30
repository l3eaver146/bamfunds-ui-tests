# Site map

What this project knows about https://www.bamfunds.com: one section per page that the tests open.
It is the memory of the project about the site. A person or an agent reads it before a locator, a step or a scenario is written.

- **Every fact has a date and a source.** "Snapshot" means `node scripts/aria-snapshot.mjs <path>` (it only reads).
  Browser for every snapshot: Chromium of Playwright 1.65.1, desktop size, cookie notice already accepted.
- **A fact here is not an expected value.** It says where things are and what can go wrong.
  What a test expects, and why, is in [test-scenarios.md](test-scenarios.md).
- **The site changes.** When a snapshot shows something else, the snapshot is right: correct the line and its date.
  Then decide with [the triage guide](../.claude/skills/bam-triage-failure/SKILL.md) what the change means for the tests.
- Problems of the site are not here. They are in [site-findings.md](site-findings.md) (F-1 … F-10).

## How to add or correct a fact

1. Look at the page with [the guide for looking at a page](../.claude/skills/bam-look-at-page/SKILL.md).
2. Write what you saw, in the words of the snapshot (role, name, address), with "Seen on" and the date.
3. A fact that comes from the code or from another document names the file. A guess is not written at all.

## Every page

Seen on 2026-11-29, snapshots of the six pages below.

| Part | Role and name | Notes |
|---|---|---|
| Header | `banner` with `navigation "Header"` inside | `Header` in `src/site/components/header.ts` starts from the navigation. |
| Main part | `main` | `SitePage.main` in `src/site/pages/site-page.ts`. Every page object looks only inside it. |
| Footer | `contentinfo "Footer"`, with a heading "Footer" (level 2) | `Footer` in `src/site/components/footer.ts`. |
| End of the page | one `alert` with no text | Not used by any test. |

### Header

| Element | Leads to | Used by |
|---|---|---|
| link "Balyasny Asset Management Homepage Balyasny Asset Management Logo" | `/` | — |
| link "About Us" and a button "About Us" next to it | `/about-us` | `Header.aboutUs` (a `HoverMenu`), LD-01, LD-02 |
| link "How We Work" and a button "How We Work" | `/how-we-work` | — |
| link "Our Strategies" | `/our-strategies` | — |
| link "News & Insights" | `/news-and-insights` | `Header.newsAndInsights`, NW-01 |
| link "Careers" and a button "Careers" | `/careers` | — |
| link "Investor Login" | `https://investor.bamfunds.com/` | **Never open it**: another host, and a login. |

**The menu "About Us".** Seen on 2026-11-29 on `/`, after a hover over the link "About Us":
the button "About Us" is `[expanded]`, and two more links are in the header: "Leadership" (`/about-us/leadership`)
and "Locations" (`/about-us/locations`). On the five other snapshots the menu is closed, and these two links are not in the header.

- `HoverMenu.open()` hovers and then waits for the button with `expanded: true` (`openMark` in `Header`).
- The menu exists only at a desktop size (decision 18 in [decisions.md](decisions.md)).

### Footer

Seen on 2026-11-29. The links, in the order of the page: About Us, **Leadership**, Locations, How We Work, Investment, Risk,
Technology, Business Infrastructure, Our Strategies, News & Insights, Careers, Internships, Early Career, Talent Development,
Open Roles, **Contact Us**; under "Legal documents": Fraudulent Schemes Warning, User Agreement, Privacy Policy,
U.K. Tax Strategy, U.K. Regulatory Disclosures; under "Social Media Links": Instagram Logo, YouTube Logo, LinkedIn Logo.

- "Contact Us" leads to `/contact-us`. It is `Footer.contactUs`, the way into every form test (CF-01 … CF-15).
- "Open Roles" and the three social links lead to other hosts. No test opens them.

### Traps that are true on every page

| Trap | What goes wrong | How the code avoids it |
|---|---|---|
| Every link name of the header is also in the footer. | A locator over the whole page finds two links, or the wrong one. | Every locator starts from `navigation "Header"`, `main` or `contentinfo "Footer"`. |
| "Leadership" is always in the footer. It is in the header only while the menu is open. | A page-wide link "Leadership" clicks the footer link. LD-01 would pass with a broken hover menu. | `HoverMenu.item()` looks only inside the header navigation. |
| `getByRole` matches a part of the name and ignores the case, unless `exact: true` is set. | "Contact Us" also matches the link "Contact us" at the end of the Leadership page. | `exact: true` on every name that is a part of another name on the site. |
| The site has no test ids (comment at `playwright/no-raw-locators` in `eslint.config.mjs`). | — | Locators use roles, names and texts. |
| The cookie notice (F-6). | It would cover the page. | The cookie `bamfunds_cookie_consent` is set before the test (`COOKIE_NOTICE_ACCEPTED`, decision 14). |
| The site answers from two server addresses (seen in the traces of failed tests, 2026-11-29). | One of them can be much slower. On the evening of 2026-11-29 the home page needed about 28 s through one address and about 4 s through the other. A browser that gets the slow one fails in `page.goto`. | It does not avoid it: the limits stay. A failed site test gets one more attempt in a new browser, which can get the fast address, and the report shows such a test as "flaky" (decision 16). The class is "environment" in the triage guide, which says where a trace shows the address. |

## Home

- **Address:** `/`. **Seen on:** 2026-11-29, snapshot of `/`.
- **How a test gets there:** `navigation.openHomePage()`. It is the only page a test opens by its address (decision 13).
- **Code:** `HomePage` (`src/site/pages/home-page.ts`), fixture `homePage`, steps `NavigationSteps`.
- **Used by:** every scenario, as the first step.

| What the page shows | Role and name |
|---|---|
| The main heading | the only heading of level 1: "Balyasny is a multi-strategy asset management firm. Our goal is to provide consistent, uncorrelated returns in all market environments." |
| Other headings | level 2: "Diverse insights drive outcomes", "Firm Facts", "Continuously building and evolving" |
| Firm facts | headings of level 3: "$37B", "2000+", "20+" (see F-8) |
| Tabs | `tablist` with "Investment", "Risk", "Technology", "Business Infrastructure" |
| "In the news" | three article cards |

Quirks:

- `HomePage.heading` is found by its level, not by its text: the text is a long sentence that the firm can rewrite.
- The three cards under "In the news" have the same shape as the cards of the news list (a link with the image "Article Illustration").
  A locator for article cards that is not inside the `main` of the news page would also match them.
- The link "Build something here" leads to another host (`bambusdev.my.site.com`). No test opens it.

## Leadership

- **Address:** `/about-us/leadership`. **Seen on:** 2026-11-29, snapshot of `/about-us/leadership`.
- **How a test gets there:** `navigation.hoverOverAboutUs()`, then `navigation.openLeadershipFromAboutUsMenu()`.
- **Code:** `LeadershipPage`, `LeaderGroup`, `LeaderCard`, model `LeaderDirectory`; fixture `leadershipPage`; steps `LeadershipSteps` (fixture `leadership`).
- **Used by:** LD-01, LD-02.

| What the page shows | Role and name |
|---|---|
| Heading | "Our leadership team" (level 2) |
| Group titles | plain text, no role: "Founders", "Investment Committee", "Management Committee", "Investment Team Partners" |
| Cards | links to `/about-us/leadership/<name-in-the-address>` |
| End of the main part | a link "Contact us" (small "u") to `/contact-us` |

Counts seen on 2026-11-29: Founders 3, Investment Committee 11, Management Committee 13, Investment Team Partners 10.
That is 37 cards, and no two cards have the same address. **These counts are not expected values**: the firm hires and promotes people.
Only "3 founders" has a source, the task.

The founder cards, as seen on 2026-11-29:

| Name | Job title on the card | Address |
|---|---|---|
| Dmitry Balyasny | Managing Partner & Chief Investment Officer | `/about-us/leadership/dmitry-balyasny` |
| Taylor O'Malley | Co-Founding Partner & Chairman | `/about-us/leadership/taylor-o-malley` |
| Scott Schroeder | Co-Founding Partner | `/about-us/leadership/scott-schroeder` |

Quirks:

- A group has no role and no label. `LeaderGroup` takes the block around the title text (`title.locator('..')`).
  If the site puts one more block around the title, the group can change its size. A mutation of this line survived once
  ([prove-it-fails.md](prove-it-fails.md), "Mutations that survived").
- A founder card has an image "Leadership Headshot", the same name on all three. The other cards have no image.
  So the name of a founder card for a program starts with "Leadership Headshot": do not find a card by its full name.
  `LeaderGroup.cardOf()` finds the card by the exact text line of the person's name inside it.
- A card has two lines of text and no roles for them. `LeaderCard.summary()` reads line 1 as the name and line 2 as the job title,
  and throws when a card has another number of lines.
- `LeadershipPage.cards` uses a CSS selector by address. The comment in the file says why. It is the one known hole of the raw-locator rule.
- The task and the site give one founder different job titles (F-9). The tests take the three names from the task and never a job title.

## Leader profile

- **Address:** `/about-us/leadership/<name-in-the-address>`. **Seen on:** 2026-11-29, snapshot of `/about-us/leadership/dmitry-balyasny`.
- **How a test gets there:** `leadership.openFounderProfile(founder)`, then the profile links.
- **Code:** `LeaderProfilePage` (it has no `path`: the address comes from the card); fixture `leaderProfilePage`; steps `LeaderProfileSteps` (fixture `leaderProfile`).
- **Used by:** LD-02.

| What the page shows | Role and name |
|---|---|
| Tab title | "Dmitry Balyasny \| Balyasny Asset Management" |
| Photo | image "Dmitry Balyasny headshot" |
| Name, job title, biography | plain text. **The page has no heading.** |
| Profile links | "Previous Profile", "Next Profile", "See our leaders" (to `/about-us/leadership`) |
| Other link | "LinkedIn Logo", to linkedin.com. **Never click it.** The footer has a link with the same name. |

Quirks:

- The name and the job title have no role, so `LeaderProfilePage.line(text)` finds a line by its exact text inside `main`.
- `photoOf(name)` matches a part of the image name ("Dmitry Balyasny" inside "Dmitry Balyasny headshot").
  A broken image is still "visible", so `expectPhotoOf()` also asks the browser if the file is loaded (`Picture.isLoaded()`).
- "Next Profile" from Dmitry Balyasny led to Scott Schroeder, and "Previous Profile" to Taylor O'Malley.
  This is not the order of the cards (F-10). The site gives no rule for the order, so no test expects one (decision 24).

## Contact Us

- **Address:** `/contact-us`. **Seen on:** 2026-11-29, snapshot of `/contact-us` (the form before any typing).
- **How a test gets there:** `navigation.openContactUsFromFooter()`.
- **Code:** `ContactUsPage`, `ContactForm`; data in `src/site/data/`; fixture `contactUsPage`; steps `ContactFormSteps` (fixture `contactForm`).
- **Used by:** CF-01 … CF-15.

| What the page shows | Role and name | Extra |
|---|---|---|
| Tab title | "Contact Us \| Balyasny Asset Management" | |
| Heading | "Get in touch" (level 2) | |
| Field | textbox "First Name*" | placeholder "John" |
| Field | textbox "Last Name*" | placeholder "Doe" |
| Field | textbox "E-mail Address*" | placeholder "example@example.com" |
| Field | textbox "Company/School Name" | placeholder "ABC Company" |
| Field | textbox "Phone Number" | placeholder "+1234567890" |
| List | combobox "Topic" | options: "Please select a topic" (disabled, selected), General, Media Requests, Investor Relations, Request a Campus Visit, Employment Verification |
| Field | textbox "Your Message*" | placeholder "Your message here..." |
| Button | "Submit" | **Unsafe. See below.** |

Facts from other sources:

- The error texts "This field is required" and "Invalid phone number": seen on 2026-11-28, kept in `src/site/data/error-texts.ts` (decision 12).
- The e-mail field is `<input type="email">`: the browser, not the page, stops a wrong format (decision 11, F-1).
- Soon after it opens, the page asks reCAPTCHA for a token by itself (the `pageLoad` rule in `src/site/site-info.ts`).

Quirks:

- **The star is a part of the name** of a required field: "First Name*". `ContactForm` uses the full name with `exact: true`.
  The names in messages and logs have no star (`CONTACT_FIELD_NAMES`).
- **Before the click on "Submit" no field has a paragraph under it** (seen on 2026-11-29).
  So "no error under this field" is true before the form validates, and it is true for a wrong locator too.
  `ContactFormSteps.expectErrors()` waits for the expected errors first and counts the known error texts of the whole form last.
- **The main part has one paragraph that is not an error**: "Concerned about suspected fraud? Read our Fraudulent Schemes Warning …".
  A count of all paragraphs of the form would count it. `ContactForm.errorUnder()` looks only in the block of one field.
- An error is not linked to its field by an attribute (F-3), so the error is found through the parent block of the input.
- The page has two links "Privacy Policy": one to policies.google.com next to the reCAPTCHA note, one in the footer.
- The sticky header can cover the e-mail field after the browser scrolls to it (F-7).

**Unsafe on this page:**

- The button "Submit". A sent form reaches real people. Only `ContactFormSteps.submit()` clicks it: it goes offline first,
  and every case leaves at least one field wrong (decision 10). Nothing else in the repository clicks it: no script and no snapshot.
  No person has clicked it. The study runs behind F-1, F-3 and F-7 clicked it with every request that is not a read stopped,
  and with a form that could not be sent.
- A fully valid form. No test data set of a test may be valid at the click.

## News & Insights

- **Address:** `/news-and-insights`; page 2 of the list is `/news-and-insights?page=2`. **Seen on:** 2026-11-29, snapshot of `/news-and-insights`.
- **How a test gets there:** `navigation.openNewsFromHeader()`.
- **Code:** `NewsPage`, `ArticleCard`, `NewsPager`, model `ArticleListing`; fixture `newsPage`; steps `NewsSteps` (fixture `news`).
- **Used by:** NW-01.

| What the page shows | Role and name |
|---|---|
| Tab title | "News & Insights \| Balyasny Asset Management" |
| Heading | "News & Insights" (level 2) |
| Article card | a link with an image "Article Illustration" and a paragraph with the title |
| Pager | plain text "1 2", with no roles (F-5) |
| End of the main part | a link "Contact Us" to `/contact-us` (the footer has one more) |

Counts: 12 cards on page 1 (snapshot, 2026-11-29); 11 cards on page 2 (a mutation run of NW-01 on 2026-11-29, see [prove-it-fails.md](prove-it-fails.md)).
**These counts are not expected values**: the firm publishes new articles. The titles are not written in any test for the same reason.

Quirks:

- The image name is a part of the link name: "Article Illustration Lessons from the Desk with Ilan Weiss".
  So a card is found by its image, and its title is read from the paragraph inside it (`ArticleCard.title`).
- **The list changes without a page load** (comment in `NewsSteps.goToPage()`). After the click on a page number the old cards
  can still be in the page for a moment. The step waits until the first card has another address.
- `NewsPage.listing()` reads the cards that are in the page at that moment. `NewsSteps.readArticles()` waits for the first card before it.
- A page number is found by its exact text inside `main` (`NewsPager.page()`), because it has no role.
- An article page can have an embedded YouTube player. Its reports to its own servers are in the `telemetry` rule
  (`src/site/site-info.ts`, seen in the log of NW-01 on 2026-11-29).

## Article

- **Address:** `/news-and-insights/<name-in-the-address>`. **Seen on:** 2026-11-29, snapshot of `/news-and-insights/from-intern-to-full-time-engineer`.
- **How a test gets there:** `news.openFirstArticle(listing)`.
- **Code:** `ArticlePage` (it has no `path`: the address comes from the card); fixture `articlePage`; steps `NewsSteps`.
- **Used by:** NW-01.

| What the page shows | Role and name |
|---|---|
| Tab title | "From Intern to Full-Time Engineer \| Balyasny Asset Management" |
| Title | the first heading of `main`, level 2: "From Intern to Full-Time Engineer" |
| Date | a paragraph: "Jul 29, 2025" |
| Body | paragraphs, three headings of level 3, one `iframe` |

Quirks:

- An article has more headings than its title: the text has headings of its own, of level 3.
  `ArticlePage.heading` takes the first heading of `main`. On both articles that were seen it is the title, of level 2
  ("From Intern to Full-Time Engineer" and "How Balyasny Supports Analyst Development", 2026-11-29).
- The link "careers page." in the text is a full address of the same site (`https://www.bamfunds.com/careers`).

## Addresses the tests do not open

Seen as links on 2026-11-29. The tests do not open these pages, so nothing more is written about them here.
One of them was opened for a finding: F-8 counted the office cards of `/about-us/locations`.

| Address | Where the link is |
|---|---|
| `/about-us`, `/about-us/locations`, `/our-strategies` | header and footer |
| `/how-we-work` and `/how-we-work/investment`, `/risk`, `/technology`, `/business-infrastructure` | header and footer |
| `/careers` and `/careers/internships`, `/early-career`, `/talent-development` | header and footer |
| `/legal-documents/…` (five documents) | footer; one of them also on the Contact Us page |

## Never open, never click

| What | Why |
|---|---|
| "Submit" on the contact form, outside `ContactFormSteps.submit()` | A message would reach real people. |
| "Investor Login" (`investor.bamfunds.com`) | Another address of the company, and a login (`AGENTS.md`, "Safety"). |
| "Open Roles", "Build something here" (`bambusdev.my.site.com`) | Another host. |
| LinkedIn, Instagram, YouTube, policies.google.com | Other companies. |

## Not known yet

- The tab titles of `/` and `/about-us/leadership` (the snapshot prints no tab title; the other four were read on purpose).
- If every article page starts with its title as the first heading.
- How any page looks at a mobile size, or in Firefox and WebKit.
