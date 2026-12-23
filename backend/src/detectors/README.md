# Detection module

Detectors should be pure functions where possible: accept normalized events and configuration, then return structured findings. Keep provider-specific API parsing outside this folder. Add a unit test for every new detector and avoid including raw secrets or full sensitive values in findings.
