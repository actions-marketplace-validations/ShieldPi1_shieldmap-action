# ShieldMap dependency check

Runs the check behind <https://www.shieldpi.io/map/check> as a step of a CI job. It reads
the lockfiles and SBOMs in the checkout and fails the job when one names an AI or agent
package that ShieldMap lists as malicious or as affected by a published advisory.

ShieldMap covers AI and agent packages, malicious lookalikes of them, AI editor
extensions their stores removed or flagged, and Hugging Face repositories whose weight
files the Hub's scanners report. It is not a scanner for the whole dependency tree: a
package ShieldMap does not track is read and passed over.

```yaml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
- name: ShieldMap dependency check
  uses: ShieldPi1/shieldmap-action@<full commit SHA>
  with:
    fail-severity: high
```

Pin the action, and every other action in the job, by full commit SHA, not by a branch
or tag that can move. The action runs
from this repository, not from the checkout under test, so a pull request cannot change
the check that judges it. A pull request can still edit the workflow file itself;
guarding that is the repository's job (branch protection, code owners).

The step runs on the Node 24 the Actions runner ships for JavaScript actions, and
installs nothing.

## What leaves the runner

One request: a download of ShieldMap's public lists from
`https://www.shieldpi.io/map/data/check/v1.json`. It carries no API key and nothing about
the repository. The files are read and matched on the runner.

## What it reads

With `files` empty it checks every file under `path` named `package-lock.json`,
`npm-shrinkwrap.json`, `yarn.lock`, `pnpm-lock.yaml`, `requirements*.txt`,
`*-requirements.txt` and the same names ending `.lock` (and `*.txt` in a `requirements`
folder), `poetry.lock`, `uv.lock`, `pdm.lock`, `Pipfile.lock`, `Cargo.lock`,
`go.mod`, `Gemfile.lock`, `composer.lock`, `packages.lock.json`, `*.lockfile` (Gradle),
`bom.json`, `sbom.json`, `*.cdx.json` and `*.spdx.json` (CycloneDX and SPDX JSON, including
an ML-BOM whose components are `pkg:huggingface` models). It does not look inside `.git`,
`node_modules`, `vendor` or a virtual environment. More than 200 files stops the check:
name the ones to check in `files`.

A lockfile's name picks how it is read, whatever else the file holds. A requirements file's
`-r` and `-c` lines are followed, as pip follows them, to files inside the workspace. A
link is followed where it leads to a place inside the workspace. Files are read as UTF-8,
or as UTF-16 where they open with its byte-order mark.

A file the check finds and cannot read is listed as not read, and the run then does not
pass (exit 2): a file that is not text or not valid JSON, a file over 50 MB, a lockfile
that is a link leading out of the workspace or nowhere, a file a requirements file
includes that is missing, outside the workspace or at a web address, an SBOM none of
whose entries has a package URL, and a `pnpm-lock.yaml` whose packages are written on
one line. The files of one run are held to 200 MB together; past that the rest are listed
as not read.

A manifest of version ranges (`package.json`, `pyproject.toml`, `Cargo.toml`,
`composer.json`) says nothing about what is installed, so the check reads the lockfile
beside it. Some things are skipped with a warning and do not fail the job: lines of a
`requirements.txt` not pinned to one version, modules a `go.mod` replaces with a folder
on disk, and libraries in a CycloneDX SBOM that have no package URL.

## What it does not do

It matches the names and versions the files give. It does not check that a lockfile is
the one the package manager would write: an entry whose download address belongs to a
different package than its name says is read by its name. Lockfiles are read in the
layout their tools write, with the variations of spacing and quoting their formats
allow; it is not a full TOML or YAML parser. It is a check on what a repository
declares, not a defence against someone who can change the workflow or the action.

## Inputs

| Input | Default | Meaning |
| --- | --- | --- |
| `path` | `.` | Folder to search, or one file to check |
| `files` | | Files to check, one per line, as paths from `path` |
| `fail-severity` | `high` | Lowest severity that fails the check: `critical`, `high`, `medium`, `low` |
| `output` | | File inside the workspace to write the result to as JSON |
| `data-url` | the address above | Where the lists are downloaded from; an `https` address |

## What fails the job

A release ShieldMap lists as malicious is critical: a lookalike reported malicious in every
version, a release a malware report names, a release a supply-chain campaign published,
and an editor extension its store removed as malware. A release inside an advisory's
published range takes the severity of the worst advisory affecting it. An extension a
store flagged short of malware, and a model repository the Hub's scanners report, are
high, or critical when the scanners' verdict is unsafe.

A version that cannot be compared with an advisory's range is reported as a warning and
never fails the job.

## Result

Each result is an annotation on the file and line that names the package, with what to
do about it. The job summary lists the first hundred, with a link to the ShieldMap page
of each package, advisory and campaign that has one. GitHub limits how many annotations
it shows for one step; the step's log has every result.

The step sets the outputs `passed`, `read`, `affected` and `malicious`. A run that stops
before it checks anything (no lockfile, a wrong input, lists that did not load) sets only
`passed`, to `false`.

Exit 0 means every file was read and nothing reached `fail-severity`. Exit 1 means a
result reached it. Exit 2 means the check did not run in full: no lockfile was found, a
file could not be read, an input was wrong, or the lists did not load. A step that exits
2 has not passed. Where a run has both a failing result and a file it could not read, it
exits 1.

## The pinned copy and the lists

`dist/index.cjs` is the whole check, one readable file with no dependencies. It is built
from the same code that runs <https://www.shieldpi.io/map/check> in the browser, so a
result reads the same in both. The lists are downloaded on each run, so a pinned copy of
the action still matches against the day's data. The address serves one schema,
`shieldpi.map-check/1`: its keys, the columns of its rows and the way a version range is
written do not change, and a change to any of them gets a new address. A copy of the
action that is served another schema, or a file missing one of the lists it checks
against, stops with exit 2.

## Reporting a problem

Report a security problem with the action to the contact in
<https://www.shieldpi.io/.well-known/security.txt>. A wrong entry in ShieldMap's lists can
be reported to the correction contact ShieldMap's pages name.

## Licence

The action is licensed under the Apache License 2.0 (see `LICENSE`). The lists it
downloads are not part of this repository; their sources and licences are listed on
<https://www.shieldpi.io/map/check>.
