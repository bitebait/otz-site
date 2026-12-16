---
title: "Security"
description: "Protect your OTZ installation and report vulnerabilities privately."
lang: "en"
sidebar:
  label: "Security"
---

<!-- source: SECURITY.md -->

## Report a vulnerability privately

Use **Report a vulnerability** in the [repository Security tab](https://github.com/bitebait/otz/security). If private reporting is unavailable, open an issue asking for a private contact and share technical details only after the private channel is open.

Include the affected release or commit, platform, datapack and database, and observed impact. Use disposable test data for reproduction and strip passwords, real accounts, and private host details from attachments. Keep details private while maintainers investigate and coordinate a fix.

## Supported versions

Security fixes go to the latest release in the `0.x` series. Once OTZ reaches `1.0.0`, fixes will go to the latest release in the `1.x` series.

## Protect your installation

Keep OTZ, your database, and your AAC website up to date. Restrict external access to the database and administrative endpoints, and review the controls in [Operations and Docker](/en/docs/operations/).
