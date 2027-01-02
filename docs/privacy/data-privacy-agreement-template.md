# Data privacy agreement: template

> **Template only. This is not legal advice.** It is a starting point for a school district and whoever hosts the Algebra Step Checker server. Fill in every `[bracket]`. The district's data protection officer and attorney must review the whole agreement. Most New York districts have their own agreement form; if so, use theirs and copy in what fits from here. See [`privacy-review.md`](privacy-review.md) for what the software collects.

**Between** `[District name]` ("the District") **and** `[Provider name]` ("the Provider"), the person or company that hosts the Algebra Step Checker server for the District.

**Term:** from `[start date]` to `[end date]`.

## 1. The service

The Provider runs the Algebra Step Checker for the District's teachers and students:

- the practice page, where students check their algebra work step by step;
- the AI coach, if the District turns it on (`[on / off]`);
- the teacher dashboard, which shows class totals for a class code.

## 2. Exclusive purposes

The Provider uses data from the service only to run the service for the District:

- to show each teacher the totals for the class codes that teacher made;
- if the AI coach is on, to produce hints, worked examples and photo readings for the student who asked.

The Provider will not sell data, use it for advertising or marketing, build profiles of students or teachers, or use it to train or improve products other than this service.

## 3. What data the service handles

**3.1 Class totals (teacher dashboard).** For each class code, the server keeps:

- the class code;
- a SHA-256 hash of the teacher's dashboard key;
- the day the class was made;
- and, for each day, counts of finished problems and unfinished problems by problem id, plus counts of mistake types,
  plus counts of how finished problems were finished (first try, a slip fixed alone, with help, the solution shown, the
  answer alone).

It keeps no names, student IDs, accounts, student work, device IDs, cookies or IP addresses. The server refuses messages that contain any other field.

**3.2 AI coach (only if turned on).** For each hint, example or photo reading, the student's page sends the problem, the student's typed lines or photo, and the checker's notes to the Provider's server. The server forwards them to Anthropic's API and returns the answer. The Provider's server doesn't store them and doesn't log their content. `[District: review Anthropic's commercial terms and how long it keeps API data, and list Anthropic in Section 6.]`

**3.3 Server logs.** One line per request: the path (with any class code replaced by `:code`), the status and the duration. Logs keep no student text, class codes, keys or IP addresses. Logs are kept for `[number]` days.

**3.4 Student data under Education Law § 2-d.** The service is designed to keep no personally identifiable information from student records. If the District decides that any data in this section is "student data" under Education Law § 2-d, the Provider will protect it as Sections 4 to 8 describe. The Provider follows those sections in any case.

### Only if records by class number are switched on

Leave this part out unless the school approved these records in writing ([the decision page](student-progress-decision.md)). They are education records of individual students.

- **What is kept:** for each press of Check, the class code, a class number from 1 to 40, the day, the problem's and skill's codes, whether the first check was right, which check it was, the deepest hint used, whether help was used, the mistake types, and how the problem was finished. For each weekly check-in question: the class code, the number, the day, the skill, and right or not.
- **What is never kept:** a name, a student ID, any work or answer, a time of day, or a device ID. The list that joins numbers to names stays with the teacher.
- **How long:** `[30 days / until the end date: ____, at most 180 days ahead]`.
- **Correcting and deleting:** the teacher can move or delete one day, or delete one number, at once. A parent's request goes through the school, which can hand over that number's rows as a file.

## 4. Data security and privacy plan

The Provider will:

- serve the service only over HTTPS (encryption in motion), and keep the data file on an encrypted disk (encryption at rest): `[describe: host, encryption method]`;
- store data in `[location, for example: a data center in the United States run by <hosting company>]`;
- let only `[named roles]` reach the server or the data file, and train them `[yearly]` on the federal and state laws that protect student data;
- keep its safeguards in line with the District's data security and privacy policy and the NIST Cybersecurity Framework, as Part 121 of the Commissioner's regulations requires of the District;
- keep the software's built-in limits turned on: 30-day deletion, the per-address rate limits, the class cap, and the refusal of messages with extra fields;
- tell the District before turning on any feature that collects more data than Section 3 lists.

## 5. Keeping and deleting data

- Class totals older than 30 days are deleted automatically. A class with no practice for 30 days is deleted along with its code. A teacher can delete a class and all its totals at any time with the dashboard's **Delete all class data** button.
- Backups that contain the data file are kept for no more than `[30]` days, or the file is left out of backups.
- When the District asks, the Provider deletes the class data the District names within `[number]` days.
- When this agreement ends, the Provider deletes all data from the service, including backups, within `[number]` days, and confirms the deletion to the District in writing. `[Or: returns the data to the District first, in a format the District names.]`

## 6. Subcontractors

The Provider uses these subcontractors:

- `[hosting company]` for the server;
- `[Anthropic, PBC, for the AI coach, if it is on]`.

The Provider makes sure each subcontractor that can reach data agrees in writing to protect it at least as well as this agreement does. The Provider stays responsible for the subcontractors.

## 7. Breaches

If data is breached or released without permission, the Provider will:

- tell the District at `[contact name, email and phone]` in the most expedient way possible and without unreasonable delay, and **no more than seven calendar days** after discovering it;
- say what happened, what data and how many classes were involved, and what the Provider is doing about it;
- cooperate with the District and with law enforcement.

Where the law requires it, the Provider will pay for or repay the cost of the notices the District must send because of a breach the Provider caused. `[Confirm the exact obligations in Education Law § 2-d and Part 121 with counsel.]`

## 8. Parents' rights and accuracy

- The District's **Parents' Bill of Rights for Data Privacy and Security** is attached and is part of this agreement. `[Attach it.]`
- A parent, an eligible student, a teacher or a principal who wants to challenge the accuracy of data can contact the District at `[contact]`. Class totals hold no data about any one student. A teacher who thinks a class's totals are wrong can delete the class and make a new code.

## Appendix A: supplemental information (Part 121)

| Item | For this service |
| --- | --- |
| Exclusive purposes for which data will be used | Showing class totals to the teacher who made the class code; producing AI coach answers for the student who asked, if the coach is on (Section 2). |
| How subcontractors are held to these rules | Written agreements at least as protective as this one (Section 6). |
| When the agreement ends and what happens to the data | Ends `[end date]`. All data is deleted within `[number]` days and the deletion is confirmed in writing (Section 5). Class totals are deleted after 30 days in any case. |
| How to challenge the accuracy of data | Contact the District at `[contact]`. Class totals hold no data about any one student (Section 8). |
| Where data is stored, and how it is protected | `[location and host]`. Access is limited to `[roles]`, the file is readable only by the server's account, and logs keep no student text or IP addresses (Section 4). |
| Encryption | HTTPS (TLS) in motion; `[disk encryption method]` at rest (Section 4). |

## Signatures

| | District | Provider |
| --- | --- | --- |
| Name | | |
| Title | | |
| Signature | | |
| Date | | |
