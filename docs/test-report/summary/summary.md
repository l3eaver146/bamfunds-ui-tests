# Test run summary

**Run status: passed.** Tests: 18 (18 passed, 0 failed, 0 flaky, 0 skipped).

- **Started:** 2026-11-30 15:26:52 UTC
- **Duration:** 42.2 s
- **Playwright:** 1.65.1
- **Node.js:** v25.9.0
- **OS:** darwin 25.0.0 (arm64)
- **Workers:** 2
- **Projects:** chromium

## All tests

| ID | Title | Suite | Severity | Area | Owner | Status | Duration |
| --- | --- | --- | --- | --- | --- | --- | ---: |
| CF-01 | [Contact form: validation by the page › An empty form shows "required" under every field with a star](tests/chromium-CF-01.md) | smoke | critical | contact-form | Vladislav Praskov | passed | 4.8 s |
| CF-02 | [Contact form: validation by the page › Only First Name is empty: "required" under First Name](tests/chromium-CF-02.md) | regression | high | contact-form | Vladislav Praskov | passed | 4.8 s |
| CF-03 | [Contact form: validation by the page › Only Last Name is empty: "required" under Last Name](tests/chromium-CF-03.md) | regression | high | contact-form | Vladislav Praskov | passed | 4.4 s |
| CF-04 | [Contact form: validation by the page › Only E-mail Address is empty: "required" under E-mail Address](tests/chromium-CF-04.md) | regression | high | contact-form | Vladislav Praskov | passed | 5.4 s |
| CF-05 | [Contact form: validation by the page › Only Your Message is empty: "required" under Your Message](tests/chromium-CF-05.md) | regression | high | contact-form | Vladislav Praskov | passed | 3.9 s |
| CF-06 | [Contact form: validation by the page › A required field with only spaces counts as empty](tests/chromium-CF-06.md) | regression | medium | contact-form | Vladislav Praskov | passed | 4.1 s |
| CF-07 | [Contact form: validation by the page › Letters in Phone Number: "Invalid phone number"](tests/chromium-CF-07.md) | regression | high | contact-form | Vladislav Praskov | passed | 4.2 s |
| CF-08 | [Contact form: validation by the page › A phone number of two digits is too short: "Invalid phone number"](tests/chromium-CF-08.md) | regression | medium | contact-form | Vladislav Praskov | passed | 4.1 s |
| CF-09 | [Contact form: validation by the page › Two different problems show two different errors, each under its own field](tests/chromium-CF-09.md) | regression | medium | contact-form | Vladislav Praskov | passed | 4.3 s |
| CF-10 | [Contact form: validation by the page › Unusual but valid values get no error](tests/chromium-CF-10.md) | regression | medium | contact-form | Vladislav Praskov | passed | 3.8 s |
| CF-11 | [Contact form: validation by the page › The fields without a star may stay empty](tests/chromium-CF-11.md) | regression | medium | contact-form | Vladislav Praskov | passed | 3.9 s |
| CF-12 | [Contact form: validation of the e-mail format by the browser › The browser stops an e-mail without the at sign](tests/chromium-CF-12.md) | smoke | critical | contact-form | Vladislav Praskov | passed | 4.2 s |
| CF-13 | [Contact form: validation of the e-mail format by the browser › The browser stops an e-mail with nothing before the at sign](tests/chromium-CF-13.md) | regression | high | contact-form | Vladislav Praskov | passed | 3.8 s |
| CF-14 | [Contact form: validation of the e-mail format by the browser › The browser stops an e-mail with nothing after the at sign](tests/chromium-CF-14.md) | regression | high | contact-form | Vladislav Praskov | passed | 3.8 s |
| CF-15 | [Contact form: correction of a wrong field › The error of a field goes away when the visitor corrects the field, and the other error stays](tests/chromium-CF-15.md) | regression | medium | contact-form | Vladislav Praskov | passed | 4.1 s |
| LD-01 | [The Leadership page shows the three founders of the firm](tests/chromium-LD-01.md) | smoke | critical | leadership | Vladislav Praskov | passed | 2.8 s |
| LD-02 | [A founder card opens the profile of this founder, and the profile links lead to profiles that agree with their cards](tests/chromium-LD-02.md) | regression | high | leadership | Vladislav Praskov | passed | 5.2 s |
| NW-01 | [A visitor goes to page 2 of the news list, opens an article, and the Back button returns to page 2](tests/chromium-NW-01.md) | regression | high | news | Vladislav Praskov | passed | 7.8 s |
