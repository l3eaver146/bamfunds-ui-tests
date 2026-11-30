# Contact form: validation by the page › CF-04 Only E-mail Address is empty: "required" under E-mail Address

[Back to the summary](../summary.md)

**Status: passed.** Duration: 5.4 s. Retries: 0.

- **ID:** CF-04
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** high
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 2210088150

## Steps

### 1. Open the home page

Status: passed. Duration: 2.2 s.

![The page after step 1](chromium-CF-04/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 1.9 s.

![The page after step 2](chromium-CF-04/02.jpg)

### 3. Fill the contact form. First Name "Timothy"; Last Name "Muller"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0126"; Topic "Investor Relations"; Your Message "Automated UI test. This message must never be sent. Please ignore it."; empty: E-mail Address

Status: passed. Duration: 193 ms.

![The page after step 3](chromium-CF-04/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 904 ms.

![The page after step 4](chromium-CF-04/04.jpg)

### 5. Check the errors of the form. E-mail Address: "This field is required"; no error under the other fields

Status: passed. Duration: 73 ms.

![The page after step 5](chromium-CF-04/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 67 ms.

![The page after step 6](chromium-CF-04/06.jpg)

## Log

[test-log.txt](chromium-CF-04/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
