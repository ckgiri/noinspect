# Security

noinspect runs in the browser, has no dependencies and makes no network requests. It adds event listeners and a timer while protection is on, plus one `<style>` element while the page is blurred, and removes them when it is turned off.

noinspect is a deterrent, not a security control: it cannot keep anything that is sent to the browser away from a determined visitor. Reports that DevTools can still be opened (from the browser menu, undocked, before the page loads, with JavaScript off) are expected behaviour, not vulnerabilities.

## Reporting a vulnerability

Please report security problems privately through [GitHub's private vulnerability reporting](https://github.com/ckgiri/noinspect/security/advisories/new), not in a public issue. You will get a reply within a few days.

## Supported versions

| Version | Supported |
| ------- | --------- |
| 1.x     | ✅        |
