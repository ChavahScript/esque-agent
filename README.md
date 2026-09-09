# Esque Agent

**A mobile orchestrator for multiple agentic coding accounts.**
Route a task from your phone across OpenAI Codex and Anthropic Claude, run
concurrent sessions, and watch them work from a single view.

📱 **[Live on the App Store](https://apps.apple.com/us/app/esque-agent/id6774766095)** — released July 2026, by ESQUE TECHNOLOGIES LLC

> This is a showcase repository. It documents the architecture of a shipped
> commercial product; the application source is private.

---

## The problem

Agentic coding tools are desktop-bound. If you have a Codex account and a Claude
account, you have two separate places to start work, no shared view of what is
running, and no way to touch any of it from a phone.

Esque Agent is the layer above them: one interface, several providers, and the
session state that neither provider gives you on its own.

## What it does

- **Multi-provider routing** — dispatches a task to OpenAI Codex or Anthropic
  Claude and normalises the two response shapes behind one interface
- **Concurrent sessions** — several agents run at once, streaming status back to
  a single mobile view
- **Multi-account authentication** — holds credentials for more than one account
  per provider, with pairing secrets stored in the iOS keychain
- **Per-provider rate limiting** — each provider gets its own budget and its own
  backoff, so one being throttled doesn't stall the others
- **Failover on degradation** — when a provider slows or errors past threshold,
  work moves to the other rather than queueing behind it
- **Output comparison** — runs the same task on competing models and applies
  deterministic rules to select the stronger result

That last one is the interesting part: it is a small evaluation harness with a
product wrapped around it.

## Architecture

```
  iPhone (Expo / React Native)
      │
      │  paired session, secrets in iOS keychain
      ▼
  Provider router ──┬── OpenAI Codex API
                    └── Anthropic Claude API
      │
      ├── per-provider rate budget + backoff
      ├── failover on degradation
      └── output comparison → deterministic selection
```

## Stack

| Layer | Technology |
|---|---|
| Client | React Native, Expo, TypeScript |
| Rendering | React Native Skia, Expo Blur / Linear Gradient |
| Styling | NativeWind (Tailwind for RN) |
| State | Zustand |
| Auth | Sign in with Apple (`expo-apple-authentication`) |
| Secure storage | `expo-secure-store` → iOS keychain |
| Providers | OpenAI Codex API, Anthropic Claude API |
| Release | EAS Build, Fastlane, App Store Connect |

## One piece of the source

Pairing secrets are the one thing in the app that must not sit in
`AsyncStorage`. [`bridgeSecrets.ts`](./snippets/bridgeSecrets.ts) shows how they
are handled instead: written to the iOS keychain through `expo-secure-store`,
mirrored in an in-memory store for synchronous access at dispatch time, and
re-hydrated on launch.

The detail worth noticing is the failure path. A failed keychain write returns
`false` rather than throwing, because the secret has already been stripped from
`AsyncStorage` by that point — so the caller needs to surface *"this pairing
won't survive a restart"* rather than let the write fail silently and discover
it tomorrow.

---

*Product and source © Esque Technologies LLC. This repository documents the
system; it does not distribute it.*
