# Windows and voice checks

Run this checklist on the device that will be used for the demonstration. Do not put microphone recordings, hardware names, browser profiles or private repositories in competition evidence.

1. Extract the entire Windows ZIP. Confirm the inner executable and _internal folder are siblings. Install Git for Windows, then launch DecisionTrace.exe. Verify that the console remains open and the browser displays the demo entry on 127.0.0.1.
2. Use judge / trace. In Settings, test the microphone. Deny permission first. Confirm the dashboard shows the denial, then grant permission through browser site settings and test again.
3. Select the intended device, speak, pause and check that the meter changes. Stop and check the browser recording indicator clears. Repeat while closing Settings and switching tabs. A persistent recording indicator is a failure.
4. If on-device recognition and an installed English language pack are available, select Listen once and say “Requirements”. Verify the Requirements view opens. Repeat with “Approve and run”. No check may start. If recognition is unavailable, record “unsupported” and use Alt+3 or the menu.
5. On Overview, approve the unsafe demo, then repeat for Corrected. Expect Blocked with four verified and Approved with nine. Export JSON and compare it with the corresponding saved review.
6. Close the server with Ctrl+C. Record the date, operating system version, browser version, release tag and actual outcomes. Keep any untested items marked pending.

The automated Windows runner validates the executable and HTTP responses. Chromium uses a synthetic audio source. Injected recognition events exercise the application’s command handling without testing speech accuracy.
