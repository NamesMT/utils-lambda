# Changelog


## v0.1.9

[compare changes](https://github.com/NamesMT/utils-lambda/compare/v0.1.8...v0.1.9)

### 🩹 Fixes

- Preserve opaque and non-UTF-8 Lambda bodies across gzip and Brotli decoding ([f48cc85](https://github.com/NamesMT/utils-lambda/commit/f48cc85))
- Drop the type-only AWS SDK dependency ([2ee6132](https://github.com/NamesMT/utils-lambda/commit/2ee6132))
- Read method and path from V1 events that carry rawPath ([086b835](https://github.com/NamesMT/utils-lambda/commit/086b835))
- Cap gzip at level 9 when a higher Brotli level is requested ([0e52439](https://github.com/NamesMT/utils-lambda/commit/0e52439))
- **types:** Include rawQueryString in the minimal event context ([d655170](https://github.com/NamesMT/utils-lambda/commit/d655170))
- Parse compressed text of any media type again ([15507e1](https://github.com/NamesMT/utils-lambda/commit/15507e1))

### 📖 Documentation

- Explain missing Accept-Encoding, failed invocations and Lattice paths ([7c18b10](https://github.com/NamesMT/utils-lambda/commit/7c18b10))
- Remove dead pointers ([ed0f4ac](https://github.com/NamesMT/utils-lambda/commit/ed0f4ac))

### 🤖 CI

- Check npm provenance metadata and support guarded publish-only retries ([d3a12cb](https://github.com/NamesMT/utils-lambda/commit/d3a12cb))
- Update Node actions and limit checkout credentials to read-only fetches ([3627067](https://github.com/NamesMT/utils-lambda/commit/3627067))

### ❤️ Contributors

- Trung Dang ([@NamesMT](https://github.com/NamesMT))

## v0.1.8

[compare changes](https://github.com/NamesMT/utils-lambda/compare/v0.1.7...v0.1.8)

### 🩹 Fixes

- **release:** Validate canonical versions and order prereleases with semver ([cb40594](https://github.com/NamesMT/utils-lambda/commit/cb40594))
- **release:** Validate notes before pushing the commit and tag atomically ([8fd9cf6](https://github.com/NamesMT/utils-lambda/commit/8fd9cf6))
- Negotiate compression once and respect encoding exclusions and header casing ([0da611b](https://github.com/NamesMT/utils-lambda/commit/0da611b))
- Keep response length and cache variants correct after compression ([bb2e3ed](https://github.com/NamesMT/utils-lambda/commit/bb2e3ed))
- Handle empty, identity and opaque Lambda response bodies consistently ([6d364f5](https://github.com/NamesMT/utils-lambda/commit/6d364f5))
- Rebuild distribution files when packing local tarballs ([f3c4594](https://github.com/NamesMT/utils-lambda/commit/f3c4594))
- Mark GitHub prereleases and publish them to npm next ([3840e74](https://github.com/NamesMT/utils-lambda/commit/3840e74))

### 📖 Documentation

- Add the working-method, conciseness and user-docs rules ([6d98715](https://github.com/NamesMT/utils-lambda/commit/6d98715))
- Fix an invented command in AGENTS.md ([dc651b2](https://github.com/NamesMT/utils-lambda/commit/dc651b2))
- Add the three-tier docs convention ([1745607](https://github.com/NamesMT/utils-lambda/commit/1745607))
- **agent:** Canonical section names and order, and the method inline ([f292728](https://github.com/NamesMT/utils-lambda/commit/f292728))
- **agents:** Bound code-comment length, not just its topic ([8a54e4b](https://github.com/NamesMT/utils-lambda/commit/8a54e4b))
- Re-baseline agent docs onto canonical blocks ([251ba0f](https://github.com/NamesMT/utils-lambda/commit/251ba0f))

### 🏡 Chore

- **devcontainer:** Migrate pnpm store mount to XDG ~/.local/share/pnpm ([18bf1e1](https://github.com/NamesMT/utils-lambda/commit/18bf1e1))

### ✅ Tests

- **release:** Distinguish invalid versions from non-increasing updates ([2ad8ac4](https://github.com/NamesMT/utils-lambda/commit/2ad8ac4))

### ❤️ Contributors

- Trung Dang ([@NamesMT](https://github.com/NamesMT))
- Codex
- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.1.7

[compare changes](https://github.com/NamesMT/utils-lambda/compare/v0.1.6...v0.1.7)

### 📖 Documentation

- Add npm metadata and correct repository URL casing ([ce0c2b4](https://github.com/NamesMT/utils-lambda/commit/ce0c2b4))

### 🏡 Chore

- **devcontainer:** Migrate from Alpine (musl) to Arch (glibc) image ([5011354](https://github.com/NamesMT/utils-lambda/commit/5011354))
- **devcontainer:** Bootstrap pnpm via corepack when missing ([8469ca6](https://github.com/NamesMT/utils-lambda/commit/8469ca6))

### 🤖 CI

- **release:** Dispatch releases by hand and add an AGENTS.md ([be5bd6e](https://github.com/NamesMT/utils-lambda/commit/be5bd6e))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.1.6

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.1.5...v0.1.6)

### 🚀 Enhancements

- Add VPC Lattice event types ([c012f9c](https://github.com/namesmt/utils-lambda/commit/c012f9c))

### 📦 Build

- ⚠️  Migrate to tsdown with native import maps ([ad631bc](https://github.com/namesmt/utils-lambda/commit/ad631bc))

### 🤖 CI

- Add CI workflow ([e76b63f](https://github.com/namesmt/utils-lambda/commit/e76b63f))

#### ⚠️ Breaking Changes

- ⚠️  Migrate to tsdown with native import maps ([ad631bc](https://github.com/namesmt/utils-lambda/commit/ad631bc))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.1.5

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.1.4...v0.1.5)

### 🩹 Fixes

- Resolve PickDeep type regression and add test suite ([e412aab](https://github.com/namesmt/utils-lambda/commit/e412aab))
- Use relative paths (drop deprecated `baseUrl`) ([9d5b373](https://github.com/namesmt/utils-lambda/commit/9d5b373))

### 🏡 Chore

- Migrate to pnpm 12 ([887b1ad](https://github.com/namesmt/utils-lambda/commit/887b1ad))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.1.4

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.1.3...v0.1.4)

### 🏡 Chore

- Housekeep ([873d760](https://github.com/namesmt/utils-lambda/commit/873d760))

### 🎨 Styles

- Apply lint fixes ([cc14d27](https://github.com/namesmt/utils-lambda/commit/cc14d27))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v0.1.3

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.1.2...v0.1.3)

### 🏡 Chore

- Update deps, housekeeping ([4c470f9](https://github.com/namesmt/utils-lambda/commit/4c470f9))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.1.2

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.1.1...v0.1.2)

### 🏡 Chore

- Housekeeping ([88928f2](https://github.com/namesmt/utils-lambda/commit/88928f2))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.1.1

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.1.0...v0.1.1)

### 🏡 Chore

- Accept broader range of `@namesmt/utils` ([6416e5b](https://github.com/namesmt/utils-lambda/commit/6416e5b))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.1.0

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.0.3...v0.1.0)

## v0.0.3

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.0.2...v0.0.3)

### 💅 Refactors

- Remove unneeded bit ([0631691](https://github.com/namesmt/utils-lambda/commit/0631691))

### 🏡 Chore

- Update deps, lockfile ([fea6003](https://github.com/namesmt/utils-lambda/commit/fea6003))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.0.2

[compare changes](https://github.com/namesmt/utils-lambda/compare/v0.0.1...v0.0.2)

### 🏡 Chore

- Bump version ([f9aa39a](https://github.com/namesmt/utils-lambda/commit/f9aa39a))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

## v0.0.1


### 🏡 Chore

- MVP ([a432f55](https://github.com/namesmt/utils-lambda/commit/a432f55))
- Fix links ([3c3d0b6](https://github.com/namesmt/utils-lambda/commit/3c3d0b6))

### ❤️ Contributors

- NamesMT ([@NamesMT](http://github.com/NamesMT))

