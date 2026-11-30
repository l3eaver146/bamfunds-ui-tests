# Contact form: validation by the page › CF-03 Only Last Name is empty: "required" under Last Name

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.4 s. Retries: 0.

- **ID:** CF-03
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** high
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 3793087449

## Steps

### 1. Open the home page

Status: passed. Duration: 2.6 s.

![The page after step 1](chromium-CF-03/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 1.0 s.

![The page after step 2](chromium-CF-03/02.jpg)

### 3. Fill the contact form. First Name "Sibyl"; E-mail Address "sibyl\_kuhn74@example.com"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0130"; Topic "Media Requests"; Your Message "Automated UI test. This message must never be sent. Please ignore it."; empty: Last Name

Status: passed. Duration: 76 ms.

![The page after step 3](chromium-CF-03/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 409 ms.

![The page after step 4](chromium-CF-03/04.jpg)

### 5. Check the errors of the form. Last Name: "This field is required"; no error under the other fields

Status: passed. Duration: 113 ms.

![The page after step 5](chromium-CF-03/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 128 ms.

![The page after step 6](chromium-CF-03/06.jpg)

## Log

[test-log.txt](chromium-CF-03/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
