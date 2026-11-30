# NW-01 A visitor goes to page 2 of the news list, opens an article, and the Back button returns to page 2

[Back to the summary](../summary.md)

**Status: passed.** Duration: 7.8 s. Retries: 0.

- **ID:** NW-01
- **Project:** chromium
- **File:** site/news/news-paging.spec.ts:16
- **Suite:** regression
- **Severity:** high
- **Area:** news
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 3: Additional scenario NW-01 (docs/test-scenarios.md)

## Steps

### 1. Open the home page

Status: passed. Duration: 3.6 s.

![The page after step 1](chromium-NW-01/01.jpg)

### 2. Click "News \& Insights" in the header

Status: passed. Duration: 933 ms.

![The page after step 2](chromium-NW-01/02.jpg)

### 3. Read the article cards of the list

Status: passed. Duration: 114 ms.

![The page after step 3](chromium-NW-01/03.jpg)

### 4. Click the page number 2 under the list

Status: passed. Duration: 902 ms.

![The page after step 4](chromium-NW-01/04.jpg)

### 5. Read the article cards of the list

Status: passed. Duration: 64 ms.

![The page after step 5](chromium-NW-01/05.jpg)

### 6. Check that the address is the address of page 2 of the list

Status: passed. Duration: 33 ms.

![The page after step 6](chromium-NW-01/06.jpg)

### 7. Check that the two pages of the list have no article in common

Status: passed. Duration: 33 ms.

![The page after step 7](chromium-NW-01/07.jpg)

### 8. Click the first card of the list: "From Intern to Full-Time Engineer"

Status: passed. Duration: 1.9 s.

![The page after step 8](chromium-NW-01/08.jpg)

### 9. Check that the page is the article "From Intern to Full-Time Engineer"

Status: passed. Duration: 35 ms.

![The page after step 9](chromium-NW-01/09.jpg)

### 10. Go back in the browser

Status: passed. Duration: 66 ms.

![The page after step 10](chromium-NW-01/10.jpg)

### 11. Check that the list is on page 2 again, with "From Intern to Full-Time Engineer" as its first article

Status: passed. Duration: 31 ms.

![The page after step 11](chromium-NW-01/11.jpg)

## Log

[test-log.txt](chromium-NW-01/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
