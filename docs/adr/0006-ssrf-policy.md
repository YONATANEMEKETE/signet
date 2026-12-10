# Endpoint URLs are untrusted; SSRF is blocked per Attempt

An Endpoint URL is supplied by a Workspace and fetched by Signet, so it is an SSRF primitive. Signet accepts only `http` and `https` URLs on the scheme's default port (80 or 443), rejects credentials in the URL, IP-literal hosts, and any other port. At registration and before every Attempt, Signet resolves the hostname and rejects the Endpoint if any resolved address is private, loopback, link-local, multicast, reserved, unspecified, CGNAT, or a cloud metadata address, for IPv4 and IPv6. Signet pins a validated address for the connection, sends the original hostname in the Host header and TLS SNI, and does not follow redirects. A blocked target is a permanent Delivery failure and is recorded on the Attempt.

`ALLOW_PRIVATE_ENDPOINTS=true` is a test-only escape hatch. Production never sets it.

**Considered Options**: resolve once at registration (defeated by DNS rebinding); follow redirects and validate every hop (more code and more failure modes); allow arbitrary ports (unnecessary attack surface); a separate egress proxy (a second service and a new failure domain).

**Consequences**: Receivers must use public DNS and the standard port for their scheme. A Receiver behind a private network needs a public ingress. DNS is resolved on every Attempt, adding latency but closing rebinding. Redirects are not followed, so a 3xx is a permanent failure. Tests must cover the metadata address, a private IPv4 and IPv6 address, a DNS-rebinding hostname, a redirect, and a URL with credentials.
