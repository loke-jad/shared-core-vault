---
id: "manual-sysadmin"
title: "Manual sysadmin"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "sysadmin.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual sysadmin

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Configuration method  `sysadmin.method`

Read every requirement and turn each into one directive or rule. Keep directives in the right block or context. Validate syntax with the service's own checker before restarting (for example nginx -t, haproxy -c, sshd -t, systemd-analyze verify).

*Tags:* config, validate, syntax, requirements · *Source basis:* general method

## Idiom

### Web servers and proxies  `sysadmin.web`

Typical hardening: redirect plain HTTP to HTTPS, allow only modern TLS versions, set security headers, limit body size, configure upstreams with health checks, and forward client information with headers such as X-Forwarded-For and X-Forwarded-Proto.

*Tags:* nginx, proxy, tls, headers, upstream · *Source basis:* nginx and HAProxy docs

### systemd units  `sysadmin.services`

A unit file has [Unit], [Service] and [Install] sections. Service needs ExecStart with an absolute path; Restart=on-failure and RestartSec control restarts; User= drops privileges. Timers use [Timer] with OnCalendar. Enable with systemctl enable --now.

*Tags:* systemd, unit, execstart, timer, restart · *Source basis:* man 5 systemd.service

### cron and log rotation  `sysadmin.schedule`

crontab fields: minute hour day-of-month month day-of-week. logrotate blocks list files, then directives such as daily/weekly, rotate N, compress, missingok, notifempty, create mode owner group, and postrotate/endscript.

*Tags:* cron, logrotate, schedule, rotate · *Source basis:* man 5 crontab, man 8 logrotate

### Firewall rules  `sysadmin.firewall`

Rules are evaluated in order; put specific allow or deny rules before general ones. Default policy is usually drop. Allow established and related traffic, loopback, and only required ports. Keep a management access rule so you do not lock yourself out.

*Tags:* firewall, iptables, order, policy · *Source basis:* iptables docs

### Container images  `sysadmin.containers`

Use small pinned base images, multi-stage builds to leave compilers out of the final image, COPY dependency files before source for caching, run as a non-root USER, and add a HEALTHCHECK where useful.

*Tags:* docker, dockerfile, multistage, user · *Source basis:* Dockerfile reference

### Log triage  `sysadmin.logs`

Parse logs with field-aware tools; count events per key with sort | uniq -c or associative arrays; filter by time window and status codes. Output must follow the requested format exactly, e.g. valid JSON with quoted keys.

*Tags:* logs, triage, count, json · *Source basis:* general idiom

## Checklist

### Checklist  `sysadmin.checklist`

Match the exact file format requested, include every requirement, validate with the native checker, and avoid invented directives.

*Tags:* checklist, format · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Checker reports a missing requirement | Which requirement in the task has no matching directive? | Add the missing directive in the correct block and rerun the checker | `sysadmin.method` |
| Proxy works but client scheme or address is lost | Are forwarding headers set on the proxy? | Add the forwarding headers the backend expects | `sysadmin.web` |
| Unit fails to start | Is ExecStart an absolute path and are sections named correctly? | Fix the path or section, run systemctl daemon-reload, then check journalctl -u name | `sysadmin.services` |
| Schedule runs at the wrong time | Are the five cron fields in the right order? | Rewrite the fields minute to day-of-week and test with a cron parser | `sysadmin.schedule` |
| A rule never matches | Is an earlier, broader rule matching first? | Reorder so specific rules come before general ones | `sysadmin.firewall` |
| Verifier says output is not valid JSON | Are all keys and string values in double quotes, with no trailing commas? | Emit JSON with a serializer such as jq -n or python -m json.tool | `sysadmin.logs` |
