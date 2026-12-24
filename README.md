# Esque Agent

**A mobile orchestrator for multiple agentic coding accounts.**
Send a task from your phone to the agent CLI paired on your own laptop, line
up work across several sessions, and watch them from a single view.

📱 **[Live on the App Store](https://apps.apple.com/us/app/esque-agent/id6774766095)** — released July 2026, by ESQUE TECHNOLOGIES LLC

> This is a showcase repository. It documents the architecture of a shipped
> commercial product; the application source is private.

---

## The problem

Agentic coding tools are desktop-bound. If you have more than one account, you
have separate places to start work, no shared view of what is running, and no
way to touch any of it from a phone.

Esque Agent is the layer above them: one interface, several accounts, and the
session state that the tools do not give you on their own.

## What it does

- **Routing to your own agent** — dispatches a task through a small bridge on
  your laptop to the Claude Code CLI signed in there, and normalises its output
  behind one interface (Codex support is in the code but hidden from the
  interface; the planning step runs on Gemini)
- **Several sessions, one at a time** — several projects sit side by side in a
  single mobile view, each with its own paired agent; prompts go out one at a
  time, and a prompt queued for an idle project is sent as soon as the running
  one finishes
- **Multi-account authentication** — holds pairings for more than one account,
  with pairing secrets stored in the iOS keychain
- **Per-account cooldowns** — an account that reports its usage limit is
  benched for a cooldown while the others keep working
- **Failover between accounts** — when the account in use reports its usage
  limit reached or is logged out, the prompt is retried at once on another
  account you have set up for the same agent, in the same project and
  conversation, rather than waiting for the limit to reset

## Architecture

```
  iPhone (Expo / React Native)
      │
      │  paired session, secrets in iOS keychain
      ▼
  Laptop bridge ──┬── Claude Code CLI, your account(s)
                  └── (Codex: in the code, hidden from the interface)
      │
      ├── per-account cooldowns + backoff
      └── failover between accounts of one agent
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
| Agents | your own Claude Code CLI through a laptop bridge; planning by Gemini 2.5 Flash |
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
