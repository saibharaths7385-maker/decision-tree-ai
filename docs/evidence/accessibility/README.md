# Judge experience validation

Recovered main branch 75d053d and independent GitHub history bb9bdea joined in a6a0886. The full app is at the root. The preview is archived separately. e6aa7a4 introduced preferences and public demo access. Official stage names, model and effort remain unconfirmed.

On Linux, python -m unittest passed [80 tests](python.log). The optional development check uses Playwright, Node and Chromium. From the project root run PYTHON=.venv/bin/python node tools/check_preferences.cjs with Playwright resolvable. CHROME can override the Chromium path. The test uses temporary demo storage and a fake audio device.

Chromium checked an invalid password, demo entry, all eight language selections and eight navigation buttons, dark preference persistence, microphone input, stop, closing settings, permission denial, both Git outcomes, five viewport widths from 360 to 1440, 150% mobile page width, 80% minimum, reset and sign-out. An initial permission test failed because clearing grants alone did not establish denial. Explicit browser permissions fixed the test. Language switching also obscured the audit count during development. The localized button is now scoped to the guided action.

Screenshots show [entry](entry.png), [Telugu settings](settings.png), [unsafe](unsafe.png) and [corrected](corrected.png) with synthetic data. Physical devices, Windows, full translation review and assistive technology remain unverified.

Design references include [Codex review rules](https://developers.openai.com/blog/custom-code-review-rules-for-codex), [ChatGPT Voice](https://help.openai.com/en/articles/20001274-chatgpt-voice) and [Google’s consumer review service notice](https://developers.google.com/gemini-code-assist/docs/deprecations/consumer-code-review). Keep rules portable and microphone access explicit. No integration with these services is implied.
