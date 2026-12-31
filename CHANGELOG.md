# Changelog

## [0.6.3](https://github.com/chrischall/concur-mcp/compare/v0.6.2...v0.6.3) (2026-12-31)


### Bug Fixes

* **deps:** bump @chrischall/mcp-utils to 3.17.2 and fetchproxy to 3.10.1 ([#79](https://github.com/chrischall/concur-mcp/issues/79)) ([47d7707](https://github.com/chrischall/concur-mcp/commit/47d7707fdc89bd455157bc2d053862a74883ebfb))
* **deps:** Bump @fetchproxy/server from 3.9.0 to 3.10.0 in the production-dependencies group ([#77](https://github.com/chrischall/concur-mcp/issues/77)) ([e73c3f1](https://github.com/chrischall/concur-mcp/commit/e73c3f1e78d5e0145602f2ec9cc65537c75e009e))

## [0.6.2](https://github.com/chrischall/concur-mcp/compare/v0.6.1...v0.6.2) (2026-12-23)


### Bug Fixes

* **deps:** bump @chrischall/mcp-utils to 3.17.1 ([#74](https://github.com/chrischall/concur-mcp/issues/74)) ([1e88b57](https://github.com/chrischall/concur-mcp/commit/1e88b57c39cad1601429728217e841e173fa7569))
* **deps:** bump the MCP SDK to 2.6.0 ([#75](https://github.com/chrischall/concur-mcp/issues/75)) ([f5cab92](https://github.com/chrischall/concur-mcp/commit/f5cab9227cd883c916a1b18c99df89b05bd723ed))


### Documentation

* **api:** add the itemization edit operations, GetExistingItemizationForm and UpdateExistingItemization ([#70](https://github.com/chrischall/concur-mcp/issues/70)) ([bc98afe](https://github.com/chrischall/concur-mcp/commit/bc98afeb154638d54cba11387852d7f1350d7e08))
* **skills:** regenerate the setup and context-groups sections of SKILL.md ([#71](https://github.com/chrischall/concur-mcp/issues/71)) ([c4489e1](https://github.com/chrischall/concur-mcp/commit/c4489e1af03de6598f188fbca5bc11b1da892ad3))

## [0.6.1](https://github.com/chrischall/concur-mcp/compare/v0.6.0...v0.6.1) (2026-12-18)


### Bug Fixes

* **deps:** bump @chrischall/mcp-utils from 3.13 to 3.15 ([#68](https://github.com/chrischall/concur-mcp/issues/68)) ([0ce10ec](https://github.com/chrischall/concur-mcp/commit/0ce10ec17ce72eb8a4b020527abcefa7217762c0))

## [0.6.0](https://github.com/chrischall/concur-mcp/compare/v0.5.0...v0.6.0) (2026-12-11)


### Features

* **expenses:** concur_add_itemization — split one receipt into lines (thanks @andygruber) ([#66](https://github.com/chrischall/concur-mcp/issues/66)) ([189b8c9](https://github.com/chrischall/concur-mcp/commit/189b8c93725333222fec189027c761adc882f340))
* **expenses:** set tax pick lists such as a VAT Rate through `fields` (thanks @andygruber) ([#65](https://github.com/chrischall/concur-mcp/issues/65)) ([497dc94](https://github.com/chrischall/concur-mcp/commit/497dc94588dbbb8d82b8fcf83d2a57eaf42b6db0))
* **server:** tell the client how the expense tools fit together, as MCP server instructions ([#61](https://github.com/chrischall/concur-mcp/issues/61)) ([b795e1c](https://github.com/chrischall/concur-mcp/commit/b795e1c069e9ed1ec0c4361b08483c439e3b79bd))


### Bug Fixes

* adopt mcp-utils 3.13 shared kit (brief view, mint hints, bridge port) ([#62](https://github.com/chrischall/concur-mcp/issues/62)) ([b2f31f6](https://github.com/chrischall/concur-mcp/commit/b2f31f60af22a888bf5befddbbd44bec26b9b18f))
* **deps:** Bump @chrischall/mcp-utils from 3.7.2 to 3.9.0 in the production-dependencies group ([#55](https://github.com/chrischall/concur-mcp/issues/55)) ([bcd3730](https://github.com/chrischall/concur-mcp/commit/bcd373003439598c9e39944ae93a1e1c2d680ff5))
* **deps:** Bump the production-dependencies group with 2 updates ([#53](https://github.com/chrischall/concur-mcp/issues/53)) ([ca21b32](https://github.com/chrischall/concur-mcp/commit/ca21b325a576d37ee6e79c972d3e5c462db233af))
* **deps:** Bump the production-dependencies group with 2 updates ([#63](https://github.com/chrischall/concur-mcp/issues/63)) ([ccf155f](https://github.com/chrischall/concur-mcp/commit/ccf155fb93c676a3b12b4e98ea2b6ddb1d362677))
* **deps:** upgrade @modelcontextprotocol/server to 2.5.0 ([#67](https://github.com/chrischall/concur-mcp/issues/67)) ([0912dcf](https://github.com/chrischall/concur-mcp/commit/0912dcfb3e3a9c835ce47ab7737e55c25cc8d66b))
* **expenses:** never resolve an expense type to a category header (thanks @andygruber) ([#64](https://github.com/chrischall/concur-mcp/issues/64)) ([72186fc](https://github.com/chrischall/concur-mcp/commit/72186fc4fba86d5f8f6ba8afc9c3bf0643d650d4))

## [0.5.0](https://github.com/chrischall/concur-mcp/compare/v0.4.1...v0.5.0) (2026-11-07)


### Features

* **receipts:** upload and download receipts on hosted servers ([#47](https://github.com/chrischall/concur-mcp/issues/47)) ([8089148](https://github.com/chrischall/concur-mcp/commit/8089148f832ac5ae94ae017f5805f4ff84d2b03c))


### Bug Fixes

* **deps:** upgrade @chrischall/mcp-utils to 3.7.2 so uploads carry only the file's bytes ([#51](https://github.com/chrischall/concur-mcp/issues/51)) ([ca2b2d0](https://github.com/chrischall/concur-mcp/commit/ca2b2d03774f970c3d12f20fc4bec11117338e4e))


### Documentation

* **receipts:** note the concur_get_receipt output change for upgraders ([#50](https://github.com/chrischall/concur-mcp/issues/50)) ([8074026](https://github.com/chrischall/concur-mcp/commit/8074026f1a3b17ec5cbc7d95cc91c9419b0740b6))

## [0.4.1](https://github.com/chrischall/concur-mcp/compare/v0.4.0...v0.4.1) (2026-11-04)


### Bug Fixes

* **brief:** align the brief view with the fleet contract ([#42](https://github.com/chrischall/concur-mcp/issues/42)) ([e25a056](https://github.com/chrischall/concur-mcp/commit/e25a056ba8734c8929612b6e6641f3d2e27285e7))

## [0.4.0](https://github.com/chrischall/concur-mcp/compare/v0.3.4...v0.4.0) (2026-11-04)


### Features

* context-group hints, a brief view on available expenses and trips ([#40](https://github.com/chrischall/concur-mcp/issues/40)) ([add02ac](https://github.com/chrischall/concur-mcp/commit/add02ac77530e7d77fef4de7356ede7fb3e73489))

## [0.3.4](https://github.com/chrischall/concur-mcp/compare/v0.3.3...v0.3.4) (2026-10-29)


### Bug Fixes

* **deps:** Bump the production-dependencies group with 2 updates ([#35](https://github.com/chrischall/concur-mcp/issues/35)) ([ad9a28c](https://github.com/chrischall/concur-mcp/commit/ad9a28cc7b42ee36b211e9643caf7355e0a81a96))
* **deps:** Bump the production-dependencies group with 2 updates ([#39](https://github.com/chrischall/concur-mcp/issues/39)) ([ff5dabd](https://github.com/chrischall/concur-mcp/commit/ff5dabd52616574f0285615ef8f7d719e3050702))
* **deps:** require @chrischall/mcp-utils 3.4.0 ([#37](https://github.com/chrischall/concur-mcp/issues/37)) ([41187b0](https://github.com/chrischall/concur-mcp/commit/41187b0ba4338a1d84ddd5dd0a2e7024e7c4e404))

## [0.3.3](https://github.com/chrischall/concur-mcp/compare/v0.3.2...v0.3.3) (2026-10-20)


### Bug Fixes

* retry a failed bridge start and scrub session values before truncating ([#33](https://github.com/chrischall/concur-mcp/issues/33)) ([ac82b68](https://github.com/chrischall/concur-mcp/commit/ac82b68c9b666230022ec102993f2d1b1476958c))


### Documentation

* **mint:** add sample prompts for the public catalog ([#30](https://github.com/chrischall/concur-mcp/issues/30)) ([5ce6f9f](https://github.com/chrischall/concur-mcp/commit/5ce6f9f8d5628b91c24722e2af2e7bf3320c4d4a))
* **mint:** fit the catalog summary within 200 characters ([#32](https://github.com/chrischall/concur-mcp/issues/32)) ([e136fab](https://github.com/chrischall/concur-mcp/commit/e136fab6c9d3331488faf99e02b2e7a078ccecf4))

## [0.3.2](https://github.com/chrischall/concur-mcp/compare/v0.3.1...v0.3.2) (2026-10-17)


### Refactor

* **graphql:** read raw GraphQL documents with mcp-utils inspectGraphqlDocument ([#27](https://github.com/chrischall/concur-mcp/issues/27)) ([d8528d7](https://github.com/chrischall/concur-mcp/commit/d8528d797e78e3a4d26a4d5b03a105654f533be4))

## [0.3.1](https://github.com/chrischall/concur-mcp/compare/v0.3.0...v0.3.1) (2026-10-16)


### Bug Fixes

* **deps:** Bump the production-dependencies group with 4 updates ([#23](https://github.com/chrischall/concur-mcp/issues/23)) ([a09ab1b](https://github.com/chrischall/concur-mcp/commit/a09ab1b12cc64c09c505584b9b7632261952c193))
* **receipts:** keep receipt-upload confinement when the server starts in / ([#25](https://github.com/chrischall/concur-mcp/issues/25)) ([c1199d6](https://github.com/chrischall/concur-mcp/commit/c1199d617ce7d5a35a33ab6acf66193acf301422))

## [0.3.0](https://github.com/chrischall/concur-mcp/compare/v0.2.0...v0.3.0) (2026-10-12)


### Features

* **receipts:** add a missing receipt declaration for expenses without a receipt ([#18](https://github.com/chrischall/concur-mcp/issues/18)) ([7dc409a](https://github.com/chrischall/concur-mcp/commit/7dc409aa8d37e4cb0a87a46322509902d77535b8))


### Bug Fixes

* **receipts:** name an existing declaration instead of calling it a receipt image ([#20](https://github.com/chrischall/concur-mcp/issues/20)) ([c7a00d9](https://github.com/chrischall/concur-mcp/commit/c7a00d9273e675f502fa7cda8bdcc1fe18446c41))

## [0.2.0](https://github.com/chrischall/concur-mcp/compare/v0.1.1...v0.2.0) (2026-10-11)


### Features

* **attendees:** search attendees and set them on an expense ([#11](https://github.com/chrischall/concur-mcp/issues/11)) ([c12680e](https://github.com/chrischall/concur-mcp/commit/c12680eec27d67bef68e854f1567c20872b9e78c))
* **expenses:** set standard form fields and foreign-currency amounts ([#13](https://github.com/chrischall/concur-mcp/issues/13)) ([528c767](https://github.com/chrischall/concur-mcp/commit/528c7675790ddab0094bcf379b03b756d901948f))


### Bug Fixes

* **expenses:** check vendor length on every vendor field id ([#16](https://github.com/chrischall/concur-mcp/issues/16)) ([53ecaa6](https://github.com/chrischall/concur-mcp/commit/53ecaa6595d97575a3c0bd6f5ce42643638ad60d))

## [0.1.1](https://github.com/chrischall/concur-mcp/compare/v0.1.0...v0.1.1) (2026-10-09)


### Bug Fixes

* annotate tools truthfully and sync manifests with the served tools ([#9](https://github.com/chrischall/concur-mcp/issues/9)) ([d33f63d](https://github.com/chrischall/concur-mcp/commit/d33f63dccfef2147b4a05283ca465cfdc567fd26))
* declare the plugin MCP config under the mcpServers key Claude Code reads ([#10](https://github.com/chrischall/concur-mcp/issues/10)) ([6b34fe4](https://github.com/chrischall/concur-mcp/commit/6b34fe471edc2100cddb5e58925c5d3554640859))
* **deps:** update @chrischall/mcp-utils to 3.0.0 ([#8](https://github.com/chrischall/concur-mcp/issues/8)) ([3505d1e](https://github.com/chrischall/concur-mcp/commit/3505d1e89784f9367b7a9a4f7da9b7520f5d8418))
* **reports:** use the local date and refuse writes on a partial report read ([#4](https://github.com/chrischall/concur-mcp/issues/4)) ([1595386](https://github.com/chrischall/concur-mcp/commit/1595386e1cf04de688e19e2d67e8e7f72810a485))

## 0.1.0 (2026-10-08)


### Features

* SAP Concur expense, receipt and travel tools ([#1](https://github.com/chrischall/concur-mcp/issues/1)) ([7c0284b](https://github.com/chrischall/concur-mcp/commit/7c0284b9d4e9ce64ac9d2e5457062165311818c7))
