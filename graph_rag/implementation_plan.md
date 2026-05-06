# Fix LLM JSON Extraction Errors

## Goal Description

The extractor currently fails when the LLM returns malformed or incomplete JSON, causing a `ValueError` and logging an error. We need to make the JSON extraction more robust to handle various response formats and avoid crashes.

## User Review Required

> [!IMPORTANT]
> No breaking API changes are introduced. The changes are internal to the extractor.
>
> Please confirm if additional logging or fallback behavior is desired.

## Proposed Changes

---
### [MODIFY] extractor.py

- Update `_extract_json_text` to use a more tolerant extraction strategy:
  - First try the existing fenced‑code regex.
  - If that fails, attempt to locate the first `{` and the matching closing `}` using a stack‑based approach to capture a balanced JSON object.
  - If still unsuccessful, fall back to returning the substring between the first `{` and the last `}` (as before) but with a warning.
- Add detailed logging for each extraction attempt.
- Ensure that any trailing characters after the JSON object are stripped before parsing.

---
## Open Questions

- Should we add a configurable maximum size for the extracted JSON to avoid extremely large payloads?
- Do you want the extractor to return an empty graph instead of raising an exception when parsing fails?

## Verification Plan

- Run unit tests on `Extractor._extract_json_text` with various LLM response examples (valid JSON, fenced code, extra text, incomplete JSON).
- Execute a sample extraction using a mock LLM that returns malformed JSON and verify that the method returns a sanitized graph or logs a warning without raising.
- Check that existing functionality (valid JSON extraction) remains unchanged.
