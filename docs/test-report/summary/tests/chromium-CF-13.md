# Contact form: validation of the e-mail format by the browser › CF-13 The browser stops an e-mail with nothing before the at sign

[Back to the summary](../summary.md)

**Status: passed.** Duration: 3.8 s. Retries: 0.

- **ID:** CF-13
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:35
- **Suite:** regression
- **Severity:** high
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: invalid inputs show correct error messages
- **data-seed:** run seed 20261128, test seed 118182164

## Steps

### 1. Open the home page

Status: passed. Duration: 1.6 s.

![The page after step 1](chromium-CF-13/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 917 ms.

![The page after step 2](chromium-CF-13/02.jpg)

### 3. Fill the contact form. First Name "Kacey"; Last Name "Ledner"; E-mail Address "@example.com"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0159"; Topic "Employment Verification"; Your Message "Automated UI test. This message must never be sent. Please ignore it."

Status: passed. Duration: 96 ms.

![The page after step 3](chromium-CF-13/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 946 ms.

![The page after step 4](chromium-CF-13/04.jpg)

### 5. Check that the browser stopped the form at the e-mail field, and the page shows no error of its own

Status: passed. Duration: 101 ms.

![The page after step 5](chromium-CF-13/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 80 ms.

![The page after step 6](chromium-CF-13/06.jpg)

## Log

[test-log.txt](chromium-CF-13/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
