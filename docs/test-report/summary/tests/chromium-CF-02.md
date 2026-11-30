# Contact form: validation by the page › CF-02 Only First Name is empty: "required" under First Name

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.8 s. Retries: 0.

- **ID:** CF-02
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** high
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 3764030828

## Steps

### 1. Open the home page

Status: passed. Duration: 2.3 s.

![The page after step 1](chromium-CF-02/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 1.0 s.

![The page after step 2](chromium-CF-02/02.jpg)

### 3. Fill the contact form. Last Name "Morissette"; E-mail Address "grace.morissette37@example.com"; Company/School Name "QA automation test"; Phone Number "+1 312 555 0102"; Topic "General"; Your Message "Automated UI test. This message must never be sent. Please ignore it."; empty: First Name

Status: passed. Duration: 172 ms.

![The page after step 3](chromium-CF-02/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 946 ms.

![The page after step 4](chromium-CF-02/04.jpg)

### 5. Check the errors of the form. First Name: "This field is required"; no error under the other fields

Status: passed. Duration: 73 ms.

![The page after step 5](chromium-CF-02/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 104 ms.

![The page after step 6](chromium-CF-02/06.jpg)

## Log

[test-log.txt](chromium-CF-02/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
