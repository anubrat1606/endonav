# models/

Checkpoints live here but are gitignored (see root `.gitignore`) — they're large binaries and derived from a CC BY-NC 4.0 dataset, so they inherit its non-commercial restriction and shouldn't be committed regardless.

**Every checkpoint produced must be documented here** once one exists: filename, exact training command, `training/config.yaml` snapshot (or commit hash it was trained from), dataset split used, and date. This is what makes results reproducible — an undocumented checkpoint is functionally lost. See docs/ARCHITECTURE.md "Reproducibility."
