# Offline release plan

Target Windows 11 x64, 8 GB RAM, Python 3.12 and supported patched Git for Windows. No administrator service, Docker, remote DB or GPU. Choose exact supported patch versions during implementation and record them in the release manifest.

1. Build from a tagged clean commit. Pin transitive wheels with hashes, separate optional profiling dependencies, package local assets and synthetic fixtures. Record SHA-256 checksums, licenses and Git/Python versions.
2. On a clean Windows profile create a venv and install from the prepared wheelhouse with pip --no-index --find-links and --require-hashes. Verify imports offline. Provide a launcher accepting the approved local directory via native picker or explicit argument.
3. Check Git capabilities and supported root. Initialize a versioned SQLite database under LocalAppData outside the repository. Fail closed on unknown schema. Back up before approved migrations. Bind a free loopback port and print the local URL. Stop on Ctrl+C and close database handles.
4. Disconnect networking, run the first review and fixture benchmark, verify both downloads, restart and inspect history. Record OS, timings, failures and release hashes. Ship runnable source plus setup instructions and evidence after smoke checks.

Use a separate fixture database. Never distribute local user history. Roll back by starting the previous release with its matching backup after approval. No release built yet.
