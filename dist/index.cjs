// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
		key = keys[i];
		if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
			get: ((k) => from[k]).bind(null, key),
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
let node_fs = require("node:fs");
let node_path = require("node:path");
node_path = __toESM(node_path);
// src/lib/shieldmap-versions.ts
var PRE_RELEASES = {
	a: 0,
	alpha: 0,
	b: 1,
	beta: 1,
	c: 2,
	rc: 2,
	pre: 2,
	preview: 2
};
var PEP440 = /^v?(\d+(?:\.\d+)*)(?:[-_.]?(alpha|beta|preview|pre|rc|a|b|c)[-_.]?(\d*))?(?:-(\d+)|[-_.]?(post|rev|r)[-_.]?(\d*))?(?:[-_.]?(dev)[-_.]?(\d*))?(?:\+[a-z0-9]+(?:[-_.][a-z0-9]+)*)?$/;
/**
* PEP 440's order for a PyPI version, in versionKey's shape: 2.0.0-beta.25 is 2.0.0b25, and a dev release sorts
* before the release it leads to (2.0.0b25.dev3 before 2.0.0b25, 1.0.dev1 before 1.0a1), as in the shieldpi CLI.
*/
function pep440Key(text) {
	const match = PEP440.exec(text.trim().toLowerCase());
	if (!match) return null;
	const [, digits, pre, preN, postBare, post, postN, dev, devN] = match;
	const release = digits.split(".").map(Number);
	while (release.length > 1 && release[release.length - 1] === 0) release.pop();
	if (postBare === "0" && !pre && !dev) return {
		release,
		stage: 0,
		tail: [-2]
	};
	const postNumber = postBare !== void 0 || post ? Number(postBare ?? (postN || 0)) : null;
	const devParts = dev ? [0, Number(devN || 0)] : [1, 0];
	if (pre || dev && postNumber === null) return {
		release,
		stage: 0,
		tail: [
			pre ? PRE_RELEASES[pre] : -1,
			Number(preN || 0),
			postNumber ?? -1,
			...devParts
		]
	};
	return postNumber !== null ? {
		release,
		stage: 2,
		tail: [postNumber, ...devParts]
	} : {
		release,
		stage: 1,
		tail: []
	};
}
/**
* A sort key for npm and PyPI version strings, the same rules as the shieldpi CLI's version_key: 1.2 equals
* 1.2.0, a pre-release (1.2.0-beta.1, 1.2.0rc1) sorts before its release and a post-release after. A PyPI version
* (`pypi`) is read as PEP 440 orders it.
*/
function versionKey(text, pypi = false) {
	const pep = pypi ? pep440Key(text) : null;
	if (pep) return pep;
	const match = /^v?(\d+(?:\.\d+)*)(.*)$/i.exec(text.trim());
	if (!match) return null;
	const release = match[1].split(".").map(Number);
	while (release.length > 1 && release[release.length - 1] === 0) release.pop();
	const rest = match[2].split("+", 1)[0].replace(/^[.\-_]+/, "").toLowerCase();
	return {
		release,
		stage: !rest ? 1 : /^(?:post|rev|r)\d/.test(rest) || rest === "post" ? 2 : 0,
		tail: (rest.match(/\d+|[a-z]+/g) ?? []).map((part) => /^\d+$/.test(part) ? Number(part) : part)
	};
}
function compareParts(a, b) {
	for (let i = 0; i < Math.min(a.length, b.length); i++) {
		const [x, y] = [a[i], b[i]];
		if (typeof x !== typeof y) return typeof x === "number" ? -1 : 1;
		if (x !== y) return x < y ? -1 : 1;
	}
	return a.length - b.length;
}
function compareVersions(a, b) {
	return compareParts(a.release, b.release) || a.stage - b.stage || compareParts(a.tail, b.tail);
}
/** Whether `version` is inside a range such as '>= 1.0.0, < 1.2.3'; null if either cannot be read. */
function affected(version, ranges, pypi = false) {
	const have = versionKey(version, pypi);
	if (!have) return null;
	for (const part of ranges.split(",").map((p) => p.trim()).filter(Boolean)) {
		const match = /^(<=|>=|<|>|==|=)?\s*(\S+)$/.exec(part);
		const bound = match ? versionKey(match[2], pypi) : null;
		if (!match || !bound) return null;
		const order = compareVersions(have, bound);
		if (!{
			"<": order < 0,
			"<=": order <= 0,
			">": order > 0,
			">=": order >= 0,
			"=": order === 0,
			"==": order === 0
		}[match[1] ?? "="]) return false;
	}
	return true;
}
// src/lib/site-metadata.ts
var SITE_URL = "https://www.shieldpi.io";
/** A page's absolute URL. The home page is the bare origin, as the sitemap lists it. */
var siteUrl = (path) => path === "/" ? SITE_URL : `${SITE_URL}${path}`;
siteUrl("/og-image.png");
`${SITE_URL}`, siteUrl("/logo.png");
/** Distinct names as a short list: "n8n", "litellm and vllm", "a, b and c", or "litellm, vllm and 3 more". */
function nameList(names, shown = 2) {
	const distinct = Array.from(new Set(names));
	const listed = distinct.length <= shown ? distinct : [...distinct.slice(0, shown), `${distinct.length - shown} more`];
	return listed.length > 1 ? `${listed.slice(0, -1).join(", ")} and ${listed[listed.length - 1]}` : listed.join("");
}
// src/lib/shieldmap-malware.ts
var EVERY_VERSION = /^>=?\s*0(?:\.0)*$/;
var LATER = " and later";
var TO = " to ";
function named(range) {
	const exact = /^==?\s*(\S+)$/.exec(range);
	if (exact) return exact[1];
	const from = /^>=\s*(\S+)$/.exec(range);
	return from ? `${from[1]}${LATER}` : range;
}
function byVersion(a, b) {
	const [x, y] = [versionKey(a.split(TO)[0]), versionKey(b.split(TO)[0])];
	return x && y ? compareVersions(x, y) : a.localeCompare(b);
}
/** The scope of the malware reports whose affected ranges for one package are `ranges`. */
function malwareScope(ranges) {
	const trimmed = ranges.map((range) => range.trim());
	if (trimmed.some((range) => EVERY_VERSION.test(range))) return {
		all: true,
		versions: []
	};
	return {
		all: false,
		versions: [...new Set(trimmed.map(named))].sort(byVersion)
	};
}
/**
* The releases a closed affected range names, or null when the range has no end: "= 2.4.6" names "2.4.6",
* ">= 1.82.7, <= 1.82.8" names "1.82.7 to 1.82.8" and "> 1.0, < 1.4" is kept as written; "<= 2.4.6" and ">= 10.0.1"
* are open.
*/
function closedRange(range) {
	const exact = /^==?\s*(\S+)$/.exec(range.trim());
	if (exact) return exact[1];
	const [lower, upper, ...rest] = range.split(",").map((part) => /^(>=?|<=?)\s*(\S+)$/.exec(part.trim()));
	if (rest.length || !lower || !upper || !lower[1].startsWith(">") || !upper[1].startsWith("<")) return null;
	return lower[1] === ">=" && upper[1] === "<=" ? `${lower[2]}${TO}${upper[2]}` : range.trim();
}
/** Releases once each, in version order, leaving out one that a listed "1.82.7 to 1.82.8" already covers. */
function inVersionOrder(versions) {
	const spans = versions.flatMap((v) => {
		const [first, last] = v.split(TO).map((part) => versionKey(part));
		return v.includes(TO) && first && last ? [[first, last]] : [];
	});
	const covered = (v) => {
		const key = /\s/.test(v) ? null : versionKey(v);
		return key !== null && spans.some(([first, last]) => compareVersions(key, first) >= 0 && compareVersions(key, last) <= 0);
	};
	return [...new Set(versions)].filter((v) => !covered(v)).sort(byVersion);
}
var oneRelease = (versions) => versions.length === 1 && !versions[0].endsWith(LATER) && !versions[0].includes(TO) && !/^[<>]/.test(versions[0]);
/**
* "version 1.42.1", "versions 1.82.7, 1.82.8 and 1.107.0", "versions 10.0.1 and later"; past `shown`, "and 25 more".
* Never "and 1 more": that version is listed instead.
*/
function versionsLabel(versions, shown = Infinity) {
	const count = new Set(versions).size;
	return `${oneRelease(versions) ? "version" : "versions"} ${nameList(versions, count <= shown + 1 ? count : shown)}`;
}
/**
* The named releases an upgrade to `fix` "or later" reaches: those at or after it, every "and later", a "1.82.7 to
* 1.82.8" that ends at or after it and anything unreadable. litellm's fix 1.104.0rc2 reaches its malicious 1.107.0,
* not 1.82.7.
*/
function releasesFrom(fix, versions) {
	return versions.filter((v) => {
		const last = v.split(TO).pop();
		return v.endsWith(LATER) || !versionKey(last) || !versionKey(fix) || byVersion(last, fix) >= 0;
	});
}
/** What an "X or later" upgrade adds when it reaches such releases: "Skip version 1.107.0: it is reported as malicious." */
function skipNotice(versions, name) {
	if (!versions.length) return "";
	return `Skip ${name ? `${name} ` : ""}${versionsLabel(versions)}: ${oneRelease(versions) ? "it is" : "they are"} reported as malicious.`;
}
// src/lib/shieldmap-labels.ts
var ECOSYSTEM_LABEL = {
	npm: "npm",
	pypi: "PyPI",
	app: "App",
	go: "Go",
	maven: "Maven",
	rust: "crates.io",
	nuget: "NuGet",
	rubygems: "RubyGems",
	composer: "Packagist",
	swift: "Swift",
	vscode: "VS Code Marketplace",
	openvsx: "Open VSX",
	clawhub: "ClawHub"
};
var registryOf = (key) => ECOSYSTEM_LABEL[key.slice(0, key.indexOf(":"))] ?? "";
function splitKey(key) {
	const at = key.indexOf(":");
	return [key.slice(0, at), key.slice(at + 1)];
}
function packageHref(key) {
	const [ecosystem, name] = splitKey(key);
	return `/map/package/${ecosystem}/${name}`;
}
// src/lib/shieldmap-registry.ts
/**
* How a package's record lists `version`: as one its registry does not serve, one it has yanked, or one named since
* the registry was last read, which nobody has looked for; null otherwise.
*/
function fixState(record, version) {
	if (!version || !record) return null;
	if (record.unpublished?.includes(version)) return "unpublished";
	if (record.yanked?.includes(version)) return "yanked";
	return record.unchecked?.includes(version) ? "unchecked" : null;
}
/**
* Whether a package's record lists `version` as one its registry does not serve, has yanked, or was never asked
* about: no page or check names it as the release to move to. Without a record nothing is known.
*/
var notServed = (record, version) => fixState(record, version) !== null;
/**
* What a registry does with fixed versions an advisory names, in one clause: "npm does not serve the fixed version
* these advisories name (3.2.2)", "PyPI has yanked the fixed version … (5.10.0)", or both. `named` is what names them.
*/
function missingFixesClause(registry, named, fixes, yanked = [], unchecked = []) {
	const version = (n) => n === 1 ? "version" : "versions";
	const known = !fixes.length && !yanked.length ? "" : !yanked.length ? `${registry} does not serve the fixed ${version(fixes.length)} ${named} (${fixes.join(", ")})` : !fixes.length ? `${registry} has yanked the fixed ${version(yanked.length)} ${named} (${yanked.join(", ")})` : `${registry} does not serve the fixed ${version(fixes.length)} ${named} (${fixes.join(", ")}) and has yanked ${yanked.length === 1 ? "another" : "others"} (${yanked.join(", ")})`;
	if (!unchecked.length) return known;
	if (!known) return `ShieldMap has not checked whether ${registry} serves the fixed ${version(unchecked.length)} ${named} (${unchecked.join(", ")})`;
	return `${known}, and ShieldMap has not checked whether it serves ${unchecked.length === 1 ? "another" : "others"} (${unchecked.join(", ")})`;
}
/** After npm's newest release, the release published last where that is another: " (its latest tag; 1.4.9 was published last)". */
var uploadedClause = (uploaded) => uploaded ? ` (its latest tag; ${uploaded} was published last)` : "";
/** The lockfile check's sentence on the packages in a result whose advisories ShieldMap reads by release line, as RELEASE_LINES_NOTE says on their pages. */
var releaseLinesCheckNote = (names) => `ShieldMap matches the advisories of ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`} by release line, using the registry's release dates and the fixes ${names.length === 1 ? "the project" : "each project"} backported: a later line with no fix of its own counts as patched when its first release came after the fix below it. The package page shows the ranges as the advisories list them.`;
// src/lib/shieldmap-mitigations.ts
/** Embedded malicious code: the CWE whose advisories the map says were "published with malicious code". */
var MALICIOUS_CODE = "CWE-506";
/**
* The releases an advisory names as compromised, when that is all it says about a package (`rows`, its ranges for
* that package): embedded malicious code (CWE-506) that is not a malware report, which has a path of its own, no
* range with a fix, and every range closed. pytorch-lightning GHSA-w37p-236h-pfx3 names 2.6.2 and 2.6.3, litellm
* GHSA-5mg7-485q-xm76 "1.82.7 to 1.82.8". Leaving them is the fix. Any other advisory gets null and keeps "No fix
* yet": flowise GHSA-v5w9-prxf-w882 names "= 3.0.1" for missing authentication and says nothing of other releases,
* and a trojan horse (CWE-507) or hidden functionality (CWE-912) is not said to be "published with malicious code".
*/
function namedReleases(advisory, rows) {
	if (advisory.malware || !advisory.cwe.includes("CWE-506") || !rows.length || rows.some((r) => r.fixed)) return null;
	const releases = rows.map((r) => closedRange(r.vulnerable));
	return releases.every((r) => r !== null) ? inVersionOrder(releases) : null;
}
var own = (rows, row) => rows.filter((r) => r.id === row.id);
/**
* The advisories that report `version` as a release published with malicious code: a malware report whose range holds
* it, or an advisory that names it as a compromised release. The lockfile check calls a pinned version malicious when
* either does.
*/
function reportedAsMalicious(version, rows, pypi = false) {
	const reports = rows.filter((r) => affected(version, r.vulnerable, pypi) === true && (r.malware || namedReleases(r, own(rows, r))));
	return [...new Set(reports.map((r) => r.id))];
}
/**
* The releases to keep off for a package: those its malware reports name, unless one covers every version, and its
* named releases. Whatever an "X or later" upgrade reaches of them is to be skipped.
*/
function releasesToAvoid(rows) {
	const reported = malwareScope(rows.filter((r) => r.malware).map((r) => r.vulnerable));
	const named = rows.filter((r, i) => rows.findIndex((other) => other.id === r.id) === i).flatMap((r) => namedReleases(r, own(rows, r)) ?? []);
	return inVersionOrder([...reported.all ? [] : reported.versions, ...named]);
}
// src/lib/shieldmap-check.ts
/** A row as the fields the map's fix rules read (shieldmap-mitigations); of its CWE IDs the row carries only CWE-506. */
var indexAdvisory = ([id, , , , fixed, , malware, vulnerable, maliciousCode]) => ({
	id,
	fixed,
	vulnerable,
	malware: malware === 1,
	cwe: maliciousCode === 1 ? [MALICIOUS_CODE] : []
});
var FORMATS = [
	"CycloneDX or SPDX JSON",
	"package-lock.json",
	"yarn.lock",
	"pnpm-lock.yaml",
	"requirements.txt",
	"poetry.lock",
	"uv.lock",
	"Pipfile.lock",
	"Cargo.lock",
	"go.mod",
	"Gemfile.lock",
	"composer.lock",
	"packages.lock.json",
	"gradle.lockfile",
	"VS Code or Cursor extensions.json",
	"code --list-extensions --show-versions",
	"CycloneDX ML-BOM with pkg:huggingface"
];
var isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var str = (value) => typeof value === "string" ? value : "";
var lines = (source) => source.split(/\r?\n/);
var pipLines = (source) => source.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/);
var plural = (count, one, many) => count === 1 ? one : many;
/** The name a package is looked up by: lower case, and PyPI names normalised the way pip does. */
function lookupKey(ecosystem, name) {
	const lower = name.trim().toLowerCase();
	return `${ecosystem}:${ecosystem === "pypi" ? lower.replace(/[-_.]+/g, "-") : lower}`;
}
var PURL_TYPES = {
	npm: "npm",
	pypi: "pypi",
	golang: "go",
	maven: "maven",
	cargo: "rust",
	nuget: "nuget",
	gem: "rubygems",
	composer: "composer",
	huggingface: "huggingface"
};
/** A package URL such as pkg:npm/%40scope/name@1.2.3; null for types ShieldMap has no advisories for. */
function fromPurl(purl) {
	const match = /^pkg:([a-z0-9.+-]+)\/([^@?#]+)@([^?#]+)/i.exec(purl.trim());
	const ecosystem = match && PURL_TYPES[match[1].toLowerCase()];
	if (!match || !ecosystem) return null;
	try {
		return {
			ecosystem,
			name: match[2].split("/").map(decodeURIComponent).join(ecosystem === "maven" ? ":" : "/"),
			version: decodeURIComponent(match[3])
		};
	} catch {
		return null;
	}
}
var NO_PURLS = {
	format: "SBOM",
	dependencies: [],
	unread: true,
	note: "No entry in this SBOM has a package URL (purl), which is what the check matches on."
};
function cyclonedx(bom) {
	const found = [];
	let entries = 0, located = 0, unnamed = 0;
	const walk = (components) => {
		if (!Array.isArray(components)) return;
		for (const component of components.filter(isObject)) {
			entries++;
			const purl = str(component.purl);
			if (purl) located++;
			else if (["library", "framework"].includes(str(component.type))) unnamed++;
			const dependency = fromPurl(purl);
			if (dependency) found.push(dependency);
			walk(component.components);
		}
	};
	walk(bom.components);
	if (entries && !located) return {
		...NO_PURLS,
		format: "CycloneDX SBOM"
	};
	return {
		format: "CycloneDX SBOM",
		dependencies: found,
		note: unnamed ? `${unnamed} ${plural(unnamed, "library has", "libraries have")} no package URL (purl) and ${plural(unnamed, "was", "were")} skipped.` : void 0
	};
}
function spdx(document) {
	const packages = Array.isArray(document.packages) ? document.packages.filter(isObject) : [];
	const purls = packages.flatMap((p) => (Array.isArray(p.externalRefs) ? p.externalRefs.filter(isObject) : []).filter((ref) => str(ref.referenceType).toLowerCase() === "purl").map((ref) => str(ref.referenceLocator)));
	if (packages.length && !purls.length) return {
		...NO_PURLS,
		format: "SPDX SBOM"
	};
	return {
		format: "SPDX SBOM",
		dependencies: purls.flatMap((purl) => fromPurl(purl) ?? [])
	};
}
function packageLock(lock) {
	const found = [];
	if (isObject(lock.packages)) for (const [path, entry] of Object.entries(lock.packages)) {
		const at = path.lastIndexOf("node_modules/");
		if (at < 0 || !isObject(entry) || entry.link) continue;
		const folder = path.slice(at + 13);
		for (const name of /* @__PURE__ */ new Set([str(entry.name) || folder, folder])) found.push({
			ecosystem: "npm",
			name,
			version: str(entry.version)
		});
	}
	const walk = (dependencies) => {
		if (!isObject(dependencies)) return;
		for (const [name, entry] of Object.entries(dependencies)) {
			if (!isObject(entry)) continue;
			const alias = /^npm:(.+)@([^@]+)$/.exec(str(entry.version));
			for (const named of new Set(alias ? [alias[1], name] : [name])) found.push({
				ecosystem: "npm",
				name: named,
				version: alias ? alias[2] : str(entry.version)
			});
			walk(entry.dependencies);
		}
	};
	walk(lock.dependencies);
	return found;
}
function pipfileLock(lock) {
	return [lock.default, lock.develop].filter(isObject).flatMap((section) => Object.entries(section).flatMap(([name, entry]) => isObject(entry) && str(entry.version) ? [{
		ecosystem: "pypi",
		name,
		version: str(entry.version).replace(/^===?/, "")
	}] : []));
}
function composerLock(lock) {
	return [lock.packages, lock["packages-dev"]].flatMap((list) => (Array.isArray(list) ? list.filter(isObject) : []).map((p) => ({
		ecosystem: "composer",
		name: str(p.name),
		version: str(p.version)
	})));
}
function nugetLock(lock) {
	return Object.values(isObject(lock.dependencies) ? lock.dependencies : {}).filter(isObject).flatMap((framework) => Object.entries(framework).flatMap(([name, entry]) => isObject(entry) && str(entry.resolved) ? [{
		ecosystem: "nuget",
		name,
		version: str(entry.resolved)
	}] : []));
}
function editorExtensions(list) {
	return list.filter(isObject).flatMap((entry) => isObject(entry.identifier) && str(entry.identifier.id) ? [{
		ecosystem: "vscode",
		name: str(entry.identifier.id),
		version: str(entry.version) || "?"
	}] : []);
}
var JSON_LOCKFILES = /* @__PURE__ */ new Map([
	["package-lock.json", "npm"],
	["npm-shrinkwrap.json", "npm"],
	["pipfile.lock", "pipfile"],
	["composer.lock", "composer"],
	["packages.lock.json", "nuget"]
]);
var UNKNOWN_JSON = {
	format: "JSON",
	dependencies: [],
	unread: true
};
var NOT_JSON = {
	...UNKNOWN_JSON,
	note: "This file is not valid JSON."
};
var RANGES_NOTE = "This file lists version ranges, not the versions installed. Check the lockfile next to it instead.";
function fromJson(data, base) {
	if (Array.isArray(data)) {
		const extensions = editorExtensions(data);
		return extensions.length ? {
			format: "extensions.json",
			dependencies: extensions
		} : UNKNOWN_JSON;
	}
	if (!isObject(data)) return UNKNOWN_JSON;
	const readers = {
		npm: () => "lockfileVersion" in data && {
			format: base === "npm-shrinkwrap.json" ? base : "package-lock.json",
			dependencies: packageLock(data)
		},
		pipfile: () => isObject(data._meta) && (isObject(data.default) || isObject(data.develop)) && {
			format: "Pipfile.lock",
			dependencies: pipfileLock(data)
		},
		composer: () => Array.isArray(data.packages) && ("content-hash" in data || base === "composer.lock") && {
			format: "composer.lock",
			dependencies: composerLock(data)
		},
		nuget: () => typeof data.version === "number" && isObject(data.dependencies) && {
			format: "packages.lock.json",
			dependencies: nugetLock(data)
		}
	};
	const named = JSON_LOCKFILES.get(base);
	if (named) return readers[named]() || UNKNOWN_JSON;
	if (data.bomFormat === "CycloneDX" || Array.isArray(data.components)) return cyclonedx(data);
	if (typeof data.spdxVersion === "string") return spdx(data);
	for (const read of Object.values(readers)) {
		const parsed = read();
		if (parsed) return parsed;
	}
	if (isObject(data.dependencies) || isObject(data.devDependencies)) return {
		format: base === "composer.json" ? base : "package.json",
		dependencies: [],
		note: RANGES_NOTE,
		unread: true
	};
	return UNKNOWN_JSON;
}
var yarnNames = (spec) => {
	const at = spec.indexOf("@", 1);
	if (at < 0) return [];
	const alias = /^npm:((?:@[^/@]+\/)?[^/@]+)@/.exec(spec.slice(at + 1));
	return alias ? [spec.slice(0, at), alias[1]] : [spec.slice(0, at)];
};
function yarnLock(source) {
	const found = [];
	let names = [];
	for (const line of lines(source)) {
		if (!line.trim() || line.startsWith("#")) continue;
		if (!/^\s/.test(line)) {
			names = line.replace(/:\s*$/, "").split(/,\s*/).flatMap((spec) => yarnNames(spec.replace(/^"|"$/g, "")));
			continue;
		}
		const version = /^\s+version:?\s+"?([^"\s]+)"?\s*$/.exec(line);
		if (version && names.length) {
			for (const name of new Set(names)) found.push({
				ecosystem: "npm",
				name,
				version: version[1]
			});
			names = [];
		}
	}
	return found;
}
/** The keys one level under "packages:", however far that level is indented. Null for a list written on the key's own line, which pnpm never does. */
function pnpmLock(source) {
	const found = [];
	let section = "";
	let indent = "";
	for (const line of lines(source)) {
		const top = /^([^\s#][^:]*):(.*)$/.exec(line);
		if (top) {
			section = top[1].replace(/^['"]|['"]$/g, "");
			indent = "";
			if (section === "packages" && !/^\s*(\{\s*\}\s*)?(#.*)?$/.test(top[2])) return null;
			continue;
		}
		if (section !== "packages" || !line.trim() || /^\s*#/.test(line)) continue;
		indent ||= /^[ \t]+/.exec(line)?.[0] ?? "";
		const entry = line.startsWith(indent) && /^['"]?\/?((?:@[^/@\s'"]+\/)?[^/@\s'"(]+)[@/]([^/@\s'"():]+)/.exec(line.slice(indent.length));
		if (entry) found.push({
			ecosystem: "npm",
			name: entry[1],
			version: entry[2].split("_")[0]
		});
	}
	return found;
}
var TOML_PACKAGE = /^[ \t]*\[\[[ \t]*package[ \t]*\]\][ \t]*(?:#.*)?$/m;
var TOML_LOCKFILES = [
	"cargo.lock",
	"poetry.lock",
	"uv.lock",
	"pdm.lock"
];
/** The [[package]] tables of Cargo.lock, poetry.lock, uv.lock and pdm.lock. */
function tomlPackages(source, ecosystem) {
	const value = (body, key) => {
		const match = new RegExp(`^[ \\t]*${key}[ \\t]*=[ \\t]*(?:"([^"]*)"|'([^']*)')`, "m").exec(body);
		return match?.[1] ?? match?.[2];
	};
	return source.split(TOML_PACKAGE).slice(1).flatMap((block) => {
		const body = block.split(/^[ \t]*\[/m)[0];
		const name = value(body, "name");
		const version = value(body, "version");
		return name && version ? [{
			ecosystem,
			name,
			version
		}] : [];
	});
}
function goMod(source) {
	const required = [];
	const replaced = [];
	let block = "";
	for (const raw of lines(source)) {
		const line = raw.replace(/\/\/.*$/, "").trim();
		const open = /^(require|replace)\s*\($/.exec(line);
		if (open) block = open[1];
		else if (block && line === ")") block = "";
		else {
			const single = block ? null : /^(require|replace)\s+(.*)$/.exec(line);
			const directive = single?.[1] ?? block;
			const rest = single?.[2] ?? line;
			const require$1 = directive === "require" && /^(\S+)\s+(v\S+)$/.exec(rest);
			const replace = directive === "replace" && /^(\S+)(?:\s+(v\S+))?\s+=>\s+(\S+)(?:\s+(v\S+))?$/.exec(rest);
			if (require$1) required.push({
				ecosystem: "go",
				name: require$1[1],
				version: require$1[2]
			});
			if (replace) replaced.push({
				from: replace[1],
				only: replace[2],
				to: replace[3],
				version: replace[4]
			});
		}
	}
	let local = 0;
	return {
		format: "go.mod",
		dependencies: required.flatMap((d) => {
			const swap = replaced.find((r) => r.from === d.name && (!r.only || r.only === d.version));
			if (!swap) return [d];
			if (swap.version) return [{
				ecosystem: "go",
				name: swap.to,
				version: swap.version
			}];
			local++;
			return [];
		}),
		note: local ? `${local} ${plural(local, "module is", "modules are")} replaced by a folder on disk, which has no version to check, and ${plural(local, "was", "were")} skipped.` : void 0
	};
}
function gemfileLock(source) {
	return lines(source).flatMap((line) => {
		const gem = /^ {4}([A-Za-z0-9_.-]+) \(([^)\s]+)\)\s*$/.exec(line);
		return gem ? [{
			ecosystem: "rubygems",
			name: gem[1],
			version: gem[2]
		}] : [];
	});
}
function gradleLockfile(source) {
	return lines(source).flatMap((line) => {
		const entry = /^([\w.-]+):([\w.-]+):([^=\s]+)=/.exec(line);
		return entry ? [{
			ecosystem: "maven",
			name: `${entry[1]}:${entry[2]}`,
			version: entry[3]
		}] : [];
	});
}
function requirements(source) {
	const found = [];
	const includes = [];
	let unpinned = 0;
	for (const raw of pipLines(source)) {
		const line = raw.replace(/(^|\s)#.*$/, "").replace(/\s--hash[=\s]\S+/g, "").replace(/\\\s*$/, "").trim();
		const include = /^(?:-[rc]\s*|--(?:requirement|constraint)(?:\s+|=))(\S.*)$/.exec(line);
		if (include) includes.push(include[1].trim().replace(/^(['"])(.*)\1$/, "$2"));
		if (!line || line.startsWith("-")) continue;
		const spec = line.split(";")[0].trim();
		const pin = /^([A-Za-z0-9][A-Za-z0-9._-]*)\s*(?:\[[^\]]*\])?\s*===?\s*([^\s,;]+)$/.exec(spec);
		if (pin) found.push({
			ecosystem: "pypi",
			name: pin[1],
			version: pin[2]
		});
		else if (/^[A-Za-z0-9]/.test(spec)) unpinned++;
	}
	return {
		format: "requirements.txt",
		dependencies: found,
		note: unpinned ? `${unpinned} ${unpinned === 1 ? "line is" : "lines are"} not pinned to one version and ${unpinned === 1 ? "was" : "were"} skipped. pip freeze or uv pip compile writes pinned versions.` : void 0,
		...includes.length ? { includes: [...new Set(includes)] } : {}
	};
}
/** One release of one package, however a file spells the name. */
var releaseKey = (d) => `${lookupKey(d.ecosystem, d.name)}@${d.version}`;
function unique(parsed) {
	const seen = /* @__PURE__ */ new Map();
	for (const d of parsed.dependencies) if (d.name && d.version) seen.set(releaseKey(d), d);
	return {
		...parsed,
		dependencies: [...seen.values()]
	};
}
/** Every package and version a lockfile or SBOM names. A lockfile's own name picks its reader; any other name only helps tell formats apart. */
function parseDependencies(source, filename = "") {
	const base = filename.split(/[\\/]/).pop()?.toLowerCase() ?? "";
	const text = source.trim();
	if (/^[[{]/.test(text)) try {
		return unique(fromJson(JSON.parse(source), base));
	} catch {
		if (!/^\[\[?[\w."' -]+\]\]?\s*(#.*)?$/.test(text.split(/\r?\n/, 1)[0])) return NOT_JSON;
	}
	if (base.endsWith(".json") || base === "pipfile.lock" || base === "composer.lock") return NOT_JSON;
	if (base === "yarn.lock" || /^# yarn lockfile v1|^__metadata:/m.test(source)) return unique({
		format: "yarn.lock",
		dependencies: yarnLock(source)
	});
	if (base === "pnpm-lock.yaml" || /^lockfileVersion:/m.test(source) && /^packages:/m.test(source)) {
		const dependencies = pnpmLock(source);
		if (dependencies) return unique({
			format: "pnpm-lock.yaml",
			dependencies
		});
		return {
			format: "pnpm-lock.yaml",
			dependencies: [],
			unread: true,
			note: "This file is not laid out the way pnpm writes it, so the check did not read it."
		};
	}
	if (TOML_LOCKFILES.includes(base) || TOML_PACKAGE.test(source)) {
		const rust = base === "cargo.lock" || !TOML_LOCKFILES.includes(base) && /crates\.io-index|@generated by Cargo/.test(source);
		return unique({
			format: rust ? "Cargo.lock" : TOML_LOCKFILES.includes(base) ? base : "Python lockfile",
			dependencies: tomlPackages(source, rust ? "rust" : "pypi")
		});
	}
	if (base === "go.mod" || /^module\s+\S+/m.test(source)) return unique(goMod(source));
	if (base === "gemfile.lock" || /^GEM\s*$/m.test(source) && /^ {2}specs:/m.test(source)) return unique({
		format: "Gemfile.lock",
		dependencies: gemfileLock(source)
	});
	if (base.endsWith(".lockfile") || /^# This is a Gradle generated file/m.test(source)) return unique({
		format: "gradle.lockfile",
		dependencies: gradleLockfile(source)
	});
	const listed = lines(source).map((line) => line.trim()).filter(Boolean);
	if (listed.length && listed.every((line) => /^[A-Za-z0-9-]+\.[A-Za-z0-9.-]+@\S+$/.test(line))) return unique({
		format: "extension list",
		dependencies: listed.map((line) => {
			const at = line.lastIndexOf("@");
			return {
				ecosystem: "vscode",
				name: line.slice(0, at),
				version: line.slice(at + 1)
			};
		})
	});
	if (base === "pyproject.toml" || base === "cargo.toml") return {
		format: base,
		dependencies: [],
		note: RANGES_NOTE,
		unread: true
	};
	return unique(requirements(source));
}
var RANK$1 = {
	critical: 3,
	high: 2,
	medium: 1,
	low: 0
};
/** Rows keyed by `ecosystem:name` in the first column, grouped by the name they are looked up by. */
function byLookupKey(rows) {
	const grouped = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const at = row[0].indexOf(":");
		const key = lookupKey(row[0].slice(0, at), row[0].slice(at + 1));
		grouped.set(key, [...grouped.get(key) ?? [], row]);
	}
	return grouped;
}
function keyed(versions, pypi) {
	const out = [];
	for (const version of new Set(versions)) {
		const key = version ? versionKey(version, pypi) : null;
		if (version && key) out.push({
			version,
			key
		});
	}
	return out.sort((a, b) => compareVersions(a.key, b.key));
}
function firstClearRelease(installed, rows, hits, record, pypi) {
	const have = versionKey(installed, pypi);
	const floors = keyed(hits.map((r) => r[4]), pypi);
	const clear = ({ version, key }) => (!have || compareVersions(key, have) > 0) && floors.every((f) => compareVersions(key, f.key) >= 0) && rows.every((r) => affected(version, r[7], pypi) !== true);
	const fix = keyed(rows.map((r) => r[4]).filter((version) => !notServed(record, version)), pypi).find(clear);
	if (fix) return { upgrade: fix.version };
	const newest = keyed([record?.newest ?? null], pypi).find(clear);
	return newest ? {
		upgrade: newest.version,
		newestOn: record.checked
	} : { upgrade: null };
}
function check(dependencies, index, untrusted = {
	lookalikes: [],
	extensions: []
}, registry = {}) {
	const keys = new Map(Object.keys(index).map((key) => {
		const at = key.indexOf(":");
		return [lookupKey(key.slice(0, at), key.slice(at + 1)), key];
	}));
	const lookalikes = new Map(untrusted.lookalikes.map((l) => [lookupKey(l[0].slice(0, l[0].indexOf(":")), l[0].slice(l[0].indexOf(":") + 1)), l]));
	const extensions = /* @__PURE__ */ new Map();
	for (const e of untrusted.extensions) extensions.set(e[0].toLowerCase(), [...extensions.get(e[0].toLowerCase()) ?? [], e]);
	const campaignRows = byLookupKey(untrusted.campaigns ?? []);
	const releaseRows = byLookupKey(untrusted.releases ?? []);
	const reportsOf = (dependency) => (releaseRows.get(lookupKey(dependency.ecosystem, dependency.name)) ?? []).filter(([, versions]) => versions.some((v) => affected(dependency.version, v, dependency.ecosystem === "pypi") === true)).map(([, , id]) => id);
	const campaignsOf = (dependency) => {
		const found = /* @__PURE__ */ new Map();
		for (const ecosystem of dependency.ecosystem === "vscode" ? ["vscode", "openvsx"] : [dependency.ecosystem]) for (const [, range, slug, name] of campaignRows.get(lookupKey(ecosystem, dependency.name)) ?? []) if (affected(dependency.version, range) === true) found.set(slug, {
			slug,
			name
		});
		return [...found.values()];
	};
	const repos = new Map((untrusted.modelRepos ?? []).map((r) => [r[0].toLowerCase(), r]));
	const result = {
		findings: [],
		clear: [],
		unsure: [],
		lookalikes: [],
		extensions: [],
		campaignReleases: [],
		maliciousReleases: [],
		modelRepos: []
	};
	for (const dependency of dependencies) {
		if (dependency.ecosystem === "huggingface") {
			const repo = repos.get(dependency.name.toLowerCase());
			if (repo) result.modelRepos.push({
				dependency,
				model: repo[1],
				flagged: repo[2],
				verdict: repo[3]
			});
			continue;
		}
		const campaigns = campaignsOf(dependency);
		if (dependency.ecosystem === "vscode") {
			for (const [, store, type, date, tool] of extensions.get(dependency.name.toLowerCase()) ?? []) result.extensions.push({
				dependency,
				store,
				type,
				date,
				tool
			});
			if (campaigns.length) result.campaignReleases.push({
				dependency,
				campaigns
			});
			continue;
		}
		const lookalike = lookalikes.get(lookupKey(dependency.ecosystem, dependency.name));
		if (lookalike) result.lookalikes.push({
			dependency,
			resembles: lookalike[1],
			how: lookalike[2],
			id: lookalike[3],
			resemblesOnMap: Object.hasOwn(index, lookalike[1])
		});
		const releaseReports = reportsOf(dependency);
		const key = keys.get(lookupKey(dependency.ecosystem, dependency.name));
		if (!key) {
			if (releaseReports.length) result.maliciousReleases.push({
				dependency,
				ids: releaseReports
			});
			if (campaigns.length) result.campaignReleases.push({
				dependency,
				campaigns
			});
			continue;
		}
		const rows = index[key];
		const pypi = key.startsWith("pypi:");
		const hits = rows.filter((r) => affected(dependency.version, r[7], pypi) === true);
		const unreadable = rows.filter((r) => affected(dependency.version, r[7], pypi) === null);
		const fields = rows.map(indexAdvisory);
		const reported = new Set(reportedAsMalicious(dependency.version, fields, pypi));
		const reportedOnly = reported.size ? [] : releaseReports;
		if (reportedOnly.length) result.maliciousReleases.push({
			dependency,
			ids: reportedOnly
		});
		if (hits.length) {
			const record = registry[key];
			const target = firstClearRelease(dependency.version, rows, hits, record, pypi);
			const missing = keyed(hits.map((r) => r[4]).filter((version) => notServed(record, version)), pypi).map((fix) => fix.version);
			const fixes = missing.filter((version) => fixState(record, version) === "unpublished");
			const yanked = missing.filter((version) => fixState(record, version) === "yanked");
			const unchecked = missing.filter((version) => fixState(record, version) === "unchecked");
			result.findings.push({
				dependency,
				key,
				malicious: reported.size > 0,
				advisories: hits.sort((a, b) => Number(reported.has(b[0])) - Number(reported.has(a[0])) || b[5] - a[5] || RANK$1[b[2]] - RANK$1[a[2]]),
				worst: hits.reduce((worst, r) => RANK$1[r[2]] > RANK$1[worst] ? r[2] : worst, "low"),
				exploited: hits.some((r) => r[5] === 1),
				...target,
				skip: target.upgrade ? releasesFrom(target.upgrade, releasesToAvoid(fields)) : [],
				...record && missing.length ? { unserved: {
					fixes,
					yanked,
					unchecked,
					newest: record.newest,
					checked: record.checked
				} } : {},
				...record?.uploaded && (target.newestOn || missing.length) ? { uploaded: record.uploaded } : {},
				campaigns
			});
		} else if (campaigns.length) result.campaignReleases.push({
			dependency,
			campaigns
		});
		else if (unreadable.length) result.unsure.push({
			dependency,
			key,
			advisories: unreadable
		});
		else if (!reportedOnly.length) result.clear.push({
			dependency,
			key
		});
	}
	result.findings.sort((a, b) => Number(b.malicious) - Number(a.malicious) || Number(b.exploited) - Number(a.exploited) || RANK$1[b.worst] - RANK$1[a.worst] || a.dependency.name.localeCompare(b.dependency.name));
	return result;
}
/** A file as text: UTF-8, or UTF-16 where it opens with that byte-order mark. Null for bytes that are not text. */
function decodeText(bytes) {
	const utf16 = bytes[0] === 255 && bytes[1] === 254 ? "utf-16le" : bytes[0] === 254 && bytes[1] === 255 ? "utf-16be" : null;
	try {
		const text = new TextDecoder(utf16 ?? "utf-8").decode(bytes);
		return text.includes("\0") ? null : text;
	} catch {
		return null;
	}
}
var NOT_TEXT = "This file is not text the check can read.";
/** Reads every file and checks what they name together. A file's name says which lockfile it is where the name is a lockfile's. */
function checkFiles(inputs, index, untrusted, registry) {
	const all = /* @__PURE__ */ new Map();
	return {
		files: inputs.map(({ name, text, unread: reason }) => {
			if (reason) return {
				name,
				format: "",
				count: 0,
				releases: /* @__PURE__ */ new Set(),
				note: reason,
				unread: true
			};
			const { format, dependencies, note, unread, includes } = parseDependencies(text, name);
			for (const d of dependencies) all.set(releaseKey(d), d);
			return {
				name,
				format,
				count: dependencies.length,
				releases: new Set(dependencies.map(releaseKey)),
				...note ? { note } : {},
				...unread ? { unread } : {},
				...includes ? { includes } : {}
			};
		}),
		read: all.size,
		result: check([...all.values()], index, untrusted, registry)
	};
}
/**
* /map/data/check/v1.json: everything the check reads, in one file. The CI action reads it, and a repository pins the
* action to one commit, so nothing a pinned copy reads changes here: not a key, not a row's columns, not the way a
* version range is written. A list may be added. Any other change is a new file with a new number.
*/
var CHECK_DATA_SCHEMA = "shieldpi.map-check/1";
var LABEL = {
	lookalike: "Malicious lookalike",
	release: "Malicious release",
	malicious: "Malicious",
	exploited: "Exploited in the wild"
};
var UNSURE_LEAD = "These versions could not be compared with the advisories, so check them on their pages:";
var clearLead = (count) => `On ShieldMap and not affected: ${count}`;
/** "High" for "high": the word the site's severity tags show. */
var severityLabel = (severity) => severity[0].toUpperCase() + severity.slice(1);
var malware = (e) => e.type.toLowerCase().startsWith("mal");
/** How bad the page and the action take each kind of result to be. A store's or a scanner's flag short of malware or unsafe is high. */
var extensionSeverity = (e) => malware(e) ? "critical" : "high";
var modelRepoSeverity = (m) => m.verdict === "unsafe" ? "critical" : "high";
var findingSeverity = (f) => f.malicious ? "critical" : f.worst;
var modelRepoLabel = (m) => `Scanners report ${m.flagged} ${m.flagged === 1 ? "file" : "files"}`;
/**
* The counts in the headline. A dependency can sit in more than one list, as a look-alike with an advisory, a release
* both an advisory and a malware report name, or an extension two stores list, so each count is of distinct dependencies.
*/
function tally({ files, result }) {
	const { findings, clear, unsure, lookalikes, extensions, campaignReleases, maliciousReleases, modelRepos } = result;
	const distinct = (rows) => new Set(rows.map((r) => r.dependency)).size;
	const editor = files.every((f) => f.format === "extension list" || f.format === "extensions.json");
	return {
		known: distinct([
			findings,
			clear,
			unsure,
			lookalikes,
			extensions,
			campaignReleases,
			maliciousReleases
		].flat()),
		affected: distinct([
			findings,
			lookalikes,
			extensions,
			campaignReleases,
			maliciousReleases,
			modelRepos
		].flat()),
		malicious: distinct([
			findings.filter((f) => f.malicious),
			lookalikes,
			campaignReleases,
			maliciousReleases,
			extensions.filter(malware)
		].flat()),
		noun: (count) => editor ? count === 1 ? "extension" : "extensions" : count === 1 ? "package" : "packages"
	};
}
function headline(report) {
	const { known, affected, malicious, noun } = tally(report);
	const [only] = report.files;
	const from = report.files.length === 1 && only.format ? ` from ${only.name || only.format}` : "";
	return [
		`Read ${report.read.toLocaleString("en")} ${noun(report.read)}${from}. ${known.toLocaleString("en")} ${known === 1 ? "is" : "are"} on ShieldMap, `,
		{
			text: `${affected} affected${malicious ? `, ${malicious} malicious` : ""}`,
			tone: affected ? "bad" : "good"
		},
		"."
	];
}
/** What the check read from one file, after its name. A file whose text never reached the check has only the reason. */
var fileDetail = (file, noun) => [file.format && `${file.format}, ${file.count.toLocaleString("en")} ${noun(file.count)}`, file.note].filter(Boolean).join(" · ");
var nothingAffected = (files, packages) => `No advisory on ShieldMap affects the versions in ${files === 1 ? "this file" : "these files"}. ShieldMap covers ${packages.toLocaleString("en")} AI and agent packages, malicious lookalikes of them and removed AI extensions, not your whole dependency tree.`;
var campaignLinks = (campaigns) => campaigns.flatMap((c, i) => [...i ? [", "] : [], {
	text: c.name,
	href: `/map/campaign/${c.slug}`
}]);
function lookalikeAdvice(l) {
	const name = splitKey(l.resembles)[1];
	return [
		`Reported malicious in every version by OpenSSF (${l.id}). ShieldMap matched its name to `,
		l.resemblesOnMap ? {
			code: name,
			href: packageHref(l.resembles)
		} : { code: name },
		`: ${l.how}. Remove it, then rotate every credential, token and key the machine or agent could read.`
	];
}
var maliciousReleaseAdvice = (m) => `Reported malicious by OpenSSF (${m.ids.join(", ")}) in this release, not in every release of the package. Remove it, install a release the report does not name, then rotate every credential, token and key the machine or agent could read.`;
var campaignReleaseAdvice = (c) => [
	"Published with malicious code in ",
	...campaignLinks(c.campaigns),
	". Remove it, treat the machine as compromised and follow the steps on the campaign page."
];
var modelRepoAdvice = (m) => [`The Hub's scanners report weight files in this repository for review (worst verdict: ${m.verdict}). A report is not proof of malice. `, {
	text: "See which files and which scanners",
	href: `/map/model/${m.model}`
}];
var extensionAdvice = (e) => [`${e.store === "Open VSX" ? "Flagged on Open VSX" : "Removed from the VS Code Marketplace"} as ${e.type}${e.date ? ` on ${e.date}` : ""}${e.tool !== "AI" ? `, using the name of ${e.tool}` : ""}. Uninstall it and rotate the tokens and keys your editor can read. `, {
	text: "All removed and flagged AI extensions",
	href: "/map/extensions"
}];
/** What to move to. A fixed version the package's registry does not serve or has yanked is named as that, never as the upgrade. */
function upgradeAdvice({ key, upgrade, newestOn, unserved, uploaded, skip }) {
	const registry = registryOf(key);
	const notServed = unserved ? missingFixesClause(registry, "these advisories name", unserved.fixes, unserved.yanked, unserved.unchecked) : "";
	const skipped = skip.length ? ` ${skipNotice(skip)}` : "";
	if (upgrade && newestOn) return [
		"Upgrade to ",
		{ code: upgrade },
		`, the newest release on ${registry} when checked on ${newestOn}${uploadedClause(uploaded)}: no advisory on ShieldMap affects it.${notServed ? ` ${notServed}.` : ""}${skipped}`
	];
	if (upgrade) return [
		"Upgrade to ",
		{ code: upgrade },
		` or later, the first release no advisory on ShieldMap affects.${skipped}`
	];
	if (!unserved) return ["No release clears every advisory yet. The package page says what each one needs."];
	const newest = unserved.newest ? `its newest release when checked on ${unserved.checked} was ${unserved.newest}${uploadedClause(uploaded)}` : `it served no release of this package when checked on ${unserved.checked}`;
	return [`No release ${unserved.unchecked.length ? "ShieldMap has checked " : ""}on ${registry} clears every advisory. ${notServed}; ${newest}. The package page says what each one needs.`];
}
function findingAdvice(f) {
	return [
		...f.malicious ? ["This release is reported as malicious. Remove it and rotate every credential, token and key the machine or agent could read."] : [],
		...f.upgrade || !f.malicious ? [...f.malicious ? [" "] : [], ...upgradeAdvice(f)] : [],
		...f.campaigns.length ? [
			" Part of ",
			...campaignLinks(f.campaigns),
			"."
		] : []
	];
}
/** " (not on PyPI)" or " (yanked on PyPI)" after a fixed version the finding's registry does not serve or has yanked. */
function fixMark({ key, unserved }, fixed) {
	if (unserved?.fixes.includes(fixed)) return ` (not on ${registryOf(key)})`;
	if (unserved?.yanked.includes(fixed)) return ` (yanked on ${registryOf(key)})`;
	return unserved?.unchecked.includes(fixed) ? ` (not yet checked on ${registryOf(key)})` : "";
}
/** The number an advisory goes by, and its fix: "CVE-2026-1 · KEV · fixed in 1.2.3 (not on PyPI)". */
var advisoryRef = (f, [id, cve, , , fixed, exploited]) => `${cve ?? id}${exploited === 1 ? " · KEV" : ""}${fixed ? ` · fixed in ${fixed}${fixMark(f, fixed)}` : ""}`;
var moreAffect = (f) => `${f.advisories.length - 5} more affect ${f.dependency.version} →`;
/** Where the lists come from, how old they are and what counts as affected. */
var sourcesNote = (source, generated) => `Sources: ${source}. Data as of ${generated}. A version counts as affected when it is inside an advisory's published range; versions that cannot be compared are listed separately.`;
/** How the check reads the packages here whose advisories it matches by release line; null when there are none. */
function releaseLinesNote(result, registry) {
	const names = [...new Set([
		...result.findings,
		...result.unsure,
		...result.clear
	].filter((p) => registry[p.key]?.byLine).map((p) => p.dependency.name))];
	return names.length ? releaseLinesCheckNote(names) : null;
}
/** Everything the check found, in the order the page lists it. */
function items(result) {
	const release = (d) => `${d.name}@${d.version}`;
	const plain = { advisories: [] };
	return [
		...result.lookalikes.map((l) => ({
			...plain,
			dependency: l.dependency,
			title: release(l.dependency),
			labels: [LABEL.lookalike],
			severity: "critical",
			advice: lookalikeAdvice(l)
		})),
		...result.maliciousReleases.map((m) => ({
			...plain,
			dependency: m.dependency,
			title: release(m.dependency),
			labels: [LABEL.release],
			severity: "critical",
			advice: [maliciousReleaseAdvice(m)]
		})),
		...result.campaignReleases.map((c) => ({
			...plain,
			dependency: c.dependency,
			title: release(c.dependency),
			labels: [LABEL.release],
			severity: "critical",
			advice: campaignReleaseAdvice(c)
		})),
		...result.modelRepos.map((m) => ({
			...plain,
			dependency: m.dependency,
			title: m.dependency.name,
			labels: ["Hugging Face", modelRepoLabel(m)],
			severity: modelRepoSeverity(m),
			advice: modelRepoAdvice(m)
		})),
		...result.extensions.map((e) => ({
			...plain,
			dependency: e.dependency,
			title: e.dependency.name,
			labels: [e.type],
			severity: extensionSeverity(e),
			advice: extensionAdvice(e)
		})),
		...result.findings.map((f) => ({
			dependency: f.dependency,
			title: release(f.dependency),
			href: packageHref(f.key),
			severity: findingSeverity(f),
			advice: findingAdvice(f),
			labels: [
				registryOf(f.key),
				f.malicious ? LABEL.malicious : severityLabel(f.worst),
				...f.exploited ? [LABEL.exploited] : []
			],
			advisories: f.advisories.slice(0, 5).map((row) => ({
				id: row[0],
				severity: row[6] ? null : row[2],
				summary: row[3] || row[0],
				ref: advisoryRef(f, row)
			})),
			...f.advisories.length > 5 ? { more: moreAffect(f) } : {}
		}))
	];
}
// src/lib/shieldmap-check-action.ts
var DATA_URL = `${SITE_URL}/map/data/check/v1.json`;
var MAX_BYTES = 52428800;
/** What one run holds in memory. Past it the files left are listed as not read. */
var MAX_TOTAL = 209715200;
/** Results a summary lists in full; the result file has every one. */
var LISTED = 100;
var RANK = {
	critical: 3,
	high: 2,
	medium: 1,
	low: 0
};
var PASSED = 0;
var FAILED = 1;
var NOT_CHECKED = 2;
var NAMES = /* @__PURE__ */ new Set([
	"package-lock.json",
	"npm-shrinkwrap.json",
	"yarn.lock",
	"pnpm-lock.yaml",
	"poetry.lock",
	"uv.lock",
	"pdm.lock",
	"pipfile.lock",
	"cargo.lock",
	"go.mod",
	"gemfile.lock",
	"composer.lock",
	"packages.lock.json",
	"bom.json",
	"sbom.json"
]);
var SKIPPED = /* @__PURE__ */ new Set([
	".git",
	"node_modules",
	"vendor",
	".venv",
	"venv",
	".tox",
	"__pycache__",
	"site-packages"
]);
/** Whether a file is one the check reads, by its name and the folder it is in. */
function isLockfile(name, folder = "") {
	const lower = name.toLowerCase();
	return NAMES.has(lower) || /(^|[._-])requirements([._-].*)?\.(txt|lock)$/.test(lower) || /\.(cdx|spdx)\.json$/.test(lower) || lower.endsWith(".lockfile") || folder.toLowerCase() === "requirements" && lower.endsWith(".txt");
}
function inside(base, target) {
	const relative = node_path.default.relative(base, target);
	return relative === "" || relative !== ".." && !relative.startsWith(`..${node_path.default.sep}`) && !node_path.default.isAbsolute(relative);
}
/**
* The lockfiles under a folder, as paths from it, in a fixed order. A link is followed where it leads to a place inside
* `within`, the workspace, that the search reads; links come after every real folder, so a file is named by its own
* place where it has one. `lost` are the lockfiles that are links leading out of the workspace or nowhere: a package
* manager follows such a link, and the check cannot.
*/
function findLockfiles(root, within = root) {
	const base = (0, node_fs.realpathSync)(within);
	const found = [];
	const lost = [];
	const links = [];
	const walked = /* @__PURE__ */ new Set();
	const named = (at) => isLockfile(node_path.default.posix.basename(at), node_path.default.posix.basename(node_path.default.posix.dirname(at)));
	const walk = (folder) => {
		const here = (0, node_fs.realpathSync)(node_path.default.join(root, folder));
		if (walked.has(here)) return;
		walked.add(here);
		for (const entry of (0, node_fs.readdirSync)(here, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
			const at = node_path.default.posix.join(folder, entry.name);
			if (entry.isSymbolicLink()) links.push(at);
			else if (entry.isDirectory() && !SKIPPED.has(entry.name)) walk(at);
			else if (entry.isFile() && named(at)) found.push(at);
		}
	};
	walk("");
	for (let i = 0; i < links.length; i++) {
		const at = links[i];
		let target;
		try {
			target = (0, node_fs.realpathSync)(node_path.default.join(root, at));
		} catch {
			target = "";
		}
		if (!target || !inside(base, target)) {
			if (named(at)) lost.push(at);
			continue;
		}
		if (SKIPPED.has(node_path.default.posix.basename(at)) || node_path.default.relative(base, target).split(node_path.default.sep).some((part) => SKIPPED.has(part))) continue;
		const stat = (0, node_fs.statSync)(target);
		if (stat.isDirectory()) walk(at);
		else if (stat.isFile() && named(at)) found.push(at);
	}
	return {
		found,
		lost
	};
}
var NotChecked = class extends Error {};
var oneLine = (text) => text.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ");
var printed = (line) => line.replace(/##\[/g, "## [");
var commandText = (text) => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
var commandProperty = (text) => commandText(oneLine(text)).replace(/:/g, "%3A").replace(/,/g, "%2C");
var markdown = (text) => oneLine(text).replace(/[&<>]/g, (c) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;"
})[c]).replace(/[\\`*_[\]()#|~!]/g, "\\$&").replace(/:\/\//g, ":\\/\\/").replace(/(www)\./gi, "$1\\.").replace(/@/g, "@<!-- -->");
var mono = (text) => `\`${oneLine(text).replace(/`/g, "'")}\``;
var link = (label, href) => `[${label}](${SITE_URL}${encodeURI(href).replace(/[()]/g, (c) => c === "(" ? "%28" : "%29")})`;
var asText = (parts) => parts.map((p) => typeof p === "string" ? p : "code" in p ? p.code : "href" in p ? `${p.text} (${SITE_URL}${p.href})` : p.text).join("");
var asMarkdown = (parts) => parts.map((p) => {
	if (typeof p === "string") return markdown(p);
	if ("code" in p) return p.href ? link(mono(p.code), p.href) : mono(p.code);
	return "href" in p ? link(markdown(p.text), p.href) : markdown(p.text);
}).join("");
/** An https address, or an http one on this machine, which is where a test serves the lists from. */
function overTls(text) {
	let address;
	try {
		address = new URL(text);
	} catch {
		return false;
	}
	return address.protocol === "https:" || address.protocol === "http:" && [
		"localhost",
		"127.0.0.1",
		"[::1]"
	].includes(address.hostname);
}
/** A GitHub Actions input, which reaches a JavaScript action as INPUT_ and its name in capitals. */
function readInputs(env) {
	const input = (name, fallback) => (env[`INPUT_${name.toUpperCase()}`] ?? "").trim() || fallback;
	const failSeverity = input("fail-severity", "high").toLowerCase();
	if (!Object.hasOwn(RANK, failSeverity)) throw new NotChecked(`fail-severity is "${oneLine(failSeverity)}": it takes critical, high, medium or low.`);
	const dataUrl = input("data-url", DATA_URL);
	if (!overTls(dataUrl)) throw new NotChecked("data-url has to be an https address.");
	return {
		path: input("path", "."),
		failSeverity,
		dataUrl,
		output: input("output", ""),
		files: input("files", "").split(/\r?\n/).map((file) => file.trim()).filter(Boolean)
	};
}
/**
* The files to check, each named by its path from the workspace. A file the run finds and cannot read is listed with
* the reason in place of its text, so it fails the check without hiding what the other files hold.
*/
function readLockfiles(workspace, inputs) {
	const base = (0, node_fs.realpathSync)(workspace);
	const real = (target, what, named = target) => {
		let resolved;
		try {
			resolved = (0, node_fs.realpathSync)(node_path.default.resolve(base, target));
		} catch {
			throw new NotChecked(`${what} "${oneLine(named)}" does not exist.`);
		}
		if (!inside(base, resolved)) throw new NotChecked(`${what} "${oneLine(named)}" is outside the workspace.`);
		return resolved;
	};
	const root = real(inputs.path, "path");
	const single = (0, node_fs.statSync)(root).isFile();
	if (single && inputs.files.length) throw new NotChecked("path names one file, so files cannot name others.");
	const search = single || inputs.files.length ? {
		found: [],
		lost: []
	} : findLockfiles(root, base);
	const names = single ? [root] : inputs.files.length ? inputs.files.map((file) => real(node_path.default.join(root, file), "The file", file)) : search.found.map((file) => node_path.default.join(root, file));
	if (!names.length && !search.lost.length) throw new NotChecked(`No lockfile under "${oneLine(inputs.path)}". The check reads ${FORMATS.slice(0, 14).join(", ")}: name the files to check in files.`);
	if (names.length > 200) throw new NotChecked(`${names.length} lockfiles under "${oneLine(inputs.path)}", more than the 200 one run checks: name the ones to check in files.`);
	const shown = (file) => node_path.default.relative(base, file).split(node_path.default.sep).join("/");
	const out = search.lost.map((file) => ({
		name: shown(node_path.default.join(root, file)),
		text: "",
		unread: "This lockfile is a link that leads outside the workspace or nowhere, so the check could not read it."
	}));
	const read = /* @__PURE__ */ new Set();
	let total = 0;
	const add = (file, from = "") => {
		const resolved = (0, node_fs.realpathSync)(file);
		if (read.has(resolved)) return;
		read.add(resolved);
		const name = shown(file);
		const stat = (0, node_fs.statSync)(resolved);
		const skip = (unread) => out.push({
			name,
			text: "",
			unread
		});
		if (!stat.isFile()) {
			if (!from) throw new NotChecked(`"${oneLine(name)}" is not a file.`);
			skip(`${from} includes this, and it is not a file.`);
			return;
		}
		if (stat.size > MAX_BYTES) return void skip("This file is larger than 50 MB, so the check did not read it.");
		if ((total += stat.size) > MAX_TOTAL) return void skip("This file would take the run past the 200 MB it reads in all, so the check did not read it.");
		const text = decodeText((0, node_fs.readFileSync)(resolved));
		if (text === null) return void skip(NOT_TEXT);
		out.push({
			name,
			text
		});
		if (NAMES.has(node_path.default.basename(file).toLowerCase())) return;
		for (const include of parseDependencies(text, name).includes ?? []) {
			const lost = (why) => out.push({
				name: include,
				text: "",
				unread: `${name} includes this file, and the check could not read it: ${why}.`
			});
			if (/^[a-z][a-z0-9+.-]*:\/\//i.test(include)) {
				lost("it is at a web address");
				continue;
			}
			let target = node_path.default.resolve(node_path.default.dirname(file), include);
			try {
				target = inside(base, (0, node_fs.realpathSync)(target)) ? target : "";
			} catch {
				lost("it does not exist");
				continue;
			}
			if (target) add(target, name);
			else lost("it is outside the workspace");
		}
	};
	for (const file of names) add(file);
	return out;
}
/**
* Where the result file goes: a plain file inside the workspace. A checkout can hold links, and a result written
* through one would land wherever the link's author pointed it.
*/
function resultFile(workspace, output) {
	const target = node_path.default.resolve(workspace, output);
	let folder;
	try {
		folder = (0, node_fs.realpathSync)(node_path.default.dirname(target));
	} catch {
		throw new NotChecked(`The folder of output "${oneLine(output)}" does not exist.`);
	}
	if (!inside((0, node_fs.realpathSync)(workspace), folder)) throw new NotChecked(`output "${oneLine(output)}" is outside the workspace.`);
	const file = node_path.default.join(folder, node_path.default.basename(target));
	const existing = (0, node_fs.lstatSync)(file, { throwIfNoEntry: false });
	if (existing && !existing.isFile()) throw new NotChecked(`output "${oneLine(output)}" is a link or a folder, not a file.`);
	return file;
}
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var rows = (value) => Array.isArray(value) && value.every(Array.isArray);
/** The lists a copy of the action checks against. One that is missing would be a check that was not made. */
var LISTS = [
	"lookalikes",
	"releases",
	"extensions",
	"campaigns",
	"modelRepos"
];
/** ShieldMap's lists, in the one shape this copy of the action reads. */
async function loadLists(url, fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms))) {
	let failure = "";
	for (const pause of [
		0,
		1e3,
		4e3
	]) {
		await wait(pause);
		let data;
		try {
			const response = await fetch(url, {
				headers: {
					accept: "application/json",
					"user-agent": "shieldmap-check-action"
				},
				signal: AbortSignal.timeout(3e4)
			});
			if (response.url && !overTls(response.url)) throw new NotChecked(`${url} redirects to an address that is not https.`);
			if (!response.ok) {
				failure = `the address answered ${response.status}`;
				if (response.status < 500 && response.status !== 408 && response.status !== 429) break;
				continue;
			}
			data = await response.json();
		} catch (error) {
			if (error instanceof NotChecked) throw error;
			failure = error instanceof Error ? oneLine(error.message) : "the download failed";
			continue;
		}
		if (!isRecord(data) || data.schema !== "shieldpi.map-check/1") throw new NotChecked(`This copy of the action reads ${CHECK_DATA_SCHEMA} and ${url} served ${isRecord(data) && typeof data.schema === "string" ? oneLine(data.schema).slice(0, 60) : "something else"}. Use a newer copy of the action.`);
		const { advisories, untrusted, registry } = data;
		if (!isRecord(advisories) || !Object.values(advisories).every(rows) || !isRecord(registry) || !isRecord(untrusted) || !LISTS.every((list) => rows(untrusted[list])) || typeof data.generated !== "string" || typeof data.source !== "string" || typeof data.packages !== "number") throw new NotChecked(`${url} served lists this copy of the action cannot read.`);
		return data;
	}
	throw new NotChecked(`ShieldMap's lists did not load from ${url}: ${failure}.`);
}
/**
* Finds where a result is: the first file naming the release, and the line of it that names the package, the one that
* gives the version too where there is one. A name inside a longer name ("mcp" in "fastmcp") does not count.
*/
function places(files, inputs) {
	const lines = /* @__PURE__ */ new Map();
	return (item) => {
		const file = files.find((f) => f.releases.has(releaseKey(item.dependency)));
		if (!file) return {};
		if (!lines.has(file.name)) lines.set(file.name, inputs.find((input) => input.name === file.name).text.toLowerCase().split(/\r?\n/));
		const { name, version } = item.dependency;
		const named = new RegExp(`(^|[^a-z0-9._-])${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9._-])`);
		const naming = lines.get(file.name).flatMap((text, i) => named.test(text) ? [{
			text,
			line: i + 1
		}] : []);
		const line = (naming.find(({ text }) => text.includes(version.toLowerCase())) ?? naming[0])?.line;
		return {
			file: file.name,
			...line ? { line } : {}
		};
	};
}
var sentence = (report) => asText(headline(report));
/** What a run says, from the files and the lists: the lines for the job's log, the summary, the result file and the exit code. */
function report(inputs, lists, failSeverity, dataUrl = DATA_URL) {
	const checked = checkFiles(inputs, lists.advisories, lists.untrusted, lists.registry);
	const { files, result } = checked;
	const place = places(files, inputs);
	const { known, affected, malicious, noun } = tally(checked);
	const found = items(result).map((item) => ({
		item,
		at: place(item),
		fails: RANK[item.severity] >= RANK[failSeverity]
	}));
	const failing = found.filter((f) => f.fails).length;
	const unread = files.filter((f) => f.unread);
	const code = failing ? FAILED : unread.length ? NOT_CHECKED : PASSED;
	const verdict = failing ? `Failed: ${failing} of ${found.length} ${found.length === 1 ? "result" : "results"} ${failing === 1 ? "is" : "are"} ${failSeverity} or worse.` : unread.length ? `Not checked: ${unread.length === 1 ? "one file" : `${unread.length} files`} could not be read.` : found.length ? `Passed: no result is ${failSeverity} or worse.` : "Passed.";
	const nothing = affected === 0 && !unread.length ? nothingAffected(files.length, lists.packages) : null;
	const linesNote = releaseLinesNote(result, lists.registry);
	const unsure = result.unsure.map((u) => `${u.dependency.name}@${u.dependency.version}`);
	const command = (level, message, at = {}, title = "") => {
		const properties = [
			at.file ? `file=${commandProperty(at.file)}` : "",
			at.line ? `line=${at.line}` : "",
			title ? `title=${commandProperty(title)}` : ""
		].filter(Boolean);
		return `::${level}${properties.length ? ` ${properties.join(",")}` : ""}::${commandText(oneLine(message))}`;
	};
	const log = [
		`ShieldMap dependency check. Lists built on ${oneLine(lists.generated)}.`,
		...files.map((f) => `File ${oneLine(f.name)}: ${oneLine(fileDetail(f, noun))}`),
		...unread.map((f) => command("error", f.note ?? "The check does not read this kind of file.", { file: f.name }, "ShieldMap could not read this file")),
		...files.filter((f) => f.note && !f.unread).map((f) => command("warning", f.note, { file: f.name }, "ShieldMap skipped part of this file")),
		oneLine(sentence(checked)),
		...found.map(({ item, at, fails }) => command(fails ? "error" : "warning", `${asText(item.advice)}${item.href ? ` ${SITE_URL}${item.href}` : ""}`, at, `${item.title}: ${item.labels.filter(Boolean).join(", ")}`)),
		...unsure.length ? [command("warning", `${UNSURE_LEAD} ${unsure.join(", ")}.`, {}, "ShieldMap could not compare some versions")] : [],
		...nothing ? [nothing] : [],
		verdict
	].map(printed);
	const heading = ({ item }) => `### ${item.href ? link(mono(item.title), item.href) : mono(item.title)} · ${item.labels.filter(Boolean).map(markdown).join(" · ")}`;
	return {
		code,
		log,
		summary: [
			"## ShieldMap dependency check",
			"",
			`**${markdown(verdict)}** ${markdown(sentence(checked))}`,
			"",
			...files.map((f) => `- ${mono(f.name)} · ${markdown(fileDetail(f, noun))}`),
			"",
			...nothing ? [markdown(nothing), ""] : [],
			...found.slice(0, LISTED).flatMap((f) => {
				const advisories = [...f.item.advisories.map((a) => `- ${a.severity ? `${severityLabel(a.severity)} · ` : ""}${link(markdown(a.summary), `/map/advisory/${a.id}`)} · ${markdown(a.ref)}`), ...f.item.more && f.item.href ? [`- ${link(markdown(f.item.more), f.item.href)}`] : []];
				return [
					heading(f),
					"",
					asMarkdown(f.item.advice),
					"",
					...advisories.length ? [...advisories, ""] : [],
					...f.at.file ? [`Found in ${mono(f.at.file)}.`, ""] : []
				];
			}),
			...found.length > LISTED ? [`${found.length - LISTED} more results are in the log of this step.`, ""] : [],
			...unsure.length ? [`${markdown(UNSURE_LEAD)} ${result.unsure.slice(0, LISTED).map((u) => link(mono(`${u.dependency.name}@${u.dependency.version}`), packageHref(u.key))).join(", ")}.`, ""] : [],
			...result.clear.length ? [`${markdown(clearLead(result.clear.length))}.`, ""] : [],
			...linesNote ? [markdown(linesNote), ""] : [],
			markdown(sourcesNote(lists.source, lists.generated)),
			""
		].join("\n"),
		outputs: {
			passed: String(code === PASSED),
			affected: String(affected),
			malicious: String(malicious),
			read: String(checked.read)
		},
		result: {
			passed: code === PASSED,
			verdict,
			fail_severity: failSeverity,
			lists: {
				url: dataUrl,
				generated: lists.generated
			},
			files: files.map(({ name, format, count, note, unread: skipped }) => ({
				name,
				format,
				packages: count,
				...note ? { note } : {},
				...skipped ? { unread: true } : {}
			})),
			read: checked.read,
			on_shieldmap: known,
			affected,
			malicious,
			results: found.map(({ item, at, fails }) => ({
				ecosystem: item.dependency.ecosystem,
				name: item.dependency.name,
				version: item.dependency.version,
				...at,
				severity: item.severity,
				fails,
				labels: item.labels.filter(Boolean),
				advice: asText(item.advice),
				...item.href ? { url: `${SITE_URL}${item.href}` } : {},
				advisories: item.advisories.map((a) => ({
					id: a.id,
					...a.severity ? { severity: a.severity } : {},
					summary: a.summary,
					url: `${SITE_URL}/map/advisory/${a.id}`
				}))
			})),
			not_compared: unsure,
			not_affected: result.clear.map((c) => `${c.dependency.name}@${c.dependency.version}`)
		}
	};
}
/** The one line a run prints when the check did not run. */
var notRun = (message) => printed(`::error title=ShieldMap dependency check did not run::${commandText(oneLine(message))}`);
/** One run of the action. Returns the exit code: 0 passed, 1 a result reached fail-severity, 2 the check did not run in full. */
async function run({ env = process.env, fetch = globalThis.fetch, print = (line) => console.log(line), cwd = process.cwd() } = {}) {
	const write = (file, text) => file && (0, node_fs.appendFileSync)(file, text);
	const workspace = env.GITHUB_WORKSPACE || cwd;
	try {
		const inputs = readInputs(env);
		const result = inputs.output ? resultFile(workspace, inputs.output) : null;
		const outcome = report(readLockfiles(workspace, inputs), await loadLists(inputs.dataUrl, fetch), inputs.failSeverity, inputs.dataUrl);
		outcome.log.forEach(print);
		if (result) {
			const file = (0, node_fs.openSync)(result, node_fs.constants.O_WRONLY | node_fs.constants.O_CREAT | node_fs.constants.O_TRUNC | (node_fs.constants.O_NOFOLLOW ?? 0), 420);
			try {
				(0, node_fs.writeFileSync)(file, `${JSON.stringify(outcome.result, null, 2)}\n`);
			} finally {
				(0, node_fs.closeSync)(file);
			}
		}
		write(env.GITHUB_STEP_SUMMARY, outcome.summary);
		write(env.GITHUB_OUTPUT, Object.entries(outcome.outputs).map(([name, value]) => `${name}=${value}\n`).join(""));
		return outcome.code;
	} catch (error) {
		if (!(error instanceof NotChecked)) throw error;
		print(notRun(error.message));
		write(env.GITHUB_STEP_SUMMARY, `## ShieldMap dependency check\n\n**Not checked.** ${markdown(error.message)}\n`);
		write(env.GITHUB_OUTPUT, "passed=false\n");
		return NOT_CHECKED;
	}
}
// src/lib/shieldmap-check-action-main.ts
run().then((code) => {
	process.exitCode = code;
}, (error) => {
	console.log(notRun(error instanceof Error ? error.message : String(error)));
	process.exitCode = 2;
});
