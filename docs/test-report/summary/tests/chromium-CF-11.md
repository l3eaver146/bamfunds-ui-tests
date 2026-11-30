# Contact form: validation by the page › CF-11 The fields without a star may stay empty

[Back to the summary](../summary.md)

**Status: passed.** Duration: 3.9 s. Retries: 0.

- **ID:** CF-11
- **Project:** chromium
- **File:** site/contact-form/contact-form.spec.ts:13
- **Suite:** regression
- **Severity:** medium
- **Area:** contact-form
- **Owner:** Vladislav Praskov
- **Requirement:** Task, scenario 2: required fields trigger validation errors
- **data-seed:** run seed 20261128, test seed 937528820

## Steps

### 1. Open the home page

Status: passed. Duration: 1.7 s.

![The page after step 1](chromium-CF-11/01.jpg)

### 2. Click "Contact Us" in the footer

Status: passed. Duration: 941 ms.

![The page after step 2](chromium-CF-11/02.jpg)

### 3. Fill the contact form. First Name "Lou"; Last Name "Streich"; E-mail Address "lou\_streich@example.com"; empty: Company/School Name, Phone Number, Topic, Your Message

Status: passed. Duration: 118 ms.

![The page after step 3](chromium-CF-11/03.jpg)

### 4. Go offline and click "Submit"

Status: passed. Duration: 915 ms.

![The page after step 4](chromium-CF-11/04.jpg)

### 5. Check the errors of the form. Your Message: "This field is required"; no error under the other fields

Status: passed. Duration: 74 ms.

![The page after step 5](chromium-CF-11/05.jpg)

### 6. Check that the form was not sent: it still shows the typed values, and the page sent nothing

Status: passed. Duration: 65 ms.

![The page after step 6](chromium-CF-11/06.jpg)

## Log

[test-log.txt](chromium-CF-11/test-log.txt). Lines with a warning: 0. Lines with an error: 0.
