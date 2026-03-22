# Security Policy

## Supported Versions

LeetCity is actively developed. Security fixes are applied to the latest version on `main`.

| Version | Supported |
| ------- | --------- |
| `main`  | ✅        |

## Reporting a Vulnerability

We take security seriously. If you discover a vulnerability in LeetCity, please **do not** open a public GitHub issue.

Instead:

1. Go to the [Security Advisories](https://github.com/Manasnair006/leetcity/security/advisories) page
2. Click **"Report a vulnerability"**
3. Fill in the details (description, steps to reproduce, severity estimate)
4. Submit — only maintainers can see private advisories

We'll acknowledge your report within **48 hours** and aim to release a fix within **7 days** for critical issues.

## Scope

LeetCity handles the following sensitive data — please pay special attention when auditing:

| Area | Details |
| --- | --- |
| **Authentication** | GitHub OAuth via Supabase Auth |
| **API Keys** | Supabase, Stripe, Resend — stored in env vars, never exposed to client |
| **User Data** | LeetCode usernames, profile stats |
| **Payments** | Stripe handles card data — we never store card numbers |
| **Row Level Security** | All Supabase tables use RLS policies |

## Responsible Disclosure

- Do **not** publicly disclose the vulnerability before a fix is released
- Do **not** access or modify other users' data beyond what's necessary to demonstrate the issue
- Do **not** perform denial-of-service attacks or social engineering

## Recognition

We appreciate security researchers who help keep LeetCity safe. With your permission, we'll credit you in the release notes.

Thank you for helping keep LeetCity and its users safe!
