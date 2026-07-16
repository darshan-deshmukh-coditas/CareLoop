# Project Assignment: CareLoop — A Patient Care Coordination Platform

## Overview

CareLoop is a platform that helps a clinic coordinate patient appointments and paperwork without things slipping through the cracks. A Patient requests an appointment and submits any relevant documents up front, and rather than a Coordinator having to open and read every submission one at a time in whatever order they arrive, an intelligent panel reads each submission first and hands the Coordinator a clear, organized summary to work from — including how soon each request should be looked at.

To be clear about scope: this platform coordinates appointments, paperwork, and communication. It does not diagnose anything or offer medical advice — the intelligent panel described below only helps organize and prioritize the Coordinator's queue based on what a Patient has written and submitted, the same way a front-desk team would triage a stack of forms.

The platform has three kinds of people, each with a different view of the product and a different set of things they're allowed to do. The whole experience should feel alive — people should see things update in front of them the moment something happens, and they should get timely emails when something needs their attention.

Build the complete product described below. Nothing here is optional unless explicitly marked as optional.

---

## Who Uses CareLoop

There are exactly three roles. Every person using the platform belongs to one of these roles, and what they can see and do is strictly limited by their role.

**1. Patient**
A Patient uses the platform to request appointments. They can fill out an appointment request describing what it's for, upload any relevant documents (for example, a referral letter, an insurance card, or a previous report), and track the status of their request. A Patient can only see and manage their own requests and documents — never anyone else's.

**2. Coordinator**
A Coordinator manages the clinic's appointment queue. They can see every incoming request, read the intelligent panel's summary for each one, schedule appointments, and communicate updates back to Patients. A Coordinator can see all requests across the clinic, but does not manage user accounts or platform settings.

**3. Admin**
An Admin manages the platform itself. They can create and remove accounts, assign roles, manage the list of appointment types and departments, and view all activity across every request in the system. An Admin does not personally schedule appointments as part of their day-to-day role, but has full visibility into the platform.

A person attempting an action outside their role should be clearly and immediately blocked. For example, a Patient should never be able to see another Patient's documents, and a Coordinator should never be able to access account management.

---

## Module 1: Accounts and Access

Nobody sets a password on CareLoop. To log in, a person enters their email address, and a one-time code is sent to that email. They enter the code and are logged in. There is no separate password to remember or reset.

Once logged in, every person has a profile. Patients can set their basic contact details and upload a profile picture, along with documents like an insurance card or identification that stays attached to their profile for future visits. All uploaded files must be stored securely and reliably, and must load quickly whenever they're displayed.

An Admin is the only one who can create new accounts directly and decide what role each account has. When an Admin creates an account, the person receives an email inviting them to log in for the first time.

---

## Module 2: Requesting an Appointment

This is where Patients work. A Patient can start a new appointment request by choosing what kind of appointment they need, writing a description of what it's for in their own words, and uploading any supporting documents — a referral letter, past reports, insurance details, or anything else relevant. These files should be properly stored, retrievable at any time, and clearly attached to the request they belong to.

Once submitted, a request moves into a pending state and enters the intake process. The Patient can always see the current status of their request: submitted, under review, scheduled, or completed.

---

## Module 3: The Intelligent Intake Panel

This is the heart of what makes CareLoop different, and it is the part of this assignment you should give the most thought and care to.

When a Patient submits a request, it does not land in the Coordinator's queue as a plain, unsorted entry. Instead, it is first read and organized by a panel of independent reviewers — each one focused on a different concern, each one doing its job without a human telling it what to look for each time. Design and build **at least four such reviewers**, each with a clearly distinct responsibility. For example (you are free to design your own, as long as each has a genuinely distinct focus and adds real value):

- A reviewer that reads the request and produces a short, clear summary of what the Patient is asking for, so the Coordinator doesn't have to read the raw text of every request.
- A reviewer that checks whether the request has everything it needs to be scheduled — for instance, whether a required document was mentioned but not actually attached.
- A reviewer that reads the description the Patient wrote and suggests how soon the request should ideally be looked at (for example, routine, soon, or urgent), purely as a queue-organizing suggestion for the Coordinator — never as a diagnosis, and always clearly labeled as a suggestion for the Coordinator to confirm or override.
- A reviewer that checks the request and any attached documents for consistency — for example, whether the appointment type chosen matches what the description and documents actually describe.

Each of these reviewers should genuinely read the request and produce its own independent findings — not just repeat a generic response. Once all reviewers have finished, their individual findings should be brought together by a final step that produces one clear, consolidated summary for the Coordinator: what the request is about, anything missing, and a suggested priority — always presented as a suggestion for a human to confirm, not a final decision.

This entire process should run automatically the moment a request is submitted, without any person needing to trigger it manually. The Patient and Coordinator should be able to see, in real time, that a request is currently being processed by the panel, and see the panel's full summary (visible to the Coordinator) the moment it's ready — appearing on screen without needing to refresh the page.

The quality, independence, and usefulness of this panel — not just that it technically runs — is the single most important part of this assignment.

---

## Module 4: Coordinator Review and Scheduling

Once the intelligent panel has finished processing a request, it appears in the Coordinator's queue, sorted using the panel's suggested priority, along with the panel's full summary displayed clearly alongside the Patient's original request. The Coordinator reads both and then does one of the following:

- **Schedule** — the Coordinator assigns an appointment slot and confirms it.
- **Request more information** — the Coordinator sends a message back to the Patient asking for missing details or documents.
- **Decline** — the request is turned down, with a reason shared with the Patient (for example, if it's outside what the clinic offers).

Whatever the Coordinator decides should be reflected instantly on the Patient's side — the Patient should see the status of their request change live, without refreshing their page.

---

## Module 5: Patient Portal

Every Patient has a personal dashboard where they can see the live status of every request they've submitted, updating in real time as the Coordinator works through the queue. When an appointment is scheduled, the details should appear immediately in the Patient's portal, and the Patient should be able to request a reschedule directly from the platform if needed. Any such request should appear instantly on the Coordinator's side as well.

---

## Module 6: Notifications and Activity

People should never have to go looking for updates — CareLoop should tell them. Build a notification system covering at least the following moments, each triggering both an email and an instantly visible update inside the platform itself:

- A one-time login code, sent the moment someone tries to log in.
- A welcome email, sent the moment an Admin creates a new account for someone.
- A confirmation to the Patient the moment their request finishes being processed by the intelligent panel and is now with the Coordinator.
- A notification to the Coordinator the moment a new request is ready in their queue.
- A notification to the Patient the moment their appointment is scheduled, or the moment the Coordinator requests more information or declines the request.
- A confirmation to both sides the moment a reschedule request is submitted and the moment it's resolved.

Inside the platform, every person should have an activity area (for example, a notification bell or panel) that fills up with these updates the moment they happen, without needing to refresh the page. Read and unread updates should be clearly distinguishable.

---

## What "Done" Looks Like

By the end of this assignment, someone should be able to:

1. Log in without ever typing a password.
2. Submit an appointment request as a Patient, describing the need and uploading supporting documents.
3. Watch, in real time, as an intelligent panel of at least four independent reviewers processes the request and produces a genuinely useful, consolidated summary.
4. See a Coordinator act on that summary — scheduling, requesting information, or declining — with the result reflected instantly on the Patient's side.
5. See a Patient track their appointment live and request a reschedule that the Coordinator sees instantly.
6. Receive timely emails and in-platform updates at every meaningful moment along the way.
7. See every one of the above behave correctly and safely depending on whether the person doing it is a Patient, a Coordinator, or an Admin.

This document describes the product only. How you build it — the tools, the structure, the design of each part — is entirely up to you.
