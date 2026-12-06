# D20261206 - Model provider for the drafting pipeline

Date: 06/12/2026. Decided by the owner in chat.

1. **Provider: Anthropic** (adapter `provider_access/anthropic_http.py`, model on the approved list: `claude-sonnet-5-5`). The other two adapters stay off.
2. **What this does not change.** Every call goes through the provider gateway and the egress gate. Until a zero-data-retention contract is on file, only approved class A material may leave the machine (28 files at the time of writing). Class B, C and unclassified text stays blocked.
3. **Still to do before a real call** (owner): put the API key in the environment variable `ANTHROPIC_API_KEY` on the machine that runs the pipeline (never in a file in the repository, never in chat); then set `enabled` to `true` for `anthropic` in `qbd_core/modules/provider_access/config/providers.json`. Until then the provider stays off and the pipeline refuses to call it.
4. Whether a zero-data-retention contract exists or is wanted is not decided here.
