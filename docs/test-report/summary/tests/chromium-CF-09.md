# Contact form: validation by the page › CF-09 Two different problems show two different errors, each under its own field

[Back to the summary](../summary.md)

**Status: passed.** Duration: 4.3 s. Retries: 0.

- **ID:** CF-09
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** medium
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: invalid inputs show correct error messages
- **data-seed:** run seed 20261128, test seed 3117011290

## Steps

### 1. Open the home page

Status: passed. Duration: 2.6 s.

![The page after step 1](chromium-CF-09/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 970 ms.

![The page after step 2](chromium-CF-09/02.jpg)

### 3. Fill the contact form. Last Name "Wolff"; E-mail Address "jaycee\_wolff@example.com"; Company/School Name "QA automation test"; Phone Number "abc"; Topic "Media Requests"; Your Message "Automated UI test. This message must never be sent. Please ignore it."; empty: First Name

Status: passed. Duration: 139 ms.

![The page after step 3](chromium-CF-09/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 409 ms.

![The page after step 4](chromium-CF-09/04.jpg)

### 5. Check the errors of the form. First Name: "This field is required"; Phone Number: "Invalid phone number"; no error under the other fields

Status: passed. Duration: 72 ms.

![The page after step 5](chromium-CF-09/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 83 ms.

![The page after step 6](chromium-CF-09/06.jpg)

## Log

[test-log.txt](chromium-CF-09/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
