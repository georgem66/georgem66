# Hi, I'm Andile Mushwana 👋

I am a full-stack developer with a BSc in Information Technology. My degree specialises in Security and Network Engineering. My work covers security-focused web apps, IoT tools and mobile apps. I also design and test enterprise networks in Cisco Packet Tracer. In the lab, I test harness engineering, self-hosted LLM setups and inference engineering. Projects work best when they are small enough to understand end to end and complete enough to run.

**Portfolio:** [georgem66.github.io/georgem66](https://georgem66.github.io/georgem66/)

## Harness engineering

[Xavani Agent](https://github.com/enternovate/xavani-agent) is the agent harness I build at Enternovate. The gateway runs locally, sends no telemetry and lists 189 skills. Each turn, the harness decides what the model sees. The model receives a system prompt, tool schemas, context window, memory and skills. I test each part with a small benchmark. Every experiment starts from a repeatable baseline.

I ported hashline from omp. It anchors each edit to a line number and a 4-character tag from the file snapshot. A stale tag fails the edit.

I wrote a 20-task benchmark that sends each task through the real edit tool. The tool runs 3 modes: hashline, patch and replace. With fake payloads, all 3 modes pass 20 of 20 tasks. The baseline tests the tool path, not model skill.

Tool schemas cost tokens on every turn. My baseline check on 2026-08-10 estimated 11,354 tokens for 25 tool schemas. The system prompt added 1,766 tokens. Startup took 1.40 seconds.

`scripts/tool_payload_report.py` shows the cost for each tool and toolset. Optional tools stay deferred. The model loads one with `tool_search`, `tool_describe` and `tool_call`.

Context loss needs a test that does not call a model. The compaction eval seeds 25 facts and calls the real `ContextCompressor.compress()` path. A faithful summarizer keeps 23 of 25 facts (92.0 percent). The degraded control keeps 5 facts. That falls below the 80 percent pass line.

For memory recall, I seed 20 facts into SQLite. The benchmark runs 42 queries. Exact and partial terms reach 20 of 20 facts. Unrelated terms return 0 hits. A faux provider also lets agent loop tests run without API keys.

Limits matter as much as speed. The repo guide in `AGENTS.md` sets pre-generation rules. CI adds an append-only manifest guard, a lockfile guard and an edit-format benchmark gate. A deterministic voice filter checks prose for chat wrappers, dashes, curly quotes and AI words. It repairs safe findings and leaves code spans and URLs alone. My Hermes `SOUL.md` sets ASD-STE100 rules for every reply and note.

| Experiment | What it measures | Baseline result |
| --- | --- | --- |
| Hashline edit benchmark | Edit pass rate through the real tool in 3 modes | 20 of 20 tasks pass in each mode with fake payloads |
| Tool payload check | Schema tokens per tool and toolset | 11,354 tokens for 25 tools. 1,766 tokens for the system prompt |
| Compaction eval | Seeded facts kept by the real compressor | Faithful 23 of 25 (92.0 percent). Degraded 5 of 25 (20.0 percent) |
| Memory recall | Precision@k and recall@k on seeded SQLite facts | 20 of 20 exact hits. 20 of 20 partial hits. 0 unrelated hits |

## My LLM setup

My Hermes config lists 19 providers and 2 custom providers. They cover local servers on my Mac, remote GPUs and hosted endpoints. A single switch moves a session to another provider. Auxiliary slots let me route compression and vision to a separate model. I keep dated backups of `~/.hermes/config.yaml` before each edit.

| Where | Runner | Model | Context |
| --- | --- | --- | --- |
| Mac | llama.cpp on port 8080 | Bonsai-2-27B (PQ2_0 packing) | 65,536 |
| Mac | llama.cpp on port 8085 | Huihui-Qwen3.8-27B abliterated (IQ3_XXS GGUF with MTP) | 65,536 |
| Mac | LM Studio on port 1234 | Qwen3.5-9B | 262,144 |
| Vast.ai, GPUs 0+1 | llama.cpp on port 18000 | Qwen3.8-27B UD-Q6_K_XL | 262,144 |
| Vast.ai, GPUs 2+3 | llama.cpp on port 18001 | Qwen3.8-27B compression copy | 262,144 |
| GB10 (test) | vLLM on port 18000 | Qwen3.8-27B BF16 | 262,144 |
| Modal | Serverless endpoint | Kimi-K3 | not listed |
| Hugging Face | Inference Endpoint | DeepSeek-V4-Flash | 393,216 |
| Hugging Face | Inference Endpoint | Qwen3.8-27B | not listed |
| Hugging Face | Inference Endpoint | Qwen3.8-Flash-Next | 262,144 |
| Hetzner | Inference API | Qwen3.8-27B | not listed |

Local endpoints use loopback addresses. A LaunchAgent starts Bonsai-2-27B on port 8080. Its context is 65,536 tokens. It runs llama.cpp with 1 slot and `mlock` to pin the weights in RAM. The config also lists the abliterated Qwen3.8-27B GGUF on port 8085. LM Studio adds a Qwen3.5-9B entry on port 1234 with a 262,144-token context.

An autossh LaunchAgent forwards ports 18000 and 18001 to the Vast host. Keepalives help autossh restart the tunnel after a drop. Both Vast model ports stay off the public internet.

## Inference engineering

The Vast.ai host has 4 RTX 3090 cards. Each card holds 24 GB. Each NUMA node holds 2 cards without NVLink. I split the host into 2 independent llama.cpp servers instead of 1 wide server.

GPUs 0 and 1 serve chat on port 18000. A second copy for compression runs on GPUs 2 and 3 at port 18001. Both servers hold 262,144 tokens of context. They load Qwen3.8-27B in the UD-Q6_K_XL quant. The main server also uses a Q8_0 KV cache and 1 parallel slot.

Speed is not the only target. The main server shows a stable throughput of about 30 tokens per second. My goal is at least 50 tokens per second if achievable. Long agent jobs need reliability more than peak speed.

On a GB10 machine, I tested vLLM with the full BF16 Qwen3.8-27B model. The first start failed with a CUDA out-of-memory error. After I stopped the old engine processes, 103.11 GiB of 121.63 GiB was free.

A baseline run with MTP off took 132.54 seconds for 256 tokens. That is 1.93 tokens per second. With MTP and 1 speculative token, the same run took 35.91 seconds and reached 7.13 tokens per second. Throughput rose 3.7 times. The vLLM log showed mean acceptance lengths of 1.6 to 2.0. Its best prefix cache hit rate was 53.7 percent.

Bonsai-2-27B shows the cost of long context on a local server. My Bonsai log shows one request that ended at 57,893 tokens of context. Prompt processing took about 2,050 seconds for 801 new tokens. Generation of 720 tokens took 792 seconds, an average of 0.91 tokens per second.

Long context is the expensive part. Both local llama.cpp servers cap at 65,536 tokens. The 262,144-token work stays on the remote pair.

Long agent jobs fill the context window with history. Hermes compresses at 75 percent of the window, about 196,608 tokens on a 262,144-token model. The policy keeps the first 3 and last 30 messages and targets 20 percent of the window. If the summary fails, the turn aborts instead of dropping history. Micro-compaction stays off. On the Vast host, a dedicated server on port 18001 handles compression work.

## Network security and enterprise networking

My degree covers network security, enterprise networking and systems support. I completed the 12 modules below at NQF levels 5 and 6. The table lists the code and the work or outcomes for each module.

| Module | Code | Work and skills |
| --- | --- | --- |
| Enterprise Network Management | ITENA2 | I designed a Johannesburg HQ network with 8 subnets from `10.20.0.0/22`. The plan uses VLSM, VLANs, SVIs and WPA3-Enterprise with 802.1X. I built the topology in Cisco Packet Tracer. |
| Advanced Networking | ITNAA2 | Module outcomes cover VLANs, trunks, EtherChannel, Rapid PVST+, IPv4 and IPv6. They also cover static routes, OSPFv2, NAT, NTP, DHCP, DNS, SNMP, syslog, ACLs and WPA3. |
| Computer Network Technologies | ITCTA1 | I designed a secure, scalable network for Cyber Solutions. The design uses firewalls, encryption and access control. I also recommended spine-leaf architecture and covered threat analysis, vulnerability assessment and security training. |
| Computer Network and Security | ITCNA1 | I compared Windows, macOS, Linux and Chrome OS. The work covers NTFS and share permissions, password security, the CIA triad, wireless encryption and mobile device security. |
| Cloud based Technologies | ITCFA1 | I wrote on cloud migration and compared AWS services. The work covers cost, load balancers, VPC design, IAM, EC2 and pricing. |
| Database Systems | ITDSA2 | I built an Oracle SQL schema with tables, sequences, joins, subqueries and a stored procedure. I also built a MongoDB version with aggregation queries. |
| Procedural Programming | ITPPA1 | I wrote a C++ cafeteria ordering program. It has a menu, order totals, a 10 percent discount rule and file output. |
| Linux-based Operating System | ITLSA1 | I compared Ubuntu and Kali Linux for an IT services company. I also worked with GNOME desktop extensions and applets. |
| Introduction to Programming | ITPLA1 | I wrote algorithms for array search, paint pricing, salary budgeting, payroll and a test-mark grading procedure. |
| Introduction to Information Systems | ITISA1 | I proposed an automated invoicing system, reviewed South African e-commerce and studied the Airbnb DataPortal case. |
| AI, Ethics and Privacy | ITAIA1 | I wrote on AI self-awareness, sapient AI, healthcare, weapons and the UN Sustainable Development Goals. |
| Non-Technical Skills for IT Professionals | ITPFA1 | Module outcomes cover professionalism, ethics, etiquette, communication, active listening, teamwork and self-management. |

The module outcomes give me a working set of network skills. VLSM address planning, VLANs and SVIs fall inside that scope. I can configure trunks, EtherChannel, OSPF and eBGP. NAT, DHCP, DNS, NTP, SNMP and syslog are also on the list. On the security side, I work with WPA3-Enterprise, 802.1X, ACLs, firewalls and encryption. The CIA triad frames how I assess security.

### Packet Tracer

For ITENA2, I built the Johannesburg HQ and WAN topology in Cisco Packet Tracer. My submission file is `ITENA2-44 - Packet tracer- Pretoria - EDUV4967072.pkt`. The HQ router has SVIs for VLANs 10, 20, 30, 40, 50, 60, 70 and 99. It also has 3 serial WAN links. eBGP peers span autonomous systems 65001 to 65004. I checked interface state, the routing table and BGP peers. Ping to 10.255.3.1 passed at 100 percent. Traceroute reached 172.16.0.10 in one hop.

Packet Tracer gives me a safe place to test a design before I touch real hardware. I can trace a packet, read a routing table and prove that a VLAN or peer is up.

## Pinned work

| Project | What it does | My part |
| --- | --- | --- |
| [Cyberserious](https://github.com/MattLazarus007/Cyberserious) | POPIA Section 22 breach notification and case management: organisation and regulator apps, signed intake, hash-chained audit log, mTLS, Keycloak OIDC + TOTP, Wazuh and osquery. 202 tests and 12 end-to-end browser flows. | Security stack, code audit and the acceptance sweep. One of five maintainers (Group 1, Eduvos ITNPA3). |
| [OMERA (VILATECH AI)](https://github.com/Vilakazi-Technologies/OMERA) ([live](https://vilatech-ai.vercel.app)) | South African business adviser chat plus form filling that produces a completed PDF. Next.js, Supabase, Clerk, Xavani. | Security headers and route, rate and input limits. Security policy, threat model and incident runbook. Next.js security upgrade. Xavani routing and privacy merges. |

## Game credit

I was a UI/UX design contributor for RAPSTAR: Rapper Simulator by Zonya Games (2022). The credits list my name. The game is listed on [Uptodown](https://rapstar-rapper-simulator.en.uptodown.com/android) for Android (48.6k downloads).

## Education

Bachelor of Science in Information Technology, specialisation in Security and Network Engineering.
Eduvos, 2024 to 2026, NQF Level 7 (SAQA ID 120690).

I completed the 12 modules above at NQF levels 5 and 6. They cover network security, enterprise networking, cloud, databases, programming, Linux and information systems.

## Featured projects

| Project | What it does | Stack |
| --- | --- | --- |
| [Sunset View Venue & Conference](https://sunset-view-rebuild.vercel.app) | Full rebuild of the Tzaneen venue site: seven pages, countdown, FAQ, photo grid and WhatsApp enquiries ([live](https://sunset-view-rebuild.vercel.app)) | Astro, TypeScript, CSS |
| [EduManage (School Management SaaS)](https://school-management-demo.vercel.app) | Multi-tenant school platform with super-admin, admin, teacher, student and parent portals. Classes, assignments, fees and reporting ([live demo](https://school-management-demo.vercel.app)) | Next.js, TypeScript, Supabase, Tailwind CSS |
| [Secure Web-Based Voting App](https://github.com/georgem66/Secure-Web-Based-Voting-App) | Encrypted ballots (AES-256-GCM), hash-chained audit ledger, TOTP two-factor login and an admin dashboard | Express, PostgreSQL, React, MUI, Docker |
| [Threat Intelligence Visualizer](https://github.com/georgem66/Threat-Intelligence-Visualizer) | Dashboard for exploring threat records: charts, Leaflet map, filters and time-series analytics | Express, TypeScript, PostgreSQL, React, Chart.js |
| [Network Incident Response Drill](https://github.com/georgem66/Network-Incident-Response-Drill) | Training platform where students work through incident scenarios step by step and compete on a leaderboard | Express, PostgreSQL, MongoDB, React, Socket.IO |
| [IoT Deployment Management System](https://github.com/georgem66/IoT-Deployment-Management-System) | Registers devices, collects telemetry and manages security alerts across a fleet | NestJS, Prisma, PostgreSQL, Redis, React, Python |
| [Habit Tracker](https://github.com/georgem66/Habit-Tracker) | Flutter habit app with streaks, points, quotes and a demo premium plan | Flutter, Dart, Firebase Auth, Firestore |
| [TUT Colour Fun Run 2026](https://github.com/georgem66/dreameamcfr) | Event website with countdown, blog, HLS podcast player and registration ([live](https://dreameamcfr.vercel.app)) | Next.js, React, TypeScript, Tailwind CSS |

## Tech I work with

- **Frontend:** React, TypeScript, Next.js, Vite, Tailwind CSS, Material UI, Flutter
- **Backend:** Node.js, Express, NestJS, TypeScript, PostgreSQL, MongoDB, Redis, Prisma, Sequelize, Supabase
- **Security:** JWT auth, TOTP MFA, AES-256-GCM encryption, mTLS, OIDC / SSO, hash-chained audit logs, rate limiting
- **Networking:** Cisco Packet Tracer, VLSM, VLANs, SVIs, OSPF, BGP, NAT, DHCP, DNS, WPA3-Enterprise, 802.1X
- **Cloud & data:** AWS (VPC, IAM, EC2), Oracle SQL, MongoDB
- **AI tooling:** llama.cpp, vLLM, Ollama, LM Studio, Xavani Agent, Hermes Agent
- **Tooling:** Docker Compose, GitHub Actions, ESLint, Jest / Node test runner, Playwright, Linux (Ubuntu, Kali)

## How I work

- Each project has a README that states what works and what does not.
- Tests and CI run on every push.
- Network designs get a Packet Tracer build before I claim they work.
- Demo credentials and dev defaults are marked as local-only.
- Evidence over claims: passing tests, acceptance sweeps and visible proof.

## Contact

- **Email:** [brotherandile22@gmail.com](mailto:brotherandile22@gmail.com)
- **GitHub:** [@georgem66](https://github.com/georgem66)
- **Website:** [georgem66.github.io/georgem66](https://georgem66.github.io/georgem66/)

Open an issue or send an email.
