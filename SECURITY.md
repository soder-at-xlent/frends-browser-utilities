# Security Policy

At QConn.io, security is paramount when augmenting enterprise platforms like Frends iPaaS. 

## 100% Client-Side Architecture
We adhere to a strict Zero-Egress rule for all Frends environment augmentations. 
- **NO telemetry data** is collected.
- **NO filter parameters** are submitted to analytics servers.
- **NO API keys, tokens, or session IDs** ever leave the browser context via this extension.
- **NO cross-site tracking** mechanisms or external scripts are injected into Frends pages.

## Supported Versions
Our extensions always strictly use the **Manifest V3** framework requirements supported by Chrome and Firefox. 
- Service Workers replace persistent background scripts, releasing memory when idle.
- Out-of-bounds remote-code execution (eval) is inherently unsupported.
- Cross-origin fetches are strictly bounded, and explicitly omitted entirely from this implementation.

## Vulnerability Reporting
If you discover any security-related flaw that violates the principles listed above, or exposes sensitive Enterprise configuration data, please immediately escalate the issue internally or submit a detailed disclosure to QConn.io.
