# The commands a contributor types. Continuous integration runs the same ones
# (.github/workflows/ci.yml). Rules: docs/contributing/development.md.

# The YAML 1.2 parser that the fixture check loads valid documents with (MIT license).
RUAMEL := ruamel.yaml==0.19.1

.DEFAULT_GOAL := help
.PHONY: help check fmt fmt-check lint fuzz test test-rust test-tools test-typescript licenses licenses-npm actions docs rustdoc docs-follow fixtures content xml assets repositories boundaries agent-kit hooks

help: ## List the commands
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-10s %s\n", $$1, $$2}'

check: fmt-check lint test licenses actions docs rustdoc docs-follow showroom-follow fixtures content xml assets repositories boundaries ## Run every check of continuous integration

fmt: ## Format the Rust code
	cargo fmt --all

fmt-check: ## Fail if the Rust code is not formatted
	cargo fmt --all --check

lint: ## Run clippy, with warnings as errors, natively and for the browser
	cargo clippy --workspace --all-targets -- -D warnings
	cargo clippy -p lcl-wasm --target wasm32-unknown-unknown -- -D warnings

test: test-rust test-tools test-typescript ## Run all tests

test-rust:
	cargo test --workspace

# A long run of the fuzzer of design 1, verification 4. `make check` runs 1,500 mutants;
# this runs 200,000 from a seed of the clock, printed so a failure can be run again.
fuzz: ## Run the fuzzer of the compiler for 200,000 mutants
	LCL_FUZZ_ITERATIONS=$${LCL_FUZZ_ITERATIONS:-200000} LCL_FUZZ_SEED=$${LCL_FUZZ_SEED:-$$(date +%s)} \
		cargo test --release -p lcl --test fuzz -- --nocapture

test-tools:
	uv run --with pytest --with $(RUAMEL) python -m pytest -q tools

# The TypeScript workspace: the generated contracts match the schema, the types check, and
# the tests of the runtime and the renderer pass, and the offline showroom builds. The tests
# build plans with the command line.
test-typescript:
	pnpm install --frozen-lockfile --silent
	pnpm -s contracts:check
	pnpm -s offline:check
	pnpm -s tokens:check
	pnpm -s studio:check
	pnpm -s typecheck
	pnpm -s test
	pnpm -s showroom

actions: ## Check that every action of the workflows is pinned by the hash of a commit
	uv run python tools/check_actions.py

licenses: licenses-npm ## Check the licenses of the Rust and npm dependencies, and the advisories and sources of the Rust ones
	cargo deny check

licenses-npm:
	pnpm install --frozen-lockfile --silent
	uv run python tools/check_npm_licenses.py

docs: ## Check the documents against the documentation standard
	uv run python tools/check_docs.py --strict

rustdoc: ## Build the documentation of the Rust code, with warnings as errors
	RUSTDOCFLAGS="-D warnings" cargo doc --workspace --no-deps

# The commits of this branch since it left develop. On develop the range is empty.
docs-follow: ## Fail if a feat, fix or perf commit of the branch changes no page under docs/
	@base=$$(git merge-base develop HEAD 2>/dev/null || git rev-parse HEAD); \
	uv run python tools/check_docs_follow.py --range "$$base..HEAD"

# The owner's rule: a creation or a correction of what a person sees updates the showroom.
showroom-follow: ## Fail if a feat or fix commit of a visible scope leaves the showroom as it was
	@base=$$(git merge-base develop HEAD 2>/dev/null || git rev-parse HEAD); \
	uv run python tools/check_showroom_follow.py --range "$$base..HEAD"

fixtures: ## Check the language fixtures, their expected diagnostics, the reference of codes and where each file of XML finds its XSD
	uv run --with $(RUAMEL) python tools/check_fixtures.py --yaml --reference --locations

# Rule 1 of docs/architecture/monorepo.md: every file of content compiles, and is written
# in the canonical form.
content: ## Validate and format-check every document under libraries/ and examples/
	cargo run -q -p lonely-chart -- validate libraries
	cargo run -q -p lonely-chart -- fmt --check libraries
	cargo run -q -p lonely-chart -- validate examples
	cargo run -q -p lonely-chart -- fmt --check examples

# Decision record 39: the XSD of LCL is the normative contract of a document of XML. Every
# document of XML of the repository validates against it with xmllint of libxml2 (MIT
# license), the fixtures that are invalid on purpose apart: those of tests/fixtures/xml/invalid/
# and the invalid fixtures whose expected.json says "xsd": "refuses", an error the XSD says
# too. Decision record 45: every manifest of an asset set validates against the XSD of a
# manifest, its own.
XSD_REFUSES := $(patsubst %/expected.json,:!%/,$(shell grep -l '"xsd": "refuses"' tests/fixtures/invalid/*/expected.json))
xml: ## Validate every file of XML of the repository against its XSD with xmllint: documents of LCL and asset manifests
	git ls-files -z -- '*.lcl.xml' ':!tests/fixtures/xml/invalid/' $(XSD_REFUSES) | \
		xargs -0 xmllint --noout --nonet --schema packages/contracts/lcl-1.0.xsd
	git ls-files -z -- '*/manifest.xml' | \
		xargs -0 xmllint --noout --nonet --schema packages/contracts/asset-manifest-1.0.xsd

# The sample repositories that the analyzers read run and check: their tests pass and their
# types check with the workspace's TypeScript (design 26).
boundaries: ## Check that the compiler and its WebAssembly build depend on no crate of discovery, which compiles C
	@if cargo tree -p lcl -p lcl-wasm -e normal,build --prefix none | grep -E '^(tree-sitter|cc |lcl-discover)'; then \
		echo "The compiler or its WebAssembly build depends on a crate of discovery: only apps/cli may (design 26)."; exit 1; \
	else echo "The compiler and its WebAssembly build depend on no crate of discovery."; fi

repositories: ## Run the tests of the sample repositories under examples/repositories/ and check their types
	cd examples/repositories/payment-platform && node --test
	pnpm exec tsc -p examples/repositories/payment-platform/tsconfig.json
	cd examples/repositories/lending-library && node --test
	pnpm exec tsc -p examples/repositories/lending-library/tsconfig.json

# Rule 2 of docs/architecture/monorepo.md: every asset has a manifest entry with a license,
# and every SVG holds only shapes that take their color from the theme.
assets: ## Check the manifests and files of the asset sets under libraries/assets/
	uv run --with $(RUAMEL) python tools/check_content.py --reference docs/reference/assets.md --reference docs/reference/icon-catalog.md --reference docs/reference/badge-catalog.md --reference docs/reference/logo-catalog.md --reference docs/reference/cloud-catalog.md

# Design 29, Contract 6: every skill of apps/agent-kit/ has its front matter and sections,
# carries the four rules in their words, and names only tools the server's `tools/list`
# offers; the manifests parse and start the server. `make test` runs it with the other
# tests, so `make check` does; this runs it alone.
agent-kit: ## Check the kit for agents against its rules and the tools the server offers
	cargo test -p lonely-chart --test agent_kit

hooks: ## Install the hook that checks commit messages
	git config core.hooksPath .githooks
