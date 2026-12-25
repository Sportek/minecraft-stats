# Pilot run

One-off run to judge the new playbook. Follow [`PLAYBOOK.md`](PLAYBOOK.md) exactly, including
testing, images and the review by a second agent (launch that subagent). Do not commit or push.

- **Topic** (skip step 2 and the duplicate rule for this one): rewrite the published guide
  `how-to-make-a-minecraft-server-a-2026-beginner-guide`
  (`GET {MCSTATS_API_URL}/posts/how-to-make-a-minecraft-server-a-2026-beginner-guide`) as a **new
  draft**, so both can be compared.
- Actually run the server setup it describes and write from what happened. The owner approved
  `eula=true` for the local throwaway test server (2026-12-25).
- Do not edit, unpublish or delete the existing post, and publish nothing.
- Write the final report in French: draft id, images, what was tested, the reviewer's findings,
  whether KubotCloud worked, how long the run took.
