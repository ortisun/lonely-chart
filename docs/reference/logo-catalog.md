---
title: "The logo catalog"
type: reference
area: reference
date: 2026-12-12
summary: "Every logo of lonely-chart/logos, the trademarks of their owners outside the project's licenses: its identifier, its product and its tags, and the logos under restrictive terms."
---

# The logo catalog

This page lists every logo of the asset set `lonely-chart/logos`: the logo of each product that
[Simple Icons](https://simpleicons.org) 16.40.0 holds, drawn in its brand color. **The logos
are trademarks of their owners, and they are outside the project's licenses**: the code of
lonely-chart is under MIT and its content under CC0 1.0, and this set is under neither
([decision record 43](../architecture/decisions/0043-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)).
The list is complete: `make assets` compares its rows with the set's manifest, in the same
order. How a document places a logo, and the rules every set follows, are in
[the asset sets](assets.md#lonely-chartlogos-the-logo-of-a-product).

## How to read an entry

Each row gives the identifier a document writes after the alias of the set, as
`asset: logos.postgresql`; the product's name, which is also the drawing's title and what a
screen reader says; and the words the drawer finds it by. The identifiers are those of
[the badge catalog](badge-catalog.md), so `logos.postgresql` and `badges.postgresql` name one
product.

```yaml
imports:
  - {assets: lonely-chart/logos, version: 0.1.0}
views:
  - id: stack
    kind: canvas
    appearances:
      - {id: db, asset: logos.postgresql, at: [100, 100], size: [64, 64]}
```

A logo is drawn in its owner's color, never in the theme's, so it takes no `color` and no
`stroke-width` (`LCL-R061`). Where its color would vanish on the canvas, it stands on a plate
([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)).

## Before you publish a story with logos

*   **Read the owner's rules.** The manifest gives their address under `guidelines` for the
    logos whose owners publish them, and the origin of each drawing under `source`. Using a
    logo to refer to its product is what most of those rules allow; a logo that suggests the
    owner endorses the story is not.
*   **Show the attribution** of a logo under a Creative Commons license with attribution:
    the manifest records its text under `attribution`.
*   **Check the logos under restrictive terms**, in the table below. Their licenses ask what
    the project's own content never asks: to share alike, not to sell, not to change, or the
    terms of the GPL. A story that shows one may have to follow those terms.
*   **The notice** of the set, [`libraries/assets/logos/LICENSE`](../../libraries/assets/logos/LICENSE),
    lists every logo by the license Simple Icons records for it.

## The logos under restrictive terms

<!-- The logos under restrictive terms, written by tools/import_logos.py. -->

| Logo | Product | License |
|---|---|---|
| `logos.akaunting` | Akaunting | GPL-3.0-only |
| `logos.anki` | Anki | AGPL-3.0-only |
| `logos.appmanager` | AppManager | GPL-3.0-or-later |
| `logos.bioconductor` | Bioconductor | CC-BY-SA-4.0 |
| `logos.canonical` | Canonical | CC-BY-SA-3.0 |
| `logos.cocoapods` | CocoaPods | CC-BY-NC-4.0 |
| `logos.debian` | Debian | CC-BY-SA-3.0 |
| `logos.deluge` | Deluge | GPL-3.0-only |
| `logos.devuan` | Devuan | CC-BY-SA-4.0 |
| `logos.dicebear` | DiceBear | CC-BY-SA-4.0 |
| `logos.dolibarr` | Dolibarr | CC-BY-SA-4.0 |
| `logos.f-droid` | F-Droid | CC-BY-SA-3.0 |
| `logos.fish-shell` | fish shell | GPL-2.0-only |
| `logos.floorp` | Floorp | CC-BY-SA-4.0 |
| `logos.forgejo` | Forgejo | CC-BY-SA-4.0 |
| `logos.freecodecamp` | freeCodeCamp | CC-BY-SA-4.0 |
| `logos.freedesktop-org` | freedesktop.org | GPL-2.0-or-later |
| `logos.gamebanana` | GameBanana | CC-BY-NC-ND-4.0 |
| `logos.garuda-linux` | Garuda Linux | GPL-3.0-only |
| `logos.gentoo` | Gentoo | CC-BY-SA-2.5 |
| `logos.gimp` | GIMP | CC-BY-SA-4.0 |
| `logos.gnu` | GNU | CC-BY-SA-2.0 |
| `logos.gnu-emacs` | GNU Emacs | GPL-2.0-or-later |
| `logos.gnu-privacy-guard` | GNU Privacy Guard | GPL-3.0-or-later |
| `logos.greasy-fork` | Greasy Fork | GPL-3.0-only |
| `logos.gtk` | GTK | CC-BY-SA-3.0 |
| `logos.hedgedoc` | HedgeDoc | AGPL-3.0-or-later |
| `logos.inkscape` | Inkscape | CC-BY-SA-3.0 |
| `logos.iota` | IOTA | CC-BY-SA-4.0 |
| `logos.ipfs` | IPFS | CC-BY-SA-3.0 |
| `logos.jenkins` | Jenkins | CC-BY-SA-3.0 |
| `logos.jpeg` | JPEG | CC-BY-ND-4.0 |
| `logos.kicad` | KiCad | GPL-3.0-or-later |
| `logos.kitty` | kitty | GPL-3.0-only |
| `logos.kiwix` | Kiwix | CC-BY-SA-4.0 |
| `logos.let-s-encrypt` | Let's Encrypt | CC-BY-NC-4.0 |
| `logos.luanti` | Luanti | CC-BY-SA-3.0 |
| `logos.maas` | MAAS | CC-BY-SA-3.0 |
| `logos.mercurial` | Mercurial | GPL-2.0-or-later |
| `logos.minds` | Minds | CC-BY-SA-4.0 |
| `logos.misskey` | Misskey | CC-BY-NC-SA-4.0 |
| `logos.monero` | Monero | CC-BY-SA-4.0 |
| `logos.monkeytype` | Monkeytype | GPL-3.0-only |
| `logos.mx-linux` | MX Linux | GPL-3.0-only |
| `logos.neovim` | Neovim | CC-BY-SA-3.0 |
| `logos.niri` | niri | CC-BY-SA-4.0 |
| `logos.nodebb` | NodeBB | CC-BY-NC-4.0 |
| `logos.open-source-hardware` | Open Source Hardware | CC-BY-SA-4.0 |
| `logos.openbao` | OpenBao | CC-BY-SA-4.0 |
| `logos.oshkosh` | Oshkosh | CC-BY-SA-4.0 |
| `logos.pandoc` | Pandoc | CC-BY-SA-4.0 |
| `logos.peertube` | PeerTube | CC-BY-SA-4.0 |
| `logos.php` | PHP | CC-BY-SA-4.0 |
| `logos.pycqa` | PyCQA | CC-BY-NC-ND-4.0 |
| `logos.quicklook` | QuickLook | GPL-3.0-or-later |
| `logos.r` | R | CC-BY-SA-4.0 |
| `logos.redmine` | Redmine | CC-BY-SA-2.5 |
| `logos.robot-framework` | Robot Framework | CC-BY-NC-SA-4.0 |
| `logos.rocky-linux` | Rocky Linux | CC-BY-SA-4.0 |
| `logos.rubocop` | RuboCop | CC-BY-NC-4.0 |
| `logos.ruby` | Ruby | CC-BY-SA-2.5 |
| `logos.rust` | Rust | CC-BY-SA-4.0 |
| `logos.sagemath` | SageMath | CC-BY-SA-4.0 |
| `logos.sass` | Sass | CC-BY-NC-SA-3.0 |
| `logos.sidekiq` | Sidekiq | CC-BY-SA-4.0 |
| `logos.slint` | Slint | CC-BY-ND-4.0 |
| `logos.snapcraft` | Snapcraft | CC-BY-SA-3.0 |
| `logos.softcatala` | Softcatalà | CC-BY-SA-4.0 |
| `logos.spacemacs` | Spacemacs | CC-BY-SA-4.0 |
| `logos.svg` | SVG | CC-BY-SA-4.0 |
| `logos.tauri` | Tauri | CC-BY-NC-ND-4.0 |
| `logos.vue-js` | Vue.js | CC-BY-NC-SA-4.0 |
| `logos.weblate` | Weblate | GPL-3.0-only |
| `logos.zig` | Zig | CC-BY-SA-4.0 |
| `logos.zola` | Zola | CC-BY-SA-4.0 |

<!-- The end of the logos under restrictive terms. -->

## The logos

<!-- The rows of lonely-chart/logos, written by tools/import_logos.py. -->

### lonely-chart/logos 0.1.0

| Identifier | Title | Tags |
|---|---|---|
| `a-frame` | A-Frame | logo |
| `ab-download-manager` | AB Download Manager | logo, abdm |
| `abb` | ABB | logo |
| `abbott` | Abbott | logo |
| `abbvie` | Abbvie | logo |
| `about-me` | about.me | logo |
| `abstract` | Abstract | logo |
| `abuse-ch` | abuse.ch | logo |
| `academia` | Academia | logo |
| `accenture` | Accenture | logo |
| `accusoft` | Accusoft | logo |
| `accuweather` | AccuWeather | logo |
| `acer` | Acer | logo |
| `acm` | ACM | logo |
| `acode` | Acode | logo |
| `actigraph` | ActiGraph | logo |
| `activeloop` | Activeloop | logo |
| `activision` | Activision | logo |
| `activitypub` | ActivityPub | logo |
| `actix` | Actix | logo |
| `actual-budget` | Actual Budget | logo |
| `acura` | Acura | logo |
| `ada` | Ada | logo |
| `adafruit` | Adafruit | logo |
| `adaway` | AdAway | logo |
| `adblock` | AdBlock | logo |
| `adblock-plus` | Adblock Plus | logo |
| `addy-io` | addy.io | logo |
| `adguard` | AdGuard | logo |
| `adidas` | Adidas | logo |
| `adminer` | Adminer | logo |
| `adonisjs` | AdonisJS | logo |
| `adp` | ADP | logo |
| `adroll` | Adroll | logo |
| `advent-of-code` | Advent Of Code | logo |
| `adyen` | Adyen | logo |
| `aegis-authenticator` | Aegis Authenticator | logo |
| `aeroflot` | Aeroflot | logo |
| `aeromexico` | Aeroméxico | logo |
| `afdian` | AFDIAN | logo |
| `affine` | AFFiNE | logo |
| `afterpay` | Afterpay | logo |
| `aftership` | AfterShip | logo |
| `agent-skills` | Agent Skills | logo |
| `agora` | Agora | logo |
| `ai-dungeon` | AI Dungeon | logo |
| `ai-sdk` | AI SDK | logo |
| `aib` | AIB | logo, allied-irish-banks |
| `aiohttp` | AIOHTTP | logo |
| `aiqfome` | Aiqfome | logo |
| `air-canada` | Air Canada | logo |
| `air-china` | Air China | logo |
| `air-france` | Air France | logo |
| `air-india` | Air India | logo |
| `air-serbia` | Air Serbia | logo |
| `air-transat` | Air Transat | logo |
| `airasia` | AirAsia | logo |
| `airbnb` | Airbnb | logo |
| `airbrake` | Airbrake | logo |
| `airbus` | Airbus | logo |
| `airbyte` | Airbyte | logo |
| `aircall` | Aircall | logo |
| `airplay-audio` | AirPlay Audio | logo |
| `airplay-video` | AirPlay Video | logo |
| `airtable` | Airtable | logo |
| `airtel` | Airtel | logo |
| `ajv` | Ajv | logo |
| `akamai` | Akamai | logo |
| `akasa-air` | Akasa Air | logo |
| `akaunting` | Akaunting | logo |
| `akiflow` | Akiflow | logo |
| `alacritty` | Alacritty | logo |
| `alamy` | Alamy | logo |
| `albert-heijn` | Albert Heijn | logo |
| `album-of-the-year` | Album of the Year | logo |
| `alby` | Alby | logo |
| `alchemy` | Alchemy | logo |
| `aldi-nord` | Aldi Nord | logo |
| `aldi-sud` | Aldi Süd | logo |
| `alfred` | Alfred | logo |
| `algolia` | Algolia | logo |
| `algorand` | Algorand | logo |
| `alibaba-cloud` | Alibaba Cloud | logo |
| `alibaba-com` | Alibaba.com | logo |
| `alienware` | Alienware | logo |
| `aliexpress` | AliExpress | logo |
| `alipay` | Alipay | logo |
| `alist` | AList | logo |
| `allegro` | Allegro | logo |
| `alliedmodders` | AlliedModders | logo |
| `alltrails` | AllTrails | logo |
| `almalinux` | AlmaLinux | logo |
| `alphaxiv` | alphaXiv | logo |
| `alpine-js` | Alpine.js | logo |
| `alpine-linux` | Alpine Linux | logo |
| `alternativeto` | AlternativeTo | logo |
| `alwaysdata` | Alwaysdata | logo |
| `amd` | AMD | logo |
| `ameba` | Ameba | logo, ameba-blog, ameblo |
| `american-airlines` | American Airlines | logo |
| `american-express` | American Express | logo |
| `amg` | AMG | logo |
| `amp` | AMP | logo |
| `amul` | Amul | logo |
| `ana` | ANA | logo |
| `anaconda` | Anaconda | logo |
| `analogue` | Analogue | logo |
| `andela` | Andela | logo |
| `android` | Android | logo |
| `android-auto` | Android Auto | logo |
| `android-studio` | Android Studio | logo |
| `angular` | Angular | logo |
| `anichart` | AniChart | logo |
| `anilist` | AniList | logo |
| `animal-planet` | Animal Planet | logo |
| `anime-js` | Anime.js | logo |
| `ankermake` | AnkerMake | logo |
| `anki` | Anki | logo |
| `ansible` | Ansible | logo |
| `answer` | Answer | logo |
| `ansys` | Ansys | logo |
| `ant-design` | Ant Design | logo |
| `anta` | Anta | logo |
| `antena-3` | Antena 3 | logo |
| `antennapod` | AntennaPod | logo |
| `anthropic` | Anthropic | logo |
| `antv` | AntV | logo |
| `anycubic` | Anycubic | logo |
| `anydesk` | AnyDesk | logo |
| `anytype` | Anytype | logo |
| `apache` | Apache | logo |
| `apache-airflow` | Apache Airflow | logo |
| `apache-ant` | Apache Ant | logo |
| `apache-arrow` | Apache Arrow | logo |
| `apache-avro` | Apache Avro | logo |
| `apache-cassandra` | Apache Cassandra | logo |
| `apache-cloudstack` | Apache CloudStack | logo |
| `apache-cordova` | Apache Cordova | logo |
| `apache-couchdb` | Apache CouchDB | logo |
| `apache-dolphinscheduler` | Apache DolphinScheduler | logo |
| `apache-doris` | Apache Doris | logo |
| `apache-druid` | Apache Druid | logo |
| `apache-echarts` | Apache ECharts | logo |
| `apache-flink` | Apache Flink | logo |
| `apache-freemarker` | Apache FreeMarker | logo |
| `apache-groovy` | Apache Groovy | logo |
| `apache-guacamole` | Apache Guacamole | logo |
| `apache-hadoop` | Apache Hadoop | logo |
| `apache-hbase` | Apache HBase | logo |
| `apache-hive` | Apache Hive | logo |
| `apache-jmeter` | Apache JMeter | logo |
| `apache-kafka` | Apache Kafka | logo |
| `apache-kylin` | Apache Kylin | logo |
| `apache-lucene` | Apache Lucene | logo |
| `apache-maven` | Apache Maven | logo |
| `apache-netbeans-ide` | Apache NetBeans IDE | logo |
| `apache-nifi` | Apache NiFi | logo |
| `apache-openoffice` | Apache OpenOffice | logo |
| `apache-parquet` | Apache Parquet | logo |
| `apache-pdfbox` | Apache PDFBox | logo |
| `apache-pulsar` | Apache Pulsar | logo |
| `apache-rocketmq` | Apache RocketMQ | logo |
| `apache-solr` | Apache Solr | logo |
| `apache-spark` | Apache Spark | logo |
| `apache-storm` | Apache Storm | logo |
| `apache-superset` | Apache Superset | logo |
| `apache-tomcat` | Apache Tomcat | logo |
| `aparat` | Aparat | logo |
| `apifox` | Apifox | logo |
| `apm-terminals` | APM Terminals | logo |
| `apollo-graphql` | Apollo GraphQL | logo |
| `apostrophe` | Apostrophe | logo |
| `app-store` | App Store | logo |
| `appgallery` | AppGallery | logo, huawei-appgallery |
| `appian` | Appian | logo |
| `appimage` | AppImage | logo |
| `appium` | Appium | logo |
| `apple` | Apple | logo |
| `apple-arcade` | Apple Arcade | logo |
| `apple-music` | Apple Music | logo |
| `apple-news` | Apple News | logo |
| `apple-pay` | Apple Pay | logo |
| `apple-podcasts` | Apple Podcasts | logo |
| `apple-tv` | Apple TV | logo |
| `appmanager` | AppManager | logo |
| `appsignal` | AppSignal | logo |
| `appsmith` | Appsmith | logo |
| `appveyor` | AppVeyor | logo |
| `appwrite` | Appwrite | logo |
| `aqua` | Aqua | logo |
| `aral` | ARAL | logo |
| `arangodb` | ArangoDB | logo |
| `arc` | Arc | logo |
| `arcgis` | ArcGIS | logo |
| `arch-linux` | Arch Linux | logo |
| `archicad` | Archicad | logo |
| `archive-of-our-own` | Archive of Our Own | logo |
| `ardour` | Ardour | logo |
| `arduino` | Arduino | logo |
| `argo` | Argo | logo |
| `argos` | Argos | logo |
| `ariakit` | Ariakit | logo |
| `ark-ecosystem` | ARK Ecosystem | logo |
| `arlo` | Arlo | logo |
| `arm` | Arm | logo |
| `arm-keil` | Arm Keil | logo |
| `ars-technica` | Ars Technica | logo |
| `artifact-hub` | Artifact Hub | logo |
| `artix-linux` | Artix Linux | logo |
| `artstation` | ArtStation | logo |
| `arxiv` | arXiv | logo |
| `asahi-linux` | Asahi Linux | logo |
| `asana` | Asana | logo |
| `asciidoctor` | Asciidoctor | logo |
| `asciinema` | asciinema | logo |
| `asda` | ASDA | logo |
| `aseprite` | Aseprite | logo |
| `aspire` | Aspire | logo |
| `assemblyscript` | AssemblyScript | logo |
| `asterisk` | Asterisk | logo |
| `aston-martin` | Aston Martin | logo |
| `astra` | Astra | logo |
| `astral` | Astral | logo |
| `astro` | Astro | logo |
| `asus` | ASUS | logo |
| `at-and-t` | AT&T | logo |
| `atari` | Atari | logo |
| `atlasos` | AtlasOS | logo |
| `atlassian` | Atlassian | logo |
| `atomgit` | AtomGit | logo |
| `auchan` | Auchan | logo |
| `audacity` | Audacity | logo |
| `audi` | Audi | logo |
| `audible` | Audible | logo |
| `audio-technica` | Audio-Technica | logo |
| `audiobookshelf` | Audiobookshelf | logo |
| `audioboom` | Audioboom | logo |
| `audiomack` | Audiomack | logo |
| `aurelia` | Aurelia | logo |
| `autentique` | Autentique | logo |
| `auth0` | Auth0 | logo |
| `authelia` | Authelia | logo |
| `authentik` | Authentik | logo |
| `autocad` | AutoCAD | logo |
| `autocannon` | AutoCannon | logo |
| `autodesk` | Autodesk | logo |
| `autodesk-maya` | Autodesk Maya | logo |
| `autodesk-revit` | Autodesk Revit | logo |
| `autohotkey` | AutoHotkey | logo |
| `autoit` | AutoIt | logo |
| `automattic` | Automattic | logo |
| `autoprefixer` | Autoprefixer | logo |
| `autozone` | AutoZone | logo |
| `avajs` | avajs | logo |
| `avaloniaui` | AvaloniaUI | logo |
| `avast` | Avast | logo |
| `avianca` | avianca | logo |
| `avira` | Avira | logo |
| `avm` | AVM | logo |
| `await` | Await | logo |
| `awesome-lists` | Awesome Lists | logo |
| `awesomewm` | awesomeWM | logo |
| `awwwards` | Awwwards | logo |
| `axios` | Axios | logo |
| `axis-bank` | Axis Bank | logo |
| `b-and-r-automation` | B&R Automation | logo |
| `b4x` | B4X | logo |
| `babel` | Babel | logo |
| `babelio` | Babelio | logo |
| `babylon-js` | Babylon.js | logo |
| `backblaze` | Backblaze | logo |
| `backbone` | Backbone | logo |
| `backbone-js` | Backbone.js | logo |
| `backendless` | Backendless | logo |
| `backstage` | Backstage | logo |
| `backstage-casting` | Backstage | logo |
| `badoo` | Badoo | logo |
| `baidu` | Baidu | logo |
| `bakalari` | Bakaláři | logo |
| `bamboo` | Bamboo | logo |
| `bambu-lab` | Bambu Lab | logo |
| `bandcamp` | Bandcamp | logo |
| `bandlab` | BandLab | logo |
| `bandsintown` | Bandsintown | logo |
| `bank-of-america` | Bank of America | logo |
| `barclays` | Barclays | logo |
| `baremetrics` | Baremetrics | logo |
| `barmenia` | Barmenia | logo |
| `base-ui` | Base UI | logo |
| `basecamp` | Basecamp | logo |
| `baserow` | Baserow | logo |
| `basic-attention-token` | Basic Attention Token | logo, bat |
| `bastyon` | Bastyon | logo, pocketnet |
| `bat` | bat | logo |
| `bata` | Bata | logo |
| `battle-net` | Battle.net | logo |
| `bazel` | Bazel | logo |
| `beatport` | Beatport | logo |
| `beats` | Beats | logo |
| `beats-by-dre` | Beats by Dre | logo |
| `beatstars` | BeatStars | logo |
| `beekeeper-studio` | Beekeeper Studio | logo |
| `behance` | Behance | logo |
| `beijing-subway` | Beijing Subway | logo |
| `bem` | BEM | logo |
| `bentley` | Bentley | logo |
| `bento` | Bento | logo |
| `bentobox` | BentoBox | logo |
| `bentoml` | BentoML | logo |
| `bereal` | BeReal | logo |
| `betfair` | Betfair | logo |
| `better-auth` | Better Auth | logo |
| `better-stack` | Better Stack | logo |
| `betterdiscord` | BetterDiscord | logo |
| `bevy` | Bevy | logo |
| `big-cartel` | Big Cartel | logo |
| `bigbasket` | bigbasket | logo |
| `bigbluebutton` | BigBlueButton | logo |
| `bigcommerce` | BigCommerce | logo |
| `bilibili` | Bilibili | logo |
| `billboard` | Billboard | logo |
| `bim` | BIM | logo |
| `binance` | Binance | logo |
| `bio-link` | Bio Link | logo |
| `bioconductor` | Bioconductor | logo |
| `biome` | Biome | logo |
| `bisecthosting` | BisectHosting | logo |
| `bit` | Bit | logo |
| `bitbucket` | Bitbucket | logo |
| `bitcoin` | Bitcoin | logo |
| `bitcoin-cash` | Bitcoin Cash | logo |
| `bitcoin-sv` | Bitcoin SV | logo |
| `bitcomet` | BitComet | logo |
| `bitdefender` | Bitdefender | logo |
| `bitly` | Bitly | logo |
| `bitrise` | Bitrise | logo |
| `bitsy` | Bitsy | logo |
| `bittorrent` | BitTorrent | logo |
| `bitwarden` | Bitwarden | logo |
| `bitwig` | Bitwig | logo |
| `black` | Black | logo |
| `blackberry` | Blackberry | logo |
| `blackmagic-design` | Blackmagic Design | logo |
| `blazemeter` | Blazemeter | logo |
| `blazor` | Blazor | logo |
| `blender` | Blender | logo |
| `blibli` | Blibli | logo |
| `blockbench` | Blockbench | logo |
| `blockchain-com` | Blockchain.com | logo |
| `blogger` | Blogger | logo |
| `bloglovin` | Bloglovin | logo |
| `blueprint` | Blueprint | logo |
| `bluesky` | Bluesky | logo, bsky |
| `bluesound` | Bluesound | logo |
| `bluetooth` | Bluetooth | logo |
| `bmc-software` | BMC Software | logo |
| `bmw` | BMW | logo |
| `bnb-chain` | BNB Chain | logo |
| `boardgamegeek` | BoardGameGeek | logo |
| `boat` | boAt | logo |
| `boehringer-ingelheim` | Boehringer Ingelheim | logo |
| `boeing` | Boeing | logo |
| `bohemia-interactive` | Bohemia Interactive | logo |
| `bombardier` | Bombardier | logo |
| `bookalope` | Bookalope | logo |
| `bookbub` | BookBub | logo |
| `booking-com` | Booking.com | logo |
| `bookmeter` | Bookmeter | logo |
| `bookmyshow` | BookMyShow | logo |
| `bookstack` | BookStack | logo |
| `boost` | Boost | logo |
| `boosty` | Boosty | logo |
| `boots` | Boots | logo |
| `bootstrap` | Bootstrap | logo |
| `borgbackup` | BorgBackup | logo |
| `bosch` | Bosch | logo |
| `bose` | Bose | logo |
| `botble-cms` | Botble CMS | logo |
| `boulanger` | boulanger | logo |
| `bower` | Bower | logo |
| `box` | Box | logo |
| `boxy-svg` | Boxy SVG | logo |
| `braintree` | Braintree | logo |
| `braintrust` | Braintrust | logo |
| `brandfetch` | Brandfetch | logo |
| `brandfolder` | Brandfolder | logo |
| `brave` | Brave | logo |
| `brave-origin` | Brave Origin | logo |
| `breaker` | Breaker | logo |
| `brenntag` | Brenntag | logo |
| `brevo` | Brevo | logo |
| `brex` | Brex | logo |
| `bricks` | Bricks | logo |
| `british-airways` | British Airways | logo |
| `broadcom` | Broadcom | logo |
| `browserslist` | Browserslist | logo |
| `bruno` | Bruno | logo |
| `bsd` | BSD | logo |
| `bspwm` | bspwm | logo |
| `bt` | BT | logo |
| `buddy` | Buddy | logo |
| `budibase` | Budibase | logo |
| `buefy` | Buefy | logo |
| `buffer` | Buffer | logo |
| `bugatti` | Bugatti | logo |
| `bugcrowd` | Bugcrowd | logo |
| `buhl` | Buhl | logo |
| `buildkite` | Buildkite | logo |
| `builtbybit` | BuiltByBit | logo |
| `bukalapak` | Bukalapak | logo |
| `bulma` | Bulma | logo |
| `bun` | Bun | logo |
| `bungie` | Bungie | logo |
| `bunny-net` | bunny.net | logo |
| `bunq` | bunq | logo |
| `burger-king` | Burger King | logo |
| `burp-suite` | Burp Suite | logo |
| `burton` | Burton | logo |
| `buy-me-a-coffee` | Buy Me A Coffee | logo |
| `buysellads` | BuySellAds | logo |
| `buzzfeed` | BuzzFeed | logo |
| `bvg` | BVG | logo, berliner-verkehrsbetriebe |
| `byju-s` | Byju's | logo |
| `bytedance` | ByteDance | logo |
| `c` | C | logo |
| `c-plus-plus` | C++ | logo |
| `c-plus-plus-builder` | C++ Builder | logo |
| `cachet` | Cachet | logo |
| `cachyos` | CachyOS | logo |
| `caddy` | Caddy | logo |
| `cadillac` | Cadillac | logo |
| `cafepress` | CafePress | logo |
| `cairo-graphics` | Cairo Graphics | logo |
| `cairo-metro` | Cairo Metro | logo |
| `caixabank` | CaixaBank | logo |
| `cakephp` | CakePHP | logo |
| `cal-com` | Cal.com | logo |
| `calendly` | Calendly | logo |
| `calibre-web` | Calibre-Web | logo |
| `campaign-monitor` | Campaign Monitor | logo |
| `camunda` | Camunda | logo |
| `canonical` | Canonical | logo |
| `canvas` | Canvas | logo |
| `capacitor` | Capacitor | logo |
| `caprover` | CapRover | logo |
| `car-throttle` | Car Throttle | logo |
| `cardano` | Cardano | logo |
| `cardmarket` | Cardmarket | logo |
| `carlsberg-group` | Carlsberg Group | logo |
| `carrd` | Carrd | logo |
| `carrefour` | Carrefour | logo |
| `carto` | Carto | logo |
| `cash-app` | Cash App | logo |
| `castbox` | Castbox | logo |
| `castorama` | Castorama | logo |
| `castro` | Castro | logo |
| `caterpillar` | Caterpillar | logo |
| `cbc` | CBC | logo, canadian-broadcasting-company |
| `cbs` | CBS | logo |
| `ccc` | CCC | logo, china-compulsory-certificate |
| `ccleaner` | CCleaner | logo |
| `cd-projekt` | CD Projekt | logo |
| `ce` | CE | logo |
| `celery` | Celery | logo |
| `celestron` | Celestron | logo |
| `centos` | CentOS | logo |
| `ceph` | Ceph | logo |
| `cesium` | Cesium | logo |
| `chai` | Chai | logo |
| `chainguard` | Chainguard | logo |
| `chainlink` | Chainlink | logo |
| `chakra-ui` | Chakra UI | logo |
| `change-detection` | Change Detection | logo |
| `channel-4` | Channel 4 | logo |
| `charles` | Charles | logo |
| `chart-js` | Chart.js | logo |
| `chartmogul` | ChartMogul | logo |
| `chase` | Chase | logo |
| `chatbot` | ChatBot | logo |
| `chatwoot` | Chatwoot | logo |
| `checkio` | CheckiO | logo |
| `checkmarx` | Checkmarx | logo |
| `checkmk` | Checkmk | logo |
| `chedraui` | Chedraui | logo |
| `cheerio` | Cheerio | logo |
| `chef` | Chef | logo |
| `chemex` | Chemex | logo |
| `chess-com` | Chess.com | logo |
| `chevrolet` | Chevrolet | logo |
| `chia-network` | Chia Network | logo |
| `china-eastern-airlines` | China Eastern Airlines | logo |
| `china-railway` | China Railway | logo |
| `china-southern-airlines` | China Southern Airlines | logo |
| `chocolatey` | Chocolatey | logo |
| `chromatic` | Chromatic | logo |
| `chrome-web-store` | Chrome Web Store | logo |
| `chrysler` | Chrysler | logo |
| `chupa-chups` | Chupa Chups | logo |
| `cilium` | Cilium | logo |
| `cinema-4d` | Cinema 4D | logo |
| `cinnamon` | Cinnamon | logo |
| `cinny` | Cinny | logo |
| `circle` | Circle | logo |
| `circleci` | CircleCI | logo |
| `circuitverse` | CircuitVerse | logo |
| `cirrus-ci` | Cirrus CI | logo |
| `cisco` | Cisco | logo |
| `citrix` | Citrix | logo |
| `citroen` | Citroën | logo |
| `civicrm` | CiviCRM | logo |
| `civo` | Civo | logo |
| `clarifai` | Clarifai | logo |
| `claris` | Claris | logo |
| `clarivate` | Clarivate | logo |
| `claude` | Claude | logo |
| `claude-code` | Claude Code | logo |
| `clerk` | Clerk | logo |
| `clever-cloud` | Clever Cloud | logo |
| `clickhouse` | ClickHouse | logo |
| `clickup` | ClickUp | logo |
| `cline` | Cline | logo |
| `clion` | CLion | logo |
| `clockify` | Clockify | logo |
| `clojure` | Clojure | logo |
| `cloud-66` | Cloud 66 | logo |
| `cloud-foundry` | Cloud Foundry | logo |
| `cloud-native-build` | Cloud Native Build | logo |
| `cloudbees` | CloudBees | logo |
| `cloudcannon` | CloudCannon | logo |
| `cloudera` | Cloudera | logo |
| `cloudflare` | Cloudflare | logo |
| `cloudflare-pages` | Cloudflare Pages | logo |
| `cloudflare-workers` | Cloudflare Workers | logo |
| `cloudinary` | Cloudinary | logo |
| `cloudron` | Cloudron | logo |
| `cloudsmith` | Cloudsmith | logo |
| `cloudways` | Cloudways | logo |
| `clubforce` | Clubforce | logo |
| `clubhouse` | Clubhouse | logo |
| `clyp` | Clyp | logo |
| `cmake` | CMake | logo |
| `cncf` | CNCF | logo |
| `cnes` | CNES | logo |
| `cnet` | CNET | logo |
| `cnn` | CNN | logo |
| `co-op` | Co-op | logo |
| `cobalt` | cobalt | logo |
| `coca-cola` | Coca-Cola | logo |
| `cockpit` | Cockpit | logo |
| `cockroach-labs` | Cockroach Labs | logo |
| `cocoapods` | CocoaPods | logo |
| `cocos` | Cocos | logo |
| `coda` | Coda | logo |
| `codacy` | Codacy | logo |
| `code-blocks` | Code::Blocks | logo |
| `code-climate` | Code Climate | logo |
| `codeberg` | Codeberg | logo |
| `codebuddy` | CodeBuddy | logo |
| `codecademy` | Codecademy | logo |
| `codeceptjs` | CodeceptJS | logo |
| `codechef` | CodeChef | logo |
| `codecov` | Codecov | logo |
| `codecrafters` | CodeCrafters | logo |
| `codefactor` | CodeFactor | logo |
| `codeforces` | Codeforces | logo |
| `codefresh` | Codefresh | logo |
| `codeigniter` | CodeIgniter | logo |
| `codemagic` | Codemagic | logo |
| `codementor` | Codementor | logo |
| `codemirror` | CodeMirror | logo |
| `codenewbie` | CodeNewbie | logo |
| `codeproject` | CodeProject | logo |
| `coder` | Coder | logo |
| `coderabbit` | CodeRabbit | logo |
| `codersrank` | CodersRank | logo |
| `coderwall` | Coderwall | logo |
| `codesandbox` | CodeSandbox | logo |
| `codeship` | Codeship | logo |
| `codesignal` | CodeSignal | logo |
| `codestream` | CodeStream | logo |
| `codewars` | Codewars | logo |
| `coding-ninjas` | Coding Ninjas | logo |
| `codingame` | CodinGame | logo |
| `codio` | Codio | logo |
| `coffeescript` | CoffeeScript | logo |
| `coggle` | Coggle | logo |
| `coinbase` | Coinbase | logo |
| `coinmarketcap` | CoinMarketCap | logo |
| `collabora-online` | Collabora Online | logo, collabora-office, collabora-productivity |
| `comicfury` | ComicFury | logo |
| `comma` | comma | logo |
| `commerzbank` | Commerzbank | logo |
| `commitlint` | commitlint | logo |
| `commodore` | Commodore | logo |
| `common-lisp` | Common Lisp | logo |
| `common-workflow-language` | Common Workflow Language | logo |
| `compiler-explorer` | Compiler Explorer | logo |
| `composer` | Composer | logo |
| `comptia` | CompTIA | logo |
| `comsol` | Comsol | logo |
| `conan` | Conan | logo |
| `concourse` | Concourse | logo |
| `conda-forge` | Conda-Forge | logo |
| `conekta` | Conekta | logo |
| `confluence` | Confluence | logo |
| `construct-3` | Construct 3 | logo |
| `consul` | Consul | logo |
| `contabo` | Contabo | logo |
| `contactless-payment` | Contactless Payment | logo |
| `containerd` | containerd | logo |
| `contao` | Contao | logo |
| `contensis` | Contensis | logo |
| `contentful` | Contentful | logo |
| `contentstack` | Contentstack | logo |
| `continente` | Continente | logo |
| `contributor-covenant` | Contributor Covenant | logo |
| `conventional-commits` | Conventional Commits | logo |
| `convertio` | Convertio | logo |
| `convex` | Convex | logo |
| `cookiecutter` | Cookiecutter | logo |
| `cooler-master` | Cooler Master | logo |
| `coolify` | Coolify | logo |
| `copa-airlines` | Copa Airlines | logo |
| `coppel` | Coppel | logo |
| `cora` | Cora | logo |
| `coreboot` | Coreboot | logo |
| `coreldraw` | CorelDRAW | logo |
| `corona-engine` | Corona Engine | logo |
| `corona-renderer` | Corona Renderer | logo |
| `corsair` | Corsair | logo |
| `couchbase` | Couchbase | logo |
| `counter-strike` | Counter-Strike | logo |
| `countingworks-pro` | CountingWorks PRO | logo |
| `coursera` | Coursera | logo |
| `coveralls` | Coveralls | logo |
| `coze` | Coze | logo |
| `cpanel` | cPanel | logo |
| `craft-cms` | Craft CMS | logo |
| `craftsman` | Craftsman | logo |
| `cratedb` | CrateDB | logo |
| `crayon` | Crayon | logo |
| `creality` | Creality | logo |
| `create-react-app` | Create React App | logo |
| `creative-commons` | Creative Commons | logo |
| `creative-technology` | Creative Technology | logo |
| `credly` | Credly | logo |
| `crehana` | Crehana | logo |
| `crew-united` | Crew United | logo |
| `crewai` | CrewAI | logo |
| `critical-role` | Critical Role | logo |
| `crowdin` | Crowdin | logo |
| `crowdsource` | Crowdsource | logo |
| `crunchbase` | Crunchbase | logo |
| `crunchyroll` | Crunchyroll | logo |
| `cryengine` | CRYENGINE | logo |
| `cryptomator` | Cryptomator | logo |
| `cryptpad` | CryptPad | logo |
| `crystal` | Crystal | logo |
| `csdn` | CSDN | logo |
| `css` | CSS | logo |
| `css-design-awards` | CSS Design Awards | logo |
| `css-modules` | CSS Modules | logo |
| `css-wizardry` | CSS Wizardry | logo |
| `cts` | CTS | logo, compagnie-des-transports-strasbourgeois |
| `cucumber` | Cucumber | logo |
| `cultura` | Cultura | logo |
| `curl` | curl | logo |
| `curseforge` | CurseForge | logo |
| `cursor` | Cursor | logo |
| `custom-ink` | Custom Ink | logo |
| `cyberdefenders` | CyberDefenders | logo |
| `cycling-74` | Cycling '74 | logo |
| `cypress` | Cypress | logo |
| `cytoscape-js` | Cytoscape.js | logo |
| `d` | D | logo |
| `d-edge` | D-EDGE | logo |
| `d-wave-systems` | D-Wave Systems | logo |
| `d3` | D3 | logo, d3-js |
| `dacia` | Dacia | logo |
| `daf` | DAF | logo |
| `daily-dev` | daily.dev | logo |
| `dailymotion` | Dailymotion | logo |
| `daisyui` | daisyUI | logo |
| `dapr` | Dapr | logo |
| `dark-reader` | Dark Reader | logo |
| `dart` | Dart | logo |
| `darty` | Darty | logo |
| `das-erste` | Das Erste | logo |
| `dash` | Dash | logo |
| `dash0` | Dash0 | logo |
| `dashlane` | Dashlane | logo |
| `dask` | Dask | logo |
| `dassault-systemes` | Dassault Systèmes | logo |
| `data-ai` | data.ai | logo |
| `databricks` | Databricks | logo |
| `datacamp` | DataCamp | logo |
| `datadog` | Datadog | logo |
| `datagrip` | DataGrip | logo |
| `dataiku` | Dataiku | logo |
| `datastax` | DataStax | logo |
| `date-fns` | date-fns | logo |
| `datev` | DATEV | logo |
| `datocms` | DatoCMS | logo |
| `datto` | Datto | logo |
| `davinci-resolve` | DaVinci Resolve | logo |
| `dazhong-dianping` | Dazhong Dianping | logo |
| `dazn` | DAZN | logo |
| `dbeaver` | DBeaver | logo |
| `dblp` | dblp | logo |
| `dc-entertainment` | DC Entertainment | logo |
| `de-longhi` | De'Longhi | logo |
| `debian` | Debian | logo |
| `debrid-link` | Debrid-Link | logo |
| `decap-cms` | Decap CMS | logo |
| `decentraland` | Decentraland | logo |
| `deepcool` | DeepCool | logo |
| `deepgram` | Deepgram | logo |
| `deepin` | deepin | logo |
| `deepl` | DeepL | logo |
| `deepmind` | DeepMind | logo, google-deepmind |
| `deepnote` | Deepnote | logo |
| `deepseek` | DeepSeek | logo |
| `deezer` | Deezer | logo |
| `deliveroo` | Deliveroo | logo |
| `dell` | Dell | logo |
| `delphi` | Delphi | logo |
| `delta` | Delta | logo |
| `deluge` | Deluge | logo |
| `deno` | Deno | logo |
| `deno-deploy` | Deno Deploy | logo |
| `denon` | Denon | logo |
| `dependabot` | Dependabot | logo |
| `depositphotos` | Depositphotos | logo |
| `der-spiegel` | Der Spiegel | logo |
| `deutsche-bahn` | Deutsche Bahn | logo |
| `deutsche-bank` | Deutsche Bank | logo |
| `deutsche-post` | Deutsche Post | logo |
| `deutsche-telekom` | Deutsche Telekom | logo, t-mobile |
| `deutsche-welle` | Deutsche Welle | logo |
| `dev-to` | dev.to | logo |
| `devbox` | Devbox | logo |
| `development-containers` | Development Containers | logo, devcontainers |
| `devexpress` | DevExpress | logo |
| `deviantart` | DeviantArt | logo |
| `devpost` | Devpost | logo |
| `devrant` | devRant | logo |
| `devuan` | Devuan | logo |
| `dgraph` | Dgraph | logo |
| `dhl` | DHL | logo |
| `diagrams-net` | diagrams.net | logo, draw-io |
| `dialogflow` | Dialogflow | logo |
| `diaspora` | Diaspora | logo |
| `dicebear` | DiceBear | logo |
| `dictionary-com` | Dictionary.com | logo |
| `dify` | Dify | logo |
| `digg` | Digg | logo |
| `digi-key-electronics` | Digi-Key Electronics | logo |
| `digitalocean` | DigitalOcean | logo |
| `diners-club` | Diners Club | logo |
| `dior` | Dior | logo |
| `directus` | Directus | logo |
| `discogs` | Discogs | logo |
| `discord` | Discord | logo |
| `discord-js` | discord.js | logo |
| `discourse` | Discourse | logo |
| `discover` | Discover | logo |
| `disqus` | Disqus | logo |
| `disroot` | Disroot | logo |
| `distrobox` | Distrobox | logo |
| `distrokid` | Distrokid | logo |
| `django` | Django | logo |
| `dji` | DJI | logo |
| `dlib` | Dlib | logo |
| `dlna` | DLNA | logo |
| `dlthub` | dlthub | logo |
| `dm` | dm | logo, dm-drogerie-markt |
| `dmm` | DMM | logo |
| `docker` | Docker | logo |
| `docs-rs` | Docs.rs | logo |
| `docsify` | Docsify | logo |
| `doctrine` | Doctrine | logo |
| `docusaurus` | Docusaurus | logo |
| `dodo-payments` | Dodo Payments | logo |
| `dogecoin` | Dogecoin | logo |
| `doi` | DOI | logo |
| `dolby` | Dolby | logo |
| `dolibarr` | Dolibarr | logo |
| `dolphin` | Dolphin | logo |
| `doordash` | DoorDash | logo |
| `dot-env` | .ENV | logo, dotenv |
| `dot-net` | .NET | logo |
| `dota-2` | Dota 2 | logo |
| `douban` | Douban | logo |
| `douban-read` | Douban Read | logo |
| `dovecot` | Dovecot | logo |
| `dovetail` | Dovetail | logo |
| `downdetector` | Downdetector | logo |
| `doxygen` | Doxygen | logo |
| `dpd` | DPD | logo |
| `dragonframe` | Dragonframe | logo |
| `draugiem-lv` | Draugiem.lv | logo |
| `dreamstime` | Dreamstime | logo |
| `dribbble` | Dribbble | logo |
| `drizzle` | Drizzle | logo |
| `drone` | Drone | logo |
| `drooble` | Drooble | logo |
| `dropbox` | Dropbox | logo |
| `drupal` | Drupal | logo |
| `ds-automobiles` | DS Automobiles | logo |
| `dts` | DTS | logo |
| `dtube` | DTube | logo |
| `ducati` | Ducati | logo |
| `duckdb` | DuckDB | logo |
| `duckduckgo` | DuckDuckGo | logo |
| `dungeons-and-dragons` | Dungeons & Dragons | logo, d-and-d |
| `dunked` | Dunked | logo |
| `dunzo` | Dunzo | logo |
| `duolingo` | Duolingo | logo |
| `duplicati` | Duplicati | logo |
| `dvc` | DVC | logo, data-version-control |
| `dwm` | dwm | logo |
| `dynatrace` | Dynatrace | logo |
| `e` | /e/ | logo |
| `e-leclerc` | E.Leclerc | logo |
| `e3` | E3 | logo, electronic-entertainment-expo |
| `ea` | EA | logo |
| `eac` | EAC | logo, eurasian-conformity |
| `eagle` | Eagle | logo |
| `easyeda` | EasyEDA | logo |
| `easyjet` | easyJet | logo |
| `ebay` | eBay | logo |
| `ebox` | EBOX | logo |
| `eclipse-adoptium` | Eclipse Adoptium | logo |
| `eclipse-che` | Eclipse Che | logo |
| `eclipse-ide` | Eclipse IDE | logo |
| `eclipse-jetty` | Eclipse Jetty | logo |
| `eclipse-mosquitto` | Eclipse Mosquitto | logo |
| `eclipse-vert-x` | Eclipse Vert.x | logo |
| `ecosia` | Ecosia | logo |
| `ecovacs` | Ecovacs | logo |
| `edeka` | EDEKA | logo |
| `edge-impulse` | Edge Impulse | logo |
| `editorconfig` | EditorConfig | logo |
| `educative` | Educative | logo |
| `edx` | edX | logo |
| `effect` | Effect | logo |
| `egghead` | egghead | logo |
| `egnyte` | Egnyte | logo |
| `eight` | Eight | logo |
| `eight-sleep` | Eight Sleep | logo |
| `ejs` | EJS | logo |
| `elastic` | Elastic | logo |
| `elastic-cloud` | Elastic Cloud | logo |
| `elastic-stack` | Elastic Stack | logo |
| `elasticsearch` | Elasticsearch | logo |
| `elavon` | Elavon | logo |
| `electron` | Electron | logo |
| `electron-builder` | electron-builder | logo |
| `electron-fiddle` | Electron Fiddle | logo |
| `elegoo` | Elegoo | logo |
| `element` | Element | logo |
| `elementary` | elementary | logo |
| `elementor` | Elementor | logo |
| `elevenlabs` | ElevenLabs | logo |
| `eleventy` | Eleventy | logo, one-1ty |
| `elgato` | Elgato | logo |
| `elixir` | Elixir | logo |
| `elk` | Elk | logo |
| `elm` | Elm | logo |
| `elsevier` | Elsevier | logo |
| `embarcadero` | Embarcadero | logo |
| `embark` | Embark | logo |
| `ember-js` | Ember.js | logo |
| `emby` | Emby | logo |
| `emirates` | Emirates | logo |
| `emlakjet` | Emlakjet | logo |
| `endeavouros` | EndeavourOS | logo |
| `enpass` | Enpass | logo |
| `ens` | ENS | logo |
| `ente` | Ente | logo |
| `enterprisedb` | EnterpriseDB | logo |
| `envato` | Envato | logo |
| `envoy-proxy` | Envoy Proxy | logo |
| `epel` | EPEL | logo |
| `epic-games` | Epic Games | logo |
| `epson` | Epson | logo |
| `equinix-metal` | Equinix Metal | logo |
| `eraser` | Eraser | logo |
| `ericsson` | Ericsson | logo |
| `erlang` | Erlang | logo |
| `erpnext` | ERPNext | logo |
| `esbuild` | esbuild | logo |
| `esea` | ESEA | logo |
| `eslgaming` | ESLGaming | logo |
| `eslint` | ESLint | logo |
| `esoteric-software` | Esoteric Software | logo |
| `esphome` | ESPHome | logo |
| `espressif` | Espressif | logo |
| `esri` | ESRI | logo |
| `etcd` | etcd | logo |
| `ethereum` | Ethereum | logo |
| `ethers` | Ethers | logo |
| `ethiopian-airlines` | Ethiopian Airlines | logo |
| `etihad-airways` | Etihad Airways | logo |
| `etsy` | Etsy | logo |
| `european-union` | European Union | logo, eu |
| `eve` | eve | logo |
| `event-store` | Event Store | logo |
| `evernote` | Evernote | logo |
| `every-org` | Every.org | logo |
| `excalidraw` | Excalidraw | logo |
| `exercism` | Exercism | logo |
| `exordo` | Exordo | logo |
| `exoscale` | Exoscale | logo |
| `expedia` | Expedia | logo |
| `expensify` | Expensify | logo |
| `experts-exchange` | Experts Exchange | logo |
| `expo` | Expo | logo |
| `express` | Express | logo, express-js |
| `express-com` | Express.com | logo |
| `expressvpn` | ExpressVPN | logo |
| `eyeem` | EyeEm | logo |
| `f-droid` | F-Droid | logo |
| `f-sharp` | F# | logo |
| `f1` | F1 | logo |
| `f5` | F5 | logo |
| `facebook` | Facebook | logo |
| `facebook-gaming` | Facebook Gaming | logo |
| `facebook-live` | Facebook Live | logo |
| `faceit` | FACEIT | logo |
| `facepunch` | Facepunch | logo |
| `fairphone` | Fairphone | logo |
| `faker` | Faker | logo |
| `falco` | Falco | logo |
| `falcon` | Falcon | logo |
| `fampay` | FamPay | logo |
| `fandango` | Fandango | logo |
| `fandom` | Fandom | logo |
| `fanfou` | Fanfou | logo |
| `fantom` | Fantom | logo |
| `farcaster` | Farcaster | logo |
| `fareharbor` | FareHarbor | logo |
| `farfetch` | FARFETCH | logo |
| `fastapi` | FastAPI | logo |
| `fastify` | Fastify | logo |
| `fastlane` | Fastlane | logo |
| `fastly` | Fastly | logo |
| `fathom` | Fathom | logo |
| `fauna` | Fauna | logo |
| `favro` | Favro | logo |
| `fawry` | Fawry | logo |
| `fcc` | FCC | logo, federal-communications-commission |
| `fedex` | FedEx | logo |
| `fedora` | Fedora | logo |
| `feedly` | Feedly | logo |
| `ferrari` | Ferrari | logo |
| `ferrari-n-v` | Ferrari N.V. | logo |
| `ferretdb` | FerretDB | logo |
| `ffmpeg` | FFmpeg | logo |
| `fi` | Fi | logo, epifi, fi-money |
| `fiat` | Fiat | logo |
| `fido-alliance` | Fido Alliance | logo |
| `fifa` | FIFA | logo |
| `fig` | Fig | logo |
| `figma` | Figma | logo |
| `figshare` | figshare | logo |
| `fila` | Fila | logo |
| `filament` | Filament | logo |
| `file-io` | File.io | logo |
| `filen` | Filen | logo |
| `files` | Files | logo |
| `filezilla` | FileZilla | logo |
| `fillout` | Fillout | logo |
| `fineco` | Fineco | logo |
| `fing` | Fing | logo |
| `firebase` | Firebase | logo |
| `firefish` | Firefish | logo |
| `firefly-iii` | Firefly III | logo |
| `firefox` | Firefox | logo |
| `firefox-browser` | Firefox Browser | logo |
| `fireship` | Fireship | logo |
| `firewalla` | Firewalla | logo |
| `first` | FIRST | logo |
| `fish-audio` | Fish Audio | logo |
| `fish-shell` | fish shell | logo |
| `fitbit` | Fitbit | logo |
| `five-00px` | 500px | logo |
| `fivem` | FiveM | logo |
| `fiverr` | Fiverr | logo |
| `fizz` | Fizz | logo |
| `flashforge` | Flashforge | logo |
| `flask` | Flask | logo |
| `flat` | Flat | logo |
| `flathub` | Flathub | logo |
| `flatpak` | Flatpak | logo |
| `flickr` | Flickr | logo |
| `flightaware` | Flightaware | logo |
| `flipboard` | Flipboard | logo |
| `floatplane` | Floatplane | logo |
| `flood` | Flood | logo |
| `floorp` | Floorp | logo |
| `flower` | Flower | logo |
| `fluent-bit` | Fluent Bit | logo |
| `fluentd` | Fluentd | logo |
| `fluke` | Fluke | logo |
| `flutter` | Flutter | logo |
| `flux` | Flux | logo |
| `fluxer` | Fluxer | logo |
| `fly-io` | Fly.io | logo |
| `flyway` | Flyway | logo |
| `fmod` | FMOD | logo |
| `fnac` | Fnac | logo |
| `folium` | Folium | logo |
| `folo` | Folo | logo |
| `fonoma` | Fonoma | logo |
| `font-awesome` | Font Awesome | logo |
| `fontbase` | FontBase | logo |
| `fontforge` | FontForge | logo |
| `foobar2000` | foobar2000 | logo |
| `foodpanda` | foodpanda | logo |
| `ford` | Ford | logo |
| `forgejo` | Forgejo | logo |
| `formbricks` | Formbricks | logo |
| `formik` | Formik | logo |
| `formspree` | Formspree | logo |
| `formstack` | Formstack | logo |
| `fortinet` | Fortinet | logo |
| `fortnite` | Fortnite | logo |
| `fortran` | Fortran | logo |
| `fossa` | Fossa | logo |
| `fossil-scm` | Fossil SCM | logo |
| `foundry-virtual-tabletop` | Foundry Virtual Tabletop | logo |
| `four-2` | 42 | logo |
| `four-chan` | 4chan | logo |
| `four-d` | 4D | logo |
| `foursquare` | Foursquare | logo |
| `fox` | FOX | logo |
| `foxtel` | Foxtel | logo |
| `fozzy` | Fozzy | logo |
| `framer` | Framer | logo |
| `framework` | Framework | logo |
| `framework7` | Framework7 | logo |
| `franprix` | Franprix | logo |
| `frappe` | Frappe | logo |
| `fraunhofer-gesellschaft` | Fraunhofer-Gesellschaft | logo |
| `freebsd` | FreeBSD | logo |
| `freecad` | FreeCAD | logo |
| `freecodecamp` | freeCodeCamp | logo |
| `freedesktop-org` | freedesktop.org | logo |
| `freelancer` | Freelancer | logo |
| `freelancermap` | freelancermap | logo |
| `freenas` | FreeNAS | logo |
| `freenet` | freenet | logo |
| `freepik` | Freepik | logo |
| `freetube` | FreeTube | logo |
| `fresh` | Fresh | logo |
| `freshrss` | FreshRSS | logo |
| `frigate` | Frigate | logo |
| `fritz` | FRITZ! | logo |
| `frontend-mentor` | Frontend Mentor | logo |
| `frontify` | Frontify | logo |
| `fubo` | Fubo | logo |
| `fueler` | Fueler | logo |
| `fuga-cloud` | Fuga Cloud | logo |
| `fujifilm` | Fujifilm | logo |
| `fujitsu` | Fujitsu | logo |
| `fur-affinity` | Fur Affinity | logo |
| `furry-network` | Furry Network | logo |
| `fusionauth` | FusionAuth | logo |
| `futurelearn` | FutureLearn | logo |
| `fyle` | Fyle | logo |
| `g2` | G2 | logo |
| `g2a` | G2A | logo |
| `g2g` | G2G | logo |
| `galaxus` | Galaxus | logo |
| `game-developer` | Game Developer | logo, gamasutra |
| `game-jolt` | Game Jolt | logo |
| `game-science` | Game Science | logo |
| `gamebanana` | GameBanana | logo |
| `gameloft` | Gameloft | logo |
| `gamemaker` | Gamemaker | logo |
| `gandi` | Gandi | logo |
| `garmin` | Garmin | logo |
| `garuda-linux` | Garuda Linux | logo |
| `gatling` | Gatling | logo |
| `gatsby` | Gatsby | logo |
| `gcore` | Gcore | logo |
| `gdal` | GDAL | logo |
| `geeksforgeeks` | GeeksforGeeks | logo |
| `general-electric` | General Electric | logo |
| `general-motors` | General Motors | logo |
| `genius` | Genius | logo |
| `gentoo` | Gentoo | logo |
| `geocaching` | Geocaching | logo |
| `geode` | Geode | logo |
| `geopandas` | GeoPandas | logo |
| `gerrit` | Gerrit | logo |
| `getx` | GetX | logo |
| `ghost` | Ghost | logo |
| `ghostery` | Ghostery | logo |
| `ghostfolio` | Ghostfolio | logo |
| `ghostty` | Ghostty | logo |
| `gimp` | GIMP | logo, gnu-image-manipulation-program |
| `gin` | Gin | logo |
| `giphy` | GIPHY | logo |
| `git` | Git | logo |
| `git-extensions` | Git Extensions | logo |
| `git-for-windows` | Git for Windows | logo |
| `git-lfs` | Git LFS | logo |
| `gitbook` | GitBook | logo |
| `gitcode` | GitCode | logo |
| `gitconnected` | Gitconnected | logo |
| `gitea` | Gitea | logo |
| `gitee` | Gitee | logo |
| `github` | GitHub | logo |
| `github-actions` | GitHub Actions | logo |
| `github-copilot` | GitHub Copilot | logo |
| `github-pages` | GitHub Pages | logo |
| `github-sponsors` | GitHub Sponsors | logo |
| `gitignore-io` | gitignore.io | logo |
| `gitkraken` | GitKraken | logo |
| `gitlab` | GitLab | logo |
| `gitpod` | Gitpod | logo |
| `gitter` | Gitter | logo |
| `gl-inet` | GL.iNet | logo |
| `glance` | Glance | logo |
| `glass` | Glass | logo |
| `glassdoor` | Glassdoor | logo |
| `gleam` | Gleam | logo |
| `glide` | Glide | logo |
| `glitch` | Glitch | logo |
| `globus` | Globus | logo |
| `glovo` | Glovo | logo |
| `gltf` | glTF | logo |
| `gmail` | Gmail | logo |
| `gmx` | GMX | logo |
| `gnome` | GNOME | logo |
| `gnome-terminal` | GNOME Terminal | logo |
| `gnu` | GNU | logo |
| `gnu-bash` | GNU Bash | logo |
| `gnu-emacs` | GNU Emacs | logo |
| `gnu-icecat` | GNU IceCat | logo |
| `gnu-privacy-guard` | GNU Privacy Guard | logo |
| `gnu-social` | GNU social | logo |
| `go` | Go | logo |
| `gocd` | GoCD | logo |
| `godaddy` | GoDaddy | logo |
| `godot-engine` | Godot Engine | logo |
| `godox` | Godox | logo |
| `gofundme` | GoFundMe | logo |
| `gog-com` | GOG.com | logo |
| `gojek` | Gojek | logo |
| `goland` | GoLand | logo |
| `goldman-sachs` | Goldman Sachs | logo |
| `goodreads` | Goodreads | logo |
| `google` | Google | logo |
| `google-admob` | Google AdMob | logo |
| `google-ads` | Google Ads | logo |
| `google-adsense` | Google AdSense | logo |
| `google-analytics` | Google Analytics | logo |
| `google-apps-script` | Google Apps Script | logo |
| `google-assistant` | Google Assistant | logo |
| `google-authenticator` | Google Authenticator | logo |
| `google-bigquery` | Google BigQuery | logo |
| `google-bigtable` | Google Bigtable | logo |
| `google-calendar` | Google Calendar | logo |
| `google-campaign-manager-360` | Google Campaign Manager 360 | logo |
| `google-cardboard` | Google Cardboard | logo |
| `google-cast` | Google Cast | logo |
| `google-chat` | Google Chat | logo |
| `google-chrome` | Google Chrome | logo |
| `google-chronicle` | Google Chronicle | logo |
| `google-classroom` | Google Classroom | logo |
| `google-cloud` | Google Cloud | logo |
| `google-cloud-composer` | Google Cloud Composer | logo |
| `google-cloud-spanner` | Google Cloud Spanner | logo |
| `google-cloud-storage` | Google Cloud Storage | logo |
| `google-colab` | Google Colab | logo |
| `google-container-optimized-os` | Google Container Optimized OS | logo |
| `google-dataflow` | Google Dataflow | logo |
| `google-dataproc` | Google Dataproc | logo |
| `google-display-and-video-360` | Google Display & Video 360 | logo |
| `google-docs` | Google Docs | logo |
| `google-drive` | Google Drive | logo |
| `google-earth` | Google Earth | logo |
| `google-earth-engine` | Google Earth Engine | logo |
| `google-fonts` | Google Fonts | logo |
| `google-forms` | Google Forms | logo |
| `google-gemini` | Google Gemini | logo |
| `google-home` | Google Home | logo |
| `google-jules` | Google Jules | logo |
| `google-keep` | Google Keep | logo |
| `google-lens` | Google Lens | logo |
| `google-maps` | Google Maps | logo |
| `google-marketing-platform` | Google Marketing Platform | logo |
| `google-meet` | Google Meet | logo |
| `google-messages` | Google Messages | logo |
| `google-nearby` | Google Nearby | logo |
| `google-news` | Google News | logo |
| `google-pay` | Google Pay | logo |
| `google-photos` | Google Photos | logo |
| `google-play` | Google Play | logo |
| `google-pub-sub` | Google Pub/Sub | logo |
| `google-scholar` | Google Scholar | logo |
| `google-search-console` | Google Search Console | logo |
| `google-sheets` | Google Sheets | logo |
| `google-slides` | Google Slides | logo |
| `google-street-view` | Google Street View | logo |
| `google-summer-of-code` | Google Summer of Code | logo, gsoc |
| `google-tag-manager` | Google Tag Manager | logo |
| `google-tasks` | Google Tasks | logo |
| `google-translate` | Google Translate | logo |
| `google-tv` | Google TV | logo |
| `gotomeeting` | GoToMeeting | logo |
| `gplv3` | GPLv3 | logo |
| `grab` | Grab | logo |
| `gradio` | Gradio | logo |
| `gradle` | Gradle | logo |
| `gradle-play-publisher` | Gradle Play Publisher | logo, gpp, triple-t |
| `grafana` | Grafana | logo |
| `grammarly` | Grammarly | logo |
| `grand-frais` | Grand Frais | logo |
| `grapheneos` | GrapheneOS | logo |
| `graphite` | Graphite | logo |
| `graphite-editor` | Graphite | logo |
| `graphql` | GraphQL | logo |
| `grav` | Grav | logo |
| `gravatar` | Gravatar | logo |
| `graylog` | Graylog | logo |
| `greasy-fork` | Greasy Fork | logo |
| `great-learning` | Great Learning | logo |
| `greenhouse` | Greenhouse | logo |
| `greensock` | GreenSock | logo |
| `greptimedb` | GreptimeDB | logo |
| `grid-ai` | Grid.ai | logo |
| `gridsome` | Gridsome | logo |
| `grocy` | Grocy | logo |
| `groupme` | GroupMe | logo |
| `groupon` | Groupon | logo |
| `grunt` | Grunt | logo |
| `gsap` | GSAP | logo, greensock-animation-platform |
| `gsk` | GSK | logo, glaxosmithkline |
| `gsma` | GSMA | logo |
| `gsmarena-com` | GSMArena.com | logo |
| `gstreamer` | GStreamer | logo |
| `gtk` | GTK | logo |
| `guangzhou-metro` | Guangzhou Metro | logo |
| `guilded` | Guilded | logo |
| `guitar-pro` | Guitar Pro | logo |
| `gulp` | gulp | logo |
| `gumroad` | Gumroad | logo |
| `gumtree` | Gumtree | logo |
| `gunicorn` | Gunicorn | logo |
| `gurobi` | Gurobi | logo |
| `gusto` | Gusto | logo |
| `gutenberg` | Gutenberg | logo |
| `h-and-m` | H&M | logo |
| `h2-database` | H2 Database | logo |
| `h3` | H3 | logo |
| `habr` | Habr | logo |
| `hack-club` | Hack Club | logo |
| `hack-the-box` | Hack The Box | logo |
| `hackaday` | Hackaday | logo |
| `hacker-noon` | Hacker Noon | logo |
| `hackerearth` | HackerEarth | logo |
| `hackerone` | HackerOne | logo |
| `hackerrank` | HackerRank | logo |
| `hackmd` | HackMD | logo |
| `hackster` | Hackster | logo |
| `hal` | HAL | logo |
| `handlebars-js` | Handlebars.js | logo |
| `handshake` | Handshake | logo |
| `handshake-protocol` | Handshake | logo |
| `happycow` | HappyCow | logo |
| `haproxy` | HAProxy | logo |
| `harbor` | Harbor | logo |
| `harmonyos` | HarmonyOS | logo, hmos |
| `hashcat` | Hashcat | logo |
| `hashicorp` | HashiCorp | logo |
| `hashnode` | Hashnode | logo |
| `haskell` | Haskell | logo |
| `hasura` | Hasura | logo |
| `hatena-bookmark` | Hatena Bookmark | logo |
| `have-i-been-pwned` | Have I Been Pwned | logo, hibp |
| `havells` | Havells | logo |
| `haxe` | Haxe | logo |
| `haystack` | Haystack | logo |
| `hbo` | HBO | logo |
| `hbo-max` | HBO Max | logo |
| `hcl` | HCL | logo |
| `hdfc-bank` | HDFC Bank | logo, hdb |
| `headless-ui` | Headless UI | logo |
| `headphone-zone` | Headphone Zone | logo |
| `headspace` | Headspace | logo |
| `hearth` | Hearth | logo |
| `hearthis-at` | hearthis.at | logo |
| `hedera` | Hedera | logo |
| `hedgedoc` | HedgeDoc | logo |
| `helium` | Helium | logo |
| `helium-browser` | Helium Browser | logo |
| `helix` | Helix | logo |
| `hellofresh` | HelloFresh | logo |
| `helly-hansen` | Helly Hansen | logo |
| `helm` | Helm | logo |
| `help-scout` | Help Scout | logo |
| `helpdesk` | HelpDesk | logo |
| `hepsiemlak` | Hepsiemlak | logo |
| `here` | HERE | logo |
| `hermes` | Hermes | logo |
| `heroic-games-launcher` | Heroic Games Launcher | logo |
| `heroui` | HeroUI | logo |
| `hetzner` | Hetzner | logo |
| `hevy` | Hevy | logo |
| `hexlet` | Hexlet | logo |
| `hexo` | Hexo | logo |
| `hey` | HEY | logo |
| `hi-bob` | Hi Bob | logo, bob |
| `hibernate` | Hibernate | logo |
| `hilton` | Hilton | logo |
| `hilton-hotels-and-resorts` | Hilton Hotels & Resorts | logo |
| `hitachi` | Hitachi | logo |
| `hive` | Hive | logo |
| `hive-blockchain` | Hive | logo |
| `hivemq` | HiveMQ | logo |
| `homarr` | Homarr | logo |
| `home-assistant` | Home Assistant | logo |
| `home-assistant-community-store` | Home Assistant Community Store | logo |
| `homeadvisor` | HomeAdvisor | logo |
| `homebrew` | Homebrew | logo |
| `homebridge` | Homebridge | logo |
| `homepage` | Homepage | logo |
| `homify` | homify | logo |
| `honda` | Honda | logo |
| `honey` | Honey | logo |
| `honeybadger` | Honeybadger | logo |
| `honeygain` | Honeygain | logo |
| `hono` | Hono | logo |
| `honor` | Honor | logo |
| `hootsuite` | Hootsuite | logo |
| `hoppscotch` | Hoppscotch | logo |
| `hostinger` | Hostinger | logo |
| `hotels-com` | Hotels.com | logo |
| `hotjar` | Hotjar | logo |
| `hotwire` | Hotwire | logo |
| `houdini` | Houdini | logo |
| `houzz` | Houzz | logo |
| `hp` | HP | logo |
| `hsbc` | HSBC | logo |
| `htc` | HTC | logo |
| `htc-vive` | HTC Vive | logo |
| `html-academy` | HTML Academy | logo |
| `html5` | HTML5 | logo |
| `htmx` | htmx | logo |
| `htop` | htop | logo |
| `httpie` | HTTPie | logo |
| `huawei` | Huawei | logo |
| `hubspot` | HubSpot | logo |
| `hugging-face` | Hugging Face | logo |
| `hugo` | Hugo | logo |
| `humble-bundle` | Humble Bundle | logo |
| `humhub` | HumHub | logo |
| `hungry-jack-s` | Hungry Jack's | logo |
| `husqvarna` | Husqvarna | logo |
| `hyper` | Hyper | logo |
| `hyperskill` | Hyperskill | logo |
| `hyperx` | HyperX | logo |
| `hypit` | Hypit | logo |
| `hypothesis` | Hypothesis | logo |
| `hyprland` | Hyprland | logo |
| `hyundai` | Hyundai | logo |
| `i18next` | i18next | logo |
| `i3` | i3 | logo |
| `iata` | IATA | logo |
| `ibeacon` | iBeacon | logo |
| `iberia` | Iberia | logo |
| `iced` | Iced | logo |
| `iceland` | Iceland | logo |
| `icici-bank` | ICICI Bank | logo |
| `icinga` | Icinga | logo |
| `icloud` | iCloud | logo |
| `icomoon` | IcoMoon | logo |
| `icon` | ICON | logo |
| `iconfinder` | Iconfinder | logo |
| `iconify` | Iconify | logo |
| `iconjar` | IconJar | logo |
| `icons8` | Icons8 | logo |
| `icq` | ICQ | logo |
| `ieee` | IEEE | logo |
| `ifixit` | iFixit | logo |
| `ifood` | iFood | logo |
| `ifttt` | IFTTT | logo |
| `igdb` | IGDB | logo |
| `ign` | IGN | logo |
| `iheartradio` | iHeartRadio | logo |
| `ikea` | IKEA | logo |
| `ile-de-france-mobilites` | Île-de-France Mobilités | logo |
| `ilovepdf` | iLovePDF | logo |
| `image-sc` | Image.sc | logo |
| `image-toolbox` | Image Toolbox | logo |
| `imagej` | ImageJ | logo |
| `imdb` | IMDb | logo |
| `imessage` | iMessage | logo |
| `imgur` | Imgur | logo |
| `immer` | Immer | logo |
| `immersive-translate` | Immersive Translate | logo |
| `immich` | Immich | logo |
| `imou` | Imou | logo |
| `improvmx` | ImprovMX | logo |
| `indeed` | Indeed | logo |
| `indian-super-league` | Indian Super League | logo |
| `indie-hackers` | Indie Hackers | logo |
| `indieweb` | IndieWeb | logo |
| `indigo` | IndiGo | logo |
| `inductive-automation` | Inductive Automation | logo |
| `inertia` | Inertia | logo |
| `infiniti` | INFINITI | logo |
| `infinityfree` | InfinityFree | logo |
| `influxdb` | InfluxDB | logo |
| `infomaniak` | Infomaniak | logo |
| `infoq` | InfoQ | logo |
| `infosys` | Infosys | logo |
| `infracost` | Infracost | logo |
| `infuse` | Infuse | logo |
| `ingress` | Ingress | logo |
| `inkdrop` | Inkdrop | logo |
| `inkscape` | Inkscape | logo |
| `inoreader` | Inoreader | logo |
| `inquirer` | Inquirer | logo |
| `insomnia` | Insomnia | logo |
| `inspire` | INSPIRE | logo |
| `insta360` | Insta360 | logo |
| `instacart` | Instacart | logo |
| `instagram` | Instagram | logo |
| `instapaper` | Instapaper | logo |
| `instatus` | Instatus | logo |
| `instructables` | Instructables | logo |
| `instructure` | Instructure | logo |
| `intel` | Intel | logo |
| `intellij-idea` | IntelliJ IDEA | logo |
| `interaction-design-foundation` | Interaction Design Foundation | logo |
| `interactjs` | InteractJS | logo |
| `interbase` | Interbase | logo |
| `intercom` | Intercom | logo |
| `intermarche` | Intermarche | logo |
| `internet-archive` | Internet Archive | logo |
| `internet-computer` | Internet Computer | logo, internet-computer-protocol |
| `intigriti` | Intigriti | logo |
| `intuit` | Intuit | logo |
| `invidious` | Invidious | logo |
| `invoice-ninja` | Invoice Ninja | logo |
| `iobroker` | ioBroker | logo |
| `ionic` | Ionic | logo |
| `ionos` | Ionos | logo |
| `ios` | iOS | logo |
| `iota` | IOTA | logo |
| `ipfs` | IPFS | logo |
| `iris` | IRIS | logo |
| `irobot` | iRobot | logo |
| `isc2` | ISC2 | logo, isc-2 |
| `isro` | ISRO | logo, indian-space-research-organization |
| `issuu` | Issuu | logo |
| `istio` | Istio | logo |
| `itch-io` | Itch.io | logo |
| `iterm2` | iTerm2 | logo |
| `itunes` | iTunes | logo |
| `itvx` | ITVx | logo |
| `iveco` | IVECO | logo |
| `jabber` | Jabber | logo |
| `jaeger` | Jaeger | logo |
| `jameson` | Jameson | logo |
| `jamstack` | Jamstack | logo |
| `japan-airlines` | Japan Airlines | logo |
| `jasmine` | Jasmine | logo |
| `javascript` | JavaScript | logo |
| `jbl` | JBL | logo |
| `jcb` | JCB | logo |
| `jdoodle` | JDoodle | logo |
| `jeep` | Jeep | logo |
| `jekyll` | Jekyll | logo |
| `jellyfin` | Jellyfin | logo |
| `jenkins` | Jenkins | logo |
| `jest` | Jest | logo |
| `jet` | JET | logo |
| `jetblue` | JetBlue | logo |
| `jetbrains` | JetBrains | logo |
| `jetpack-compose` | Jetpack Compose | logo |
| `jfrog` | JFrog | logo |
| `jfrog-pipelines` | JFrog Pipelines | logo |
| `jhipster` | JHipster | logo |
| `jinja` | Jinja | logo |
| `jio` | Jio | logo |
| `jira` | Jira | logo |
| `jira-software` | Jira Software | logo |
| `jitpack` | JitPack | logo |
| `jitsi` | Jitsi | logo |
| `john-deere` | John Deere | logo |
| `joomla` | Joomla | logo |
| `joplin` | Joplin | logo |
| `jordan` | Jordan | logo |
| `jouav` | JOUAV | logo |
| `jovian` | Jovian | logo |
| `jpeg` | JPEG | logo |
| `jquery` | jQuery | logo |
| `jr-group` | JR Group | logo |
| `jsdelivr` | jsDelivr | logo |
| `jsfiddle` | JSFiddle | logo |
| `json` | JSON | logo |
| `json-web-tokens` | JSON Web Tokens | logo |
| `jsr` | JSR | logo |
| `jss` | JSS | logo |
| `juce` | JUCE | logo |
| `juejin` | Juejin | logo |
| `juke` | JUKE | logo |
| `julia` | Julia | logo |
| `juniper-networks` | Juniper Networks | logo |
| `junit5` | JUnit5 | logo |
| `jupyter` | Jupyter | logo |
| `just` | Just | logo |
| `just-eat` | Just Eat | logo, just-eat-takeaway-com |
| `justgiving` | JustGiving | logo |
| `k3s` | K3s | logo |
| `k6` | k6 | logo, grafana-k6 |
| `kaggle` | Kaggle | logo |
| `kagi` | Kagi | logo |
| `kahoot` | Kahoot! | logo |
| `kaios` | KaiOS | logo |
| `kakao` | Kakao | logo |
| `kakaotalk` | KakaoTalk | logo |
| `kali-linux` | Kali Linux | logo |
| `kamailio` | Kamailio | logo |
| `kando` | Kando | logo |
| `kaniko` | Kaniko | logo |
| `karakeep` | Karakeep | logo |
| `karlsruher-verkehrsverbund` | Karlsruher Verkehrsverbund | logo |
| `kasa-smart` | Kasa Smart | logo |
| `kashflow` | KashFlow | logo |
| `kaspersky` | Kaspersky | logo |
| `katana` | Katana | logo |
| `kaufland` | Kaufland | logo |
| `kde` | KDE | logo |
| `kde-neon` | KDE neon | logo |
| `kde-plasma` | KDE Plasma | logo |
| `kdenlive` | Kdenlive | logo |
| `kedro` | Kedro | logo |
| `keenetic` | Keenetic | logo |
| `keep-a-changelog` | Keep a Changelog | logo |
| `keepassxc` | KeePassXC | logo |
| `keeper` | Keeper | logo |
| `keeweb` | KeeWeb | logo |
| `kenmei` | Kenmei | logo |
| `kentico` | Kentico | logo |
| `keploy` | Keploy | logo |
| `keras` | Keras | logo |
| `keybase` | Keybase | logo |
| `keycdn` | KeyCDN | logo |
| `keycloak` | Keycloak | logo |
| `keystone` | Keystone | logo |
| `kfc` | KFC | logo, kentucky-fried-chicken |
| `khan-academy` | Khan Academy | logo |
| `khronos-group` | Khronos Group | logo |
| `kia` | Kia | logo |
| `kibana` | Kibana | logo |
| `kicad` | KiCad | logo |
| `kick` | Kick | logo |
| `kickstarter` | Kickstarter | logo |
| `kik` | Kik | logo |
| `kimi` | Kimi | logo |
| `kingston-technology` | Kingston Technology | logo, kingston |
| `kinopoisk` | Kinopoisk | logo |
| `kinsta` | Kinsta | logo |
| `kirby` | Kirby | logo |
| `kit` | Kit | logo |
| `kitsu` | Kitsu | logo |
| `kitty` | kitty | logo |
| `kiwix` | Kiwix | logo |
| `klarna` | Klarna | logo |
| `kleinanzeigen` | Kleinanzeigen | logo, ebay-kleinanzeigen |
| `klm` | KLM | logo |
| `klook` | Klook | logo |
| `knative` | Knative | logo |
| `knex-js` | Knex.js | logo |
| `knime` | KNIME | logo |
| `knip` | Knip | logo |
| `knowledgebase` | KnowledgeBase | logo |
| `known` | Known | logo |
| `ko-fi` | Ko-fi | logo |
| `koa` | Koa | logo |
| `koc` | Koc | logo |
| `kodak` | Kodak | logo |
| `kodi` | Kodi | logo |
| `kodular` | Kodular | logo |
| `koenigsegg` | Koenigsegg | logo |
| `kofax` | Kofax | logo |
| `komoot` | Komoot | logo |
| `konami` | Konami | logo |
| `kong` | Kong | logo |
| `kongregate` | Kongregate | logo |
| `konva` | Konva | logo |
| `koreader` | KOReader | logo |
| `kotlin` | Kotlin | logo |
| `koyeb` | Koyeb | logo |
| `kred` | Kred | logo |
| `krita` | Krita | logo |
| `ktm` | KTM | logo |
| `ktor` | Ktor | logo |
| `kuaishou` | Kuaishou | logo |
| `kubernetes` | Kubernetes | logo |
| `kubespray` | Kubespray | logo |
| `kubuntu` | Kubuntu | logo |
| `kucoin` | KuCoin | logo |
| `kueski` | Kueski | logo |
| `kuma` | Kuma | logo |
| `kununu` | Kununu | logo |
| `kuula` | Kuula | logo |
| `kx` | KX | logo |
| `kyocera` | Kyocera | logo |
| `l-equipe` | L'Équipe | logo |
| `labex` | LabEx | logo |
| `labview` | LabVIEW | logo |
| `lada` | LADA | logo |
| `lamborghini` | Lamborghini | logo |
| `langchain` | LangChain | logo |
| `langchain-corporate` | LangChain Corporate | logo |
| `langflow` | Langflow | logo |
| `langgraph` | LangGraph | logo |
| `languagetool` | LanguageTool | logo |
| `lapce` | Lapce | logo |
| `laragon` | Laragon | logo |
| `laravel` | Laravel | logo |
| `laravel-horizon` | Laravel Horizon | logo |
| `laravel-nova` | Laravel Nova | logo |
| `last-fm` | Last.fm | logo |
| `lastpass` | LastPass | logo |
| `latex` | LaTeX | logo |
| `launchpad` | Launchpad | logo |
| `lazarus` | Lazarus | logo |
| `lazyvim` | LazyVim | logo |
| `lbry` | LBRY | logo |
| `leader-price` | Leader Price | logo |
| `leaflet` | Leaflet | logo |
| `league-of-legends` | League of Legends | logo |
| `leanpub` | Leanpub | logo |
| `leetcode` | LeetCode | logo |
| `lefthook` | Lefthook | logo |
| `legacy-games` | Legacy Games | logo |
| `leica` | Leica | logo |
| `lemmy` | Lemmy | logo |
| `lemon-squeezy` | Lemon Squeezy | logo |
| `lenovo` | Lenovo | logo |
| `lens` | Lens | logo |
| `leptos` | Leptos | logo |
| `lerna` | Lerna | logo |
| `leroy-merlin` | Leroy Merlin | logo |
| `les-libraires` | Les libraires | logo |
| `less` | Less | logo |
| `let-s-encrypt` | Let's Encrypt | logo |
| `letterboxd` | Letterboxd | logo |
| `levels-fyi` | levels.fyi | logo |
| `lg` | LG | logo |
| `li-ning` | Li-Ning | logo |
| `libera-chat` | Libera.Chat | logo |
| `liberapay` | Liberapay | logo |
| `libraries-io` | Libraries.io | logo |
| `librarything` | LibraryThing | logo |
| `libreoffice` | LibreOffice | logo |
| `libreoffice-base` | LibreOffice Base | logo |
| `libreoffice-calc` | LibreOffice Calc | logo |
| `libreoffice-draw` | LibreOffice Draw | logo |
| `libreoffice-impress` | LibreOffice Impress | logo |
| `libreoffice-math` | LibreOffice Math | logo |
| `libreoffice-writer` | LibreOffice Writer | logo |
| `libretranslate` | LibreTranslate | logo |
| `libretube` | LibreTube | logo |
| `librewolf` | LibreWolf | logo |
| `libuv` | libuv | logo |
| `lichess` | Lichess | logo |
| `lidl` | Lidl | logo |
| `lifx` | LIFX | logo |
| `lightburn` | LightBurn | logo |
| `lighthouse` | Lighthouse | logo |
| `lightning` | Lightning | logo |
| `limesurvey` | LimeSurvey | logo |
| `line` | LINE | logo |
| `lineageos` | LineageOS | logo |
| `linear` | Linear | logo |
| `linkerd` | Linkerd | logo |
| `linkfire` | Linkfire | logo |
| `linksys` | Linksys | logo |
| `linktree` | Linktree | logo |
| `linkvertise` | Linkvertise | logo |
| `linphone` | Linphone | logo |
| `lintcode` | LintCode | logo |
| `linux` | Linux | logo |
| `linux-containers` | Linux Containers | logo |
| `linux-foundation` | Linux Foundation | logo |
| `linux-mint` | Linux Mint | logo |
| `linux-professional-institute` | Linux Professional Institute | logo |
| `linuxserver` | LinuxServer | logo |
| `lion-air` | Lion Air | logo |
| `liquibase` | Liquibase | logo |
| `listenhub` | ListenHub | logo |
| `listmonk` | listmonk | logo |
| `lit` | Lit | logo |
| `litecoin` | Litecoin | logo |
| `literal` | Literal | logo |
| `litiengine` | LITIENGINE | logo |
| `livechat` | LiveChat | logo |
| `livejournal` | LiveJournal | logo |
| `livekit` | LiveKit | logo |
| `livewire` | Livewire | logo |
| `llvm` | LLVM | logo |
| `lm-studio` | LM Studio | logo, bionic, lm-studio-bionic, lmstudio |
| `lmms` | LMMS | logo |
| `lobsters` | Lobsters | logo |
| `local` | Local | logo |
| `localsend` | LocalSend | logo |
| `localxpose` | LocalXpose | logo |
| `locust` | Locust | logo |
| `lodash` | Lodash | logo |
| `logmein` | LogMeIn | logo |
| `logseq` | Logseq | logo |
| `logstash` | Logstash | logo |
| `longhorn` | Longhorn | logo |
| `looker` | Looker | logo |
| `loom` | Loom | logo |
| `loop` | Loop | logo |
| `loopback` | LoopBack | logo |
| `loops` | Loops | logo |
| `loot-crate` | Loot Crate | logo |
| `lospec` | Lospec | logo |
| `lot-polish-airlines` | LOT Polish Airlines | logo |
| `lottiefiles` | LottieFiles | logo |
| `ltspice` | LTspice | logo |
| `lua` | Lua | logo |
| `luanti` | Luanti | logo |
| `luau` | Luau | logo |
| `lubuntu` | Lubuntu | logo |
| `lucia` | Lucia | logo |
| `lucid` | Lucid | logo |
| `lucide` | Lucide | logo |
| `ludwig` | Ludwig | logo |
| `lufthansa` | Lufthansa | logo |
| `lumen` | Lumen | logo |
| `lunacy` | Lunacy | logo |
| `luogu` | Luogu | logo |
| `lutris` | Lutris | logo |
| `lvgl` | LVGL | logo, light-and-versatile-graphics-library |
| `lydia` | Lydia | logo |
| `lyft` | Lyft | logo |
| `m5stack` | M5Stack | logo |
| `maas` | MAAS | logo |
| `macos` | macOS | logo |
| `macpaw` | MacPaw | logo |
| `macports` | MacPorts | logo |
| `macy-s` | Macy's | logo |
| `magasins-u` | Magasins U | logo |
| `magic` | Magic | logo |
| `magisk` | Magisk | logo |
| `mahindra` | Mahindra | logo |
| `mail-com` | mail.com | logo |
| `mail-ru` | Mail.Ru | logo |
| `mailbox` | mailbox | logo |
| `mailchimp` | MailChimp | logo |
| `mailgun` | Mailgun | logo |
| `mailtrap` | Mailtrap | logo |
| `mainwp` | MainWP | logo |
| `major-league-hacking` | Major League Hacking | logo |
| `make` | Make | logo |
| `makerbot` | MakerBot | logo |
| `malt` | Malt | logo |
| `malwarebytes` | Malwarebytes | logo |
| `mamba-ui` | Mamba UI | logo |
| `mamp` | MAMP | logo |
| `man` | MAN | logo |
| `manageiq` | ManageIQ | logo |
| `mangacollec` | Mangacollec | logo |
| `mangaupdates` | MangaUpdates | logo, baka-updates-manga |
| `manjaro` | Manjaro | logo |
| `mantine` | Mantine | logo |
| `mapbox` | Mapbox | logo |
| `mapillary` | Mapillary | logo |
| `maplibre` | MapLibre | logo |
| `maptiler` | MapTiler | logo |
| `mariadb` | MariaDB | logo |
| `mariadb-foundation` | MariaDB Foundation | logo |
| `markdown` | Markdown | logo |
| `marko` | Marko | logo |
| `marriott` | Marriott | logo |
| `marvelapp` | MarvelApp | logo |
| `maserati` | Maserati | logo |
| `mastercard` | MasterCard | logo |
| `mastercomfig` | mastercomfig | logo |
| `mastodon` | Mastodon | logo |
| `material-design` | Material Design | logo |
| `material-design-icons` | Material Design Icons | logo |
| `material-for-mkdocs` | Material for MkDocs | logo |
| `matillion` | Matillion | logo |
| `matomo` | Matomo | logo |
| `matrix` | Matrix | logo |
| `matter-js` | Matter.js | logo |
| `mattermost` | Mattermost | logo |
| `matternet` | Matternet | logo |
| `mautic` | Mautic | logo |
| `max` | Max | logo |
| `max-planck-gesellschaft` | Max-Planck-Gesellschaft | logo |
| `maytag` | Maytag | logo |
| `mazda` | Mazda | logo |
| `maze` | Maze | logo |
| `mcafee` | McAfee | logo |
| `mcdonald-s` | McDonald's | logo |
| `mclaren` | McLaren | logo |
| `mdblist` | MDBList | logo |
| `mdbook` | mdBook | logo |
| `mdn-web-docs` | MDN Web Docs | logo |
| `mdx` | MDX | logo |
| `mealie` | Mealie | logo |
| `mediafire` | MediaFire | logo |
| `mediamarkt` | MediaMarkt | logo |
| `mediapipe` | MediaPipe | logo |
| `mediatek` | MediaTek | logo |
| `medibang-paint` | MediBang Paint | logo |
| `medium` | Medium | logo |
| `medusa` | Medusa | logo |
| `meetup` | Meetup | logo |
| `mega` | MEGA | logo |
| `meilisearch` | Meilisearch | logo |
| `meituan` | Meituan | logo |
| `meizu` | Meizu | logo |
| `mendeley` | Mendeley | logo |
| `mentorcruise` | MentorCruise | logo |
| `mercado-pago` | Mercado Pago | logo |
| `merck` | Merck | logo |
| `mercurial` | Mercurial | logo |
| `mermaid` | Mermaid | logo |
| `messenger` | Messenger | logo |
| `meta` | Meta | logo |
| `meta-ai` | Meta AI | logo |
| `metabase` | Metabase | logo |
| `metacritic` | Metacritic | logo |
| `metafilter` | MetaFilter | logo |
| `metager` | MetaGer | logo |
| `metasploit` | Metasploit | logo |
| `meteor` | Meteor | logo |
| `metro` | Metro | logo |
| `metro-de-la-ciudad-de-mexico` | Metro de la Ciudad de México | logo |
| `metro-de-madrid` | Metro de Madrid | logo |
| `metro-de-paris` | Métro de Paris | logo |
| `mewe` | MeWe | logo |
| `mezmo` | Mezmo | logo |
| `mg` | MG | logo, morris-garages |
| `micro-bit` | micro:bit | logo |
| `micro-blog` | Micro.blog | logo |
| `micro-editor` | Micro Editor | logo |
| `micropython` | MicroPython | logo |
| `microstation` | Microstation | logo |
| `microstrategy` | MicroStrategy | logo |
| `midi` | MIDI | logo |
| `migadu` | Migadu | logo |
| `mihon` | Mihon | logo |
| `mihoyo` | miHoYo | logo |
| `mikrotik` | MikroTik | logo |
| `milanote` | Milanote | logo |
| `milvus` | Milvus | logo |
| `minds` | Minds | logo |
| `mingw-w64` | MinGW-w64 | logo |
| `mini` | Mini | logo |
| `minimax` | MiniMax | logo |
| `minio` | MinIO | logo |
| `mintlify` | Mintlify | logo |
| `minutemailer` | Minutemailer | logo |
| `miraheze` | Miraheze | logo |
| `miro` | Miro | logo |
| `misskey` | Misskey | logo |
| `mistral-ai` | Mistral AI | logo |
| `mitsubishi` | Mitsubishi | logo |
| `mix` | Mix | logo |
| `mixcloud` | Mixcloud | logo |
| `mixpanel` | Mixpanel | logo |
| `mlb` | MLB | logo, major-league-baseball |
| `mlflow` | MLflow | logo |
| `mobx` | MobX | logo |
| `mobx-state-tree` | MobX-State-Tree | logo |
| `mocha` | Mocha | logo |
| `mock-service-worker` | Mock Service Worker | logo |
| `modal` | Modal | logo |
| `model-context-protocol` | Model Context Protocol | logo, mcp |
| `modelscope` | ModelScope | logo |
| `modin` | Modin | logo |
| `modrinth` | Modrinth | logo |
| `modx` | MODX | logo |
| `mojeek` | Mojeek | logo |
| `moleculer` | Moleculer | logo |
| `momenteo` | Momenteo | logo |
| `monero` | Monero | logo |
| `moneygram` | MoneyGram | logo |
| `mongodb` | MongoDB | logo |
| `mongoose` | Mongoose | logo |
| `mongoosedotws` | Mongoose | logo |
| `monica` | Monica | logo |
| `monkey-tie` | monkey tie | logo |
| `monkeytype` | Monkeytype | logo |
| `monogame` | MonoGame | logo |
| `monoprix` | Monoprix | logo |
| `monster` | Monster | logo |
| `monzo` | Monzo | logo |
| `moo` | Moo | logo |
| `moodle` | Moodle | logo |
| `moonrepo` | Moonrepo | logo |
| `moonshot-ai` | Moonshot AI | logo |
| `moq` | Moq | logo |
| `moqups` | Moqups | logo |
| `morrisons` | Morrisons | logo |
| `moscow-metro` | Moscow Metro | logo |
| `motorola` | Motorola | logo |
| `movistar` | Movistar | logo |
| `mozilla` | Mozilla | logo |
| `mpv` | mpv | logo |
| `mqtt` | MQTT | logo |
| `msi` | MSI | logo, micro-star-international |
| `msi-business` | MSI Business | logo |
| `mta` | MTA | logo |
| `mtr` | MTR | logo |
| `mubi` | MUBI | logo |
| `mui` | MUI | logo, material-ui |
| `muller` | Müller | logo |
| `mullvad` | Mullvad | logo, mullvad-vpn |
| `multisim` | Multisim | logo |
| `mumble` | Mumble | logo |
| `muo` | MUO | logo, makeuseof |
| `mural` | Mural | logo |
| `musicbrainz` | MusicBrainz | logo |
| `mx-linux` | MX Linux | logo |
| `myanimelist` | MyAnimeList | logo, mal |
| `myget` | MyGet | logo |
| `myob` | MYOB | logo |
| `myshows` | MyShows | logo |
| `myspace` | Myspace | logo |
| `mysql` | MySQL | logo |
| `n26` | N26 | logo |
| `n8n` | n8n | logo |
| `namebase` | Namebase | logo |
| `namecheap` | Namecheap | logo |
| `namemc` | NameMC | logo |
| `namesilo` | NameSilo | logo |
| `namu-wiki` | Namu Wiki | logo |
| `nano` | Nano | logo |
| `nano-stores` | Nano Stores | logo |
| `napster` | Napster | logo |
| `nasa` | NASA | logo |
| `national-grid` | National Grid | logo |
| `national-rail` | National Rail | logo |
| `nativescript` | NativeScript | logo |
| `nats-io` | NATS.io | logo |
| `naver` | Naver | logo |
| `nba` | NBA | logo |
| `nbb` | NBB | logo |
| `nbc` | NBC | logo |
| `ndi` | NDI | logo |
| `ndr` | NDR | logo |
| `near` | NEAR | logo |
| `nebula` | Nebula | logo |
| `nec` | NEC | logo |
| `nederlandse-spoorwegen` | Nederlandse Spoorwegen | logo |
| `neo4j` | Neo4j | logo |
| `neon` | Neon | logo |
| `neovim` | Neovim | logo |
| `neptune` | Neptune | logo |
| `nestjs` | NestJS | logo |
| `netapp` | NetApp | logo |
| `netbsd` | NetBSD | logo |
| `netcup` | netcup | logo |
| `netdata` | Netdata | logo |
| `netease-cloud-music` | NetEase Cloud Music | logo |
| `netflix` | Netflix | logo |
| `netgear` | NETGEAR | logo |
| `netim` | Netim | logo |
| `netlify` | Netlify | logo |
| `nette` | Nette | logo |
| `netto` | Netto | logo |
| `neutralinojs` | Neutralinojs | logo |
| `new-api` | New API | logo |
| `new-balance` | New Balance | logo |
| `new-japan-pro-wrestling` | New Japan Pro-Wrestling | logo, njpw |
| `new-relic` | New Relic | logo |
| `new-york-times` | New York Times | logo |
| `newegg` | Newegg | logo |
| `newgrounds` | Newgrounds | logo |
| `newpipe` | NewPipe | logo |
| `nexon` | NEXON | logo |
| `next-js` | Next.js | logo |
| `nextbike` | nextbike | logo |
| `nextbillion-ai` | NextBillion.ai | logo |
| `nextcloud` | Nextcloud | logo |
| `nextdns` | NextDNS | logo |
| `nextdoor` | Nextdoor | logo |
| `nextflow` | Nextflow | logo |
| `nextra` | Nextra | logo |
| `nf-core` | nf-core | logo |
| `nfc` | NFC | logo |
| `nginx` | NGINX | logo |
| `nginx-proxy-manager` | Nginx Proxy Manager | logo |
| `ngrok` | ngrok | logo |
| `ngrx` | NgRx | logo |
| `nhl` | NHL | logo, national-hockey-league |
| `nhost` | Nhost | logo |
| `nicehash` | NiceHash | logo |
| `niconico` | niconico | logo |
| `nike` | Nike | logo |
| `nikon` | Nikon | logo |
| `nim` | Nim | logo |
| `nine-9designs` | 99designs | logo |
| `nine-gag` | 9GAG | logo |
| `niri` | niri | logo |
| `nissan` | Nissan | logo |
| `nixos` | NixOS | logo |
| `nobara-linux` | Nobara Linux | logo |
| `node-js` | Node.js | logo |
| `node-red` | Node-RED | logo |
| `nodebb` | NodeBB | logo |
| `nodegui` | NodeGui | logo |
| `nodemon` | Nodemon | logo |
| `nokia` | Nokia | logo |
| `nomad` | Nomad | logo |
| `norco` | Norco | logo |
| `nordic-semiconductor` | Nordic Semiconductor | logo |
| `nordvpn` | NordVPN | logo |
| `normalize-css` | Normalize.css | logo |
| `norton` | Norton | logo |
| `norwegian` | Norwegian | logo |
| `note` | Note | logo |
| `notebooklm` | NotebookLM | logo |
| `notepad-plus-plus` | Notepad++ | logo |
| `notesnook` | Notesnook | logo |
| `notion` | Notion | logo |
| `notist` | Notist | logo |
| `noun-project` | Noun Project | logo |
| `novu` | Novu | logo |
| `now` | NOW | logo |
| `npm` | npm | logo |
| `nrwl` | Nrwl | logo |
| `nsis` | NSIS | logo, nullsoft-scriptable-install-system |
| `ntfy` | ntfy | logo |
| `nubank` | Nubank | logo |
| `nucleo` | Nucleo | logo |
| `nuget` | NuGet | logo |
| `nuke` | Nuke | logo |
| `numba` | Numba | logo |
| `numpy` | NumPy | logo |
| `nunjucks` | Nunjucks | logo |
| `nushell` | Nushell | logo |
| `nutanix` | Nutanix | logo |
| `nuxt` | Nuxt | logo, nuxt-js |
| `nvidia` | NVIDIA | logo |
| `nvm` | nvm | logo |
| `nx` | Nx | logo |
| `nxp` | NXP | logo |
| `nzxt` | NZXT | logo |
| `o-reilly` | O'Reilly | logo |
| `o2` | O2 | logo |
| `obb` | ÖBB | logo, osterreichische-bundesbahnen |
| `obs-studio` | OBS Studio | logo |
| `observable` | Observable | logo |
| `obsidian` | Obsidian | logo |
| `obtainium` | Obtainium | logo |
| `ocaml` | OCaml | logo |
| `oceanbase` | OceanBase | logo |
| `oclc` | OCLC | logo |
| `oclif` | oclif | logo |
| `octane-render` | Octane Render | logo, otoy |
| `octave` | Octave | logo |
| `october-cms` | October CMS | logo |
| `octoprint` | OctoPrint | logo |
| `octopus-deploy` | Octopus Deploy | logo |
| `oculus` | Oculus | logo |
| `odido` | Odido | logo |
| `odin` | Odin | logo |
| `odnoklassniki` | Odnoklassniki | logo |
| `odoo` | Odoo | logo |
| `odysee` | Odysee | logo |
| `oh-dear` | Oh Dear | logo |
| `okcupid` | okcupid | logo |
| `okta` | Okta | logo |
| `okx` | OKX | logo |
| `ollama` | Ollama | logo |
| `omada-cloud` | Omada Cloud | logo |
| `omarchy` | Omarchy | logo |
| `one-001tracklists` | 1001Tracklists | logo |
| `one-1-1-1` | 1.1.1.1 | logo |
| `one-and-1` | 1&1 | logo |
| `one-panel` | 1Panel | logo |
| `one-password` | 1Password | logo |
| `oneplus` | OnePlus | logo |
| `onestream` | OneStream | logo |
| `onlyfans` | OnlyFans | logo |
| `onlyoffice` | ONLYOFFICE | logo |
| `onnx` | ONNX | logo |
| `onstar` | OnStar | logo |
| `oomol` | OOMOL | logo |
| `opel` | Opel | logo |
| `open-access` | Open Access | logo |
| `open-badges` | Open Badges | logo |
| `open-bug-bounty` | Open Bug Bounty | logo |
| `open-collective` | Open Collective | logo |
| `open-containers-initiative` | Open Containers Initiative | logo |
| `open-source-hardware` | Open Source Hardware | logo, oshwa |
| `open-source-initiative` | Open Source Initiative | logo |
| `open3d` | Open3D | logo |
| `openai-gym` | OpenAI Gym | logo |
| `openapi-initiative` | OpenAPI Initiative | logo |
| `openbao` | OpenBao | logo |
| `openbsd` | OpenBSD | logo |
| `opencage` | OpenCage | logo |
| `opencode` | OpenCode | logo |
| `opencritic` | OpenCritic | logo |
| `opencv` | OpenCV | logo |
| `openfaas` | OpenFaaS | logo |
| `opengl` | OpenGL | logo |
| `openhab` | openHAB | logo |
| `openid` | OpenID | logo |
| `openjdk` | OpenJDK | logo |
| `openjs-foundation` | OpenJS Foundation | logo |
| `openlayers` | Openlayers | logo |
| `openmediavault` | openmediavault | logo |
| `openmined` | OpenMined | logo |
| `opennebula` | OpenNebula | logo |
| `openproject` | OpenProject | logo |
| `openrouter` | OpenRouter | logo |
| `openscad` | OpenSCAD | logo |
| `opensea` | OpenSea | logo |
| `opensearch` | OpenSearch | logo |
| `openssl` | OpenSSL | logo |
| `openstack` | OpenStack | logo |
| `openstreetmap` | OpenStreetMap | logo |
| `opensuse` | openSUSE | logo |
| `opentelemetry` | OpenTelemetry | logo, otel |
| `opentext` | OpenText | logo, micro-focus |
| `opentofu` | OpenTofu | logo, opentf, terraform |
| `opentui` | OpenTUI | logo |
| `openverse` | Openverse | logo |
| `openvpn` | OpenVPN | logo |
| `openvsx` | OpenVSX | logo |
| `openwrt` | OpenWrt | logo |
| `openzeppelin` | OpenZeppelin | logo |
| `openzfs` | OpenZFS | logo |
| `opera` | Opera | logo |
| `opera-gx` | Opera GX | logo |
| `opnsense` | OPNsense | logo |
| `oppo` | OPPO | logo |
| `opsgenie` | Opsgenie | logo |
| `opslevel` | OpsLevel | logo |
| `optimism` | Optimism | logo |
| `optuna` | Optuna | logo |
| `orange` | Orange | logo |
| `orchard-core` | Orchard Core | logo |
| `orcid` | ORCID | logo |
| `org` | Org | logo |
| `organic-maps` | Organic Maps | logo |
| `origin` | Origin | logo |
| `ory` | Ory | logo |
| `osano` | Osano | logo |
| `osf` | OSF | logo, open-science-framework |
| `osgeo` | OSGeo | logo |
| `oshkosh` | Oshkosh | logo |
| `osmand` | OsmAnd | logo |
| `osmc` | OSMC | logo |
| `osu` | osu! | logo |
| `otto` | Otto | logo |
| `outline` | Outline | logo |
| `overcast` | Overcast | logo |
| `overleaf` | Overleaf | logo |
| `ovh` | OVH | logo |
| `owasp` | OWASP | logo |
| `owasp-dependency-check` | OWASP Dependency-Check | logo |
| `owncloud` | ownCloud | logo |
| `oxc` | Oxc | logo |
| `oxygen` | Oxygen | logo |
| `oyo` | OYO | logo |
| `p5-js` | p5.js | logo |
| `packagist` | Packagist | logo |
| `packer` | Packer | logo |
| `packt` | Packt | logo |
| `paddle` | Paddle | logo |
| `paddlepaddle` | PaddlePaddle | logo |
| `paddy-power` | Paddy Power | logo |
| `padlet` | Padlet | logo |
| `pagekit` | Pagekit | logo |
| `pagerduty` | PagerDuty | logo |
| `pagespeed-insights` | PageSpeed Insights | logo |
| `pagseguro` | PagSeguro | logo |
| `palantir` | Palantir | logo |
| `palo-alto-networks` | Palo Alto Networks | logo |
| `palo-alto-software` | Palo Alto Software | logo |
| `panasonic` | Panasonic | logo |
| `pandas` | pandas | logo |
| `pandoc` | Pandoc | logo |
| `pandora` | Pandora | logo |
| `pangolin` | Pangolin | logo |
| `pantheon` | Pantheon | logo |
| `paperless-ngx` | Paperless-ngx | logo |
| `papers-with-code` | Papers With Code | logo |
| `paperspace` | Paperspace | logo |
| `paradox-interactive` | Paradox Interactive | logo |
| `paramount-plus` | Paramount+ | logo |
| `parity-substrate` | Parity Substrate | logo |
| `parrot-security` | Parrot Security | logo |
| `parse-ly` | Parse.ly | logo |
| `passbolt` | Passbolt | logo |
| `passport` | Passport | logo |
| `pastebin` | Pastebin | logo |
| `patreon` | Patreon | logo |
| `payback` | PAYBACK | logo |
| `paychex` | Paychex | logo |
| `payhip` | Payhip | logo |
| `payload-cms` | Payload CMS | logo |
| `payoneer` | Payoneer | logo |
| `paypal` | PayPal | logo |
| `paysafe` | Paysafe | logo |
| `paytm` | Paytm | logo |
| `pcgamingwiki` | PCGamingWiki | logo |
| `pdm` | PDM | logo |
| `pdq` | PDQ | logo |
| `peak-design` | Peak Design | logo |
| `pearson` | Pearson | logo |
| `peerlist` | Peerlist | logo |
| `peertube` | PeerTube | logo |
| `pegasus-airlines` | Pegasus Airlines | logo |
| `pelican` | Pelican | logo |
| `peloton` | Peloton | logo |
| `penny` | Penny | logo |
| `penpot` | Penpot | logo |
| `percy` | Percy | logo |
| `perforce` | Perforce | logo |
| `perl` | Perl | logo |
| `perplexity` | Perplexity | logo |
| `persistent` | Persistent | logo |
| `personio` | Personio | logo |
| `pets-at-home` | Pets at Home | logo |
| `peugeot` | Peugeot | logo |
| `pexels` | Pexels | logo |
| `pfsense` | pfSense | logo |
| `phabricator` | Phabricator | logo |
| `philips-hue` | Philips Hue | logo |
| `phoenix-framework` | Phoenix Framework | logo |
| `phonepe` | PhonePe | logo |
| `phosphor-icons` | Phosphor Icons | logo |
| `photobucket` | Photobucket | logo |
| `photocrowd` | Photocrowd | logo |
| `photon` | Photon | logo |
| `photopea` | Photopea | logo |
| `php` | PHP | logo |
| `phpbb` | phpBB | logo |
| `phpmyadmin` | phpMyAdmin | logo |
| `phpstorm` | PhpStorm | logo |
| `pi` | Pi | logo |
| `pi-hole` | Pi-hole | logo |
| `pi-network` | Pi Network | logo |
| `piaggio-group` | Piaggio Group | logo |
| `piapro` | Piapro | logo |
| `picard-surgeles` | Picard Surgelés | logo |
| `picarto-tv` | Picarto.TV | logo |
| `picnic` | Picnic | logo |
| `picpay` | PicPay | logo |
| `picrew` | Picrew | logo |
| `picsart` | Picsart | logo |
| `picxy` | Picxy | logo |
| `pimcore` | Pimcore | logo |
| `pinboard` | Pinboard | logo |
| `pine-script` | Pine Script | logo |
| `pingdom` | Pingdom | logo |
| `pinia` | Pinia | logo |
| `pino` | pino | logo |
| `pinterest` | Pinterest | logo |
| `pioneer-dj` | Pioneer DJ | logo |
| `pipecat` | Pipecat | logo |
| `piped` | Piped | logo |
| `pipx` | pipx | logo |
| `pivotal-tracker` | Pivotal Tracker | logo |
| `piwigo` | Piwigo | logo |
| `pix` | Pix | logo |
| `pixabay` | Pixabay | logo |
| `pixelfed` | Pixelfed | logo |
| `pixiv` | pixiv | logo |
| `pixlr` | Pixlr | logo |
| `pkgsrc` | pkgsrc | logo |
| `plane` | Plane | logo |
| `planet` | Planet | logo |
| `planetscale` | PlanetScale | logo |
| `plangrid` | PlanGrid | logo |
| `platform-sh` | Platform.sh | logo |
| `platformio` | PlatformIO | logo |
| `platzi` | Platzi | logo |
| `plausible-analytics` | Plausible Analytics | logo |
| `playcanvas` | PlayCanvas | logo |
| `player-fm` | Player FM | logo |
| `player-me` | Player.me | logo |
| `playstation` | PlayStation | logo |
| `playstation-2` | PlayStation 2 | logo |
| `playstation-3` | PlayStation 3 | logo |
| `playstation-4` | PlayStation 4 | logo |
| `playstation-5` | PlayStation 5 | logo |
| `playstation-portable` | PlayStation Portable | logo, psp |
| `playstation-vita` | PlayStation Vita | logo |
| `pleroma` | Pleroma | logo |
| `plesk` | Plesk | logo |
| `plex` | Plex | logo |
| `plotly` | Plotly | logo |
| `plume` | Plume | logo |
| `pluralsight` | Pluralsight | logo |
| `plurk` | Plurk | logo |
| `pm2` | PM2 | logo |
| `pnpm` | pnpm | logo |
| `pocket-casts` | Pocket Casts | logo |
| `pocketbase` | PocketBase | logo |
| `podcast-addict` | Podcast Addict | logo |
| `podcast-index` | Podcast Index | logo |
| `podman` | Podman | logo |
| `poe` | Poe | logo |
| `poetry` | Poetry | logo |
| `polars` | Polars | logo |
| `polestar` | Polestar | logo |
| `polkadot` | Polkadot | logo |
| `poly` | Poly | logo |
| `polygon` | Polygon | logo, matic |
| `polymer-project` | Polymer Project | logo |
| `polywork` | Polywork | logo |
| `pomerium` | Pomerium | logo |
| `pond5` | Pond5 | logo |
| `pop-os` | Pop!_OS | logo |
| `porkbun` | Porkbun | logo |
| `porsche` | Porsche | logo |
| `portableapps-com` | PortableApps.com | logo |
| `portainer` | Portainer | logo |
| `portswigger` | PortSwigger | logo |
| `posit` | Posit | logo |
| `postcss` | PostCSS | logo |
| `postgresql` | PostgreSQL | logo |
| `posthog` | PostHog | logo |
| `postiz` | Postiz | logo |
| `postman` | Postman | logo |
| `postmates` | Postmates | logo |
| `powers` | POWERS | logo |
| `pr-co` | pr.co | logo |
| `pre-commit` | pre-commit | logo |
| `preact` | Preact | logo |
| `prefect` | Prefect | logo |
| `prek` | prek | logo |
| `premid` | PreMiD | logo |
| `premier-league` | Premier League | logo |
| `prepbytes` | PrepBytes | logo |
| `prestashop` | PrestaShop | logo |
| `presto` | Presto | logo |
| `prettier` | Prettier | logo |
| `pretzel` | Pretzel | logo |
| `prevention` | Prevention | logo |
| `prezi` | Prezi | logo |
| `primefaces` | PrimeFaces | logo |
| `primeng` | PrimeNG | logo |
| `primereact` | PrimeReact | logo |
| `primevue` | PrimeVue | logo |
| `printables` | Printables | logo |
| `prisma` | Prisma | logo |
| `prismic` | Prismic | logo |
| `private-division` | Private Division | logo |
| `private-internet-access` | Private Internet Access | logo, pia |
| `pro-tools` | Pro Tools | logo |
| `probot` | Probot | logo |
| `processing-foundation` | Processing Foundation | logo |
| `processon` | ProcessOn | logo |
| `processwire` | ProcessWire | logo |
| `product-hunt` | Product Hunt | logo |
| `progate` | Progate | logo |
| `progress` | Progress | logo |
| `prometheus` | Prometheus | logo |
| `pronouns-page` | Pronouns.page | logo |
| `prosemirror` | ProseMirror | logo |
| `prosieben` | ProSieben | logo |
| `proteus` | Proteus | logo |
| `proto-io` | Proto.io | logo |
| `protocols-io` | protocols.io | logo |
| `proton` | Proton | logo |
| `proton-calendar` | Proton Calendar | logo |
| `proton-drive` | Proton Drive | logo |
| `proton-mail` | Proton Mail | logo |
| `proton-vpn` | Proton VPN | logo |
| `protondb` | ProtonDB | logo |
| `protractor` | Protractor | logo |
| `proxmox` | Proxmox | logo |
| `pterodactyl` | Pterodactyl | logo |
| `pubg` | PUBG | logo |
| `publons` | Publons | logo |
| `pubmed` | PubMed | logo |
| `pug` | Pug | logo |
| `pulumi` | Pulumi | logo |
| `puma` | Puma | logo |
| `puppet` | Puppet | logo |
| `puppeteer` | Puppeteer | logo |
| `purescript` | PureScript | logo |
| `purgecss` | PurgeCSS | logo |
| `purism` | Purism | logo |
| `pushbullet` | Pushbullet | logo |
| `pusher` | Pusher | logo |
| `pwa` | PWA | logo, progressive-web-application |
| `pycharm` | PyCharm | logo |
| `pycqa` | PyCQA | logo |
| `pydantic` | Pydantic | logo |
| `pyg` | PyG | logo, pytorch-geometric |
| `pypi` | PyPI | logo |
| `pypy` | PyPy | logo |
| `pyscaffold` | PyScaffold | logo |
| `pysyft` | PySyft | logo |
| `pytest` | Pytest | logo |
| `python` | Python | logo |
| `pythonanywhere` | PythonAnywhere | logo |
| `pytorch` | PyTorch | logo |
| `pyup` | PyUp | logo |
| `qantas` | Qantas | logo |
| `qase` | Qase | logo |
| `qatar-airways` | Qatar Airways | logo |
| `qbittorrent` | qbittorrent | logo |
| `qdrant` | Qdrant | logo |
| `qemu` | QEMU | logo |
| `qgis` | QGIS | logo |
| `qi` | Qi | logo |
| `qiita` | Qiita | logo |
| `qiskit` | Qiskit | logo |
| `qiwi` | QIWI | logo |
| `qlik` | Qlik | logo |
| `qlty` | Qlty | logo |
| `qmk` | QMK | logo |
| `qnap` | QNAP | logo, quality-network-appliance-provider |
| `qodo` | Qodo | logo |
| `qq` | QQ | logo |
| `qt` | Qt | logo |
| `quad9` | Quad9 | logo, nine-9-9-9, quad9-dns |
| `qualcomm` | Qualcomm | logo |
| `qualtrics` | Qualtrics | logo |
| `qualys` | Qualys | logo |
| `quantcast` | Quantcast | logo |
| `quantconnect` | QuantConnect | logo |
| `quarkus` | Quarkus | logo |
| `quarto` | Quarto | logo |
| `quasar` | Quasar | logo |
| `qubes-os` | Qubes OS | logo |
| `quest` | Quest | logo |
| `quickbooks` | QuickBooks | logo |
| `quicklook` | QuickLook | logo |
| `quicktime` | QuickTime | logo |
| `quicktype` | quicktype | logo |
| `quizlet` | Quizlet | logo |
| `quora` | Quora | logo |
| `qwant` | Qwant | logo |
| `qwen` | QWen | logo |
| `qwik` | Qwik | logo |
| `qwiklabs` | Qwiklabs | logo |
| `qzone` | Qzone | logo |
| `r` | R | logo |
| `r3` | R3 | logo |
| `rabbitmq` | RabbitMQ | logo |
| `racket` | Racket | logo |
| `rad-studio` | RAD Studio | logo |
| `radar` | Radar | logo |
| `radarr` | radarr | logo |
| `radiant-earth` | Radiant Earth | logo |
| `radio-france` | Radio France | logo |
| `radix-ui` | Radix UI | logo |
| `railway` | Railway | logo |
| `rainmeter` | Rainmeter | logo |
| `rainyun` | RainYun | logo |
| `rakuten` | Rakuten | logo |
| `rakuten-kobo` | Rakuten Kobo | logo |
| `ram` | Ram | logo |
| `rancher` | Rancher | logo |
| `rapid` | Rapid | logo |
| `rarible` | Rarible | logo |
| `rasa` | Rasa | logo |
| `raspberry-pi` | Raspberry Pi | logo |
| `ratatui` | Ratatui | logo |
| `ravelry` | Ravelry | logo |
| `ray` | Ray | logo |
| `raycast` | Raycast | logo |
| `raylib` | Raylib | logo |
| `razer` | Razer | logo |
| `razorpay` | Razorpay | logo |
| `rclone` | Rclone | logo |
| `react` | React | logo |
| `react-bootstrap` | React Bootstrap | logo |
| `react-hook-form` | React Hook Form | logo |
| `react-query` | React Query | logo |
| `react-router` | React Router | logo |
| `react-table` | React Table | logo |
| `reactive-resume` | Reactive Resume | logo |
| `reactivex` | ReactiveX | logo |
| `reactos` | ReactOS | logo |
| `read-cv` | Read.cv | logo |
| `read-the-docs` | Read the Docs | logo |
| `readme` | ReadMe | logo |
| `reason` | Reason | logo |
| `reason-studios` | Reason Studios | logo |
| `recoil` | Recoil | logo |
| `red` | Red | logo |
| `red-bull` | Red Bull | logo |
| `red-candle-games` | Red Candle Games | logo |
| `red-hat` | Red Hat | logo |
| `red-hat-open-shift` | Red Hat Open Shift | logo |
| `redash` | Redash | logo |
| `redbubble` | Redbubble | logo |
| `reddit` | Reddit | logo |
| `redis` | Redis | logo |
| `redmine` | Redmine | logo |
| `redox` | Redox | logo |
| `redragon` | Redragon | logo |
| `redsys` | Redsys | logo |
| `redux` | Redux | logo |
| `redux-saga` | Redux-Saga | logo |
| `redwoodjs` | RedwoodJS | logo |
| `reebok` | Reebok | logo |
| `refine` | Refine | logo |
| `refined-github` | Refined GitHub | logo |
| `reflex` | Reflex | logo |
| `reka-ui` | Reka UI | logo |
| `relay` | Relay | logo |
| `reliance-industries-limited` | Reliance Industries Limited | logo |
| `remark` | remark | logo |
| `remedy-entertainment` | Remedy Entertainment | logo |
| `remix` | Remix | logo |
| `remove-bg` | remove.bg | logo |
| `ren-py` | Ren'Py | logo |
| `renault` | Renault | logo |
| `render` | Render | logo |
| `renovate` | Renovate | logo |
| `renren` | Renren | logo |
| `replicate` | Replicate | logo |
| `replit` | Replit | logo |
| `republic-of-gamers` | Republic of Gamers | logo, asus-rog, rog |
| `rescript` | ReScript | logo |
| `rescuetime` | RescueTime | logo |
| `researchgate` | ResearchGate | logo |
| `resend` | Resend | logo |
| `resharper` | ReSharper | logo |
| `resurrection-remix-os` | Resurrection Remix OS | logo |
| `retool` | Retool | logo |
| `retro-achievements` | Retro Achievements | logo |
| `retroarch` | RetroArch | logo |
| `retropie` | RetroPie | logo |
| `revanced` | ReVanced | logo |
| `reveal-js` | reveal.js | logo |
| `revenuecat` | RevenueCat | logo |
| `reverbnation` | ReverbNation | logo |
| `revolt-chat` | Revolt.chat | logo, revolt |
| `revolut` | Revolut | logo |
| `rewe` | REWE | logo |
| `rezgo` | Rezgo | logo |
| `rhinoceros` | Rhinoceros | logo |
| `rich` | Rich | logo |
| `rider` | Rider | logo |
| `rimac-automobili` | Rimac Automobili | logo |
| `rime` | Rime | logo |
| `ring` | Ring | logo |
| `riot-games` | Riot Games | logo |
| `ripple` | Ripple | logo |
| `risc-v` | RISC-V | logo |
| `riseup` | Riseup | logo |
| `ritz-carlton` | Ritz Carlton | logo |
| `rive` | Rive | logo |
| `roadmap-sh` | roadmap.sh | logo |
| `roam-research` | Roam Research | logo |
| `robinhood` | Robinhood | logo |
| `roblox` | Roblox | logo |
| `roblox-studio` | Roblox Studio | logo |
| `roboflow` | Roboflow | logo |
| `robot-framework` | Robot Framework | logo |
| `rocket` | Rocket | logo |
| `rocket-chat` | Rocket.Chat | logo |
| `rocksdb` | RocksDB | logo |
| `rockstar-games` | Rockstar Games | logo |
| `rockwell-automation` | Rockwell Automation | logo |
| `rocky-linux` | Rocky Linux | logo |
| `roku` | Roku | logo |
| `roll20` | Roll20 | logo |
| `rollbar` | Rollbar | logo |
| `rolldown` | Rolldown | logo |
| `rolls-royce` | Rolls-Royce | logo |
| `rollup-js` | rollup.js | logo |
| `rook` | Rook | logo |
| `roon` | Roon | logo |
| `root` | ROOT | logo |
| `root-me` | Root Me | logo |
| `roots` | Roots | logo |
| `roots-bedrock` | Roots Bedrock | logo |
| `roots-sage` | Roots Sage | logo |
| `ros` | ROS | logo |
| `rossmann` | Rossmann | logo |
| `rotary-international` | Rotary International | logo |
| `rotten-tomatoes` | Rotten Tomatoes | logo |
| `roundcube` | Roundcube | logo |
| `rsocket` | RSocket | logo |
| `rss` | RSS | logo |
| `rstudio-ide` | RStudio IDE | logo |
| `rte` | RTÉ | logo |
| `rtl` | RTL | logo |
| `rtlzwei` | RTLZWEI | logo |
| `rtm` | RTM | logo, regie-des-transports-metropolitains |
| `rubocop` | RuboCop | logo |
| `ruby` | Ruby | logo |
| `ruby-on-rails` | Ruby on Rails | logo |
| `ruby-sinatra` | Ruby Sinatra | logo |
| `rubygems` | RubyGems | logo |
| `rubymine` | RubyMine | logo |
| `ruff` | Ruff | logo |
| `rumahweb` | Rumahweb | logo |
| `rumble` | Rumble | logo |
| `rundeck` | Rundeck | logo |
| `runkeeper` | Runkeeper | logo |
| `runkit` | RunKit | logo |
| `runrun-it` | Runrun.it | logo |
| `rust` | Rust | logo |
| `rustdesk` | RustDesk | logo |
| `rustfs` | RustFS | logo |
| `rxdb` | RxDB | logo |
| `ryanair` | Ryanair | logo |
| `rye` | Rye | logo |
| `s7-airlines` | S7 Airlines | logo |
| `sabanci` | Sabanci | logo |
| `safari` | Safari | logo |
| `sage` | Sage | logo |
| `sagemath` | SageMath | logo |
| `sahibinden` | Sahibinden | logo |
| `sailfish-os` | Sailfish OS | logo |
| `sails-js` | Sails.js | logo |
| `salla` | Salla | logo |
| `salt-project` | Salt Project | logo |
| `sam-s-club` | Sam's Club | logo |
| `samsung` | Samsung | logo |
| `samsung-pay` | Samsung Pay | logo |
| `san-francisco-municipal-railway` | San Francisco Municipal Railway | logo |
| `sanic` | Sanic | logo |
| `sanity` | Sanity | logo |
| `sao-paulo-metro` | São Paulo Metro | logo |
| `sap` | SAP | logo |
| `sartorius` | Sartorius | logo |
| `sass` | Sass | logo |
| `sat-1` | Sat.1 | logo |
| `satellite` | Satellite | logo |
| `saturn` | Saturn | logo |
| `sauce-labs` | Sauce Labs | logo |
| `saudia` | Saudia | logo |
| `scala` | Scala | logo |
| `scalar` | Scalar | logo |
| `scaleway` | Scaleway | logo |
| `scan` | Scan | logo |
| `scania` | Scania | logo |
| `schneider-electric` | Schneider Electric | logo |
| `scikit-learn` | scikit-learn | logo |
| `scilab` | Scilab | logo |
| `scipy` | SciPy | logo |
| `scopus` | Scopus | logo |
| `scp-foundation` | SCP Foundation | logo |
| `scrapbox` | Scrapbox | logo |
| `scrapy` | Scrapy | logo |
| `scratch` | Scratch | logo |
| `screencastify` | Screencastify | logo |
| `scrimba` | Scrimba | logo |
| `scrollreveal` | ScrollReveal | logo |
| `scrum-alliance` | Scrum Alliance | logo |
| `scrutinizer-ci` | Scrutinizer CI | logo |
| `scylladb` | ScyllaDB | logo |
| `seafile` | Seafile | logo |
| `seagate` | Seagate | logo |
| `searxng` | SearXNG | logo |
| `seat` | SEAT | logo |
| `seatgeek` | SeatGeek | logo |
| `securityscorecard` | SecurityScorecard | logo |
| `sefaria` | Sefaria | logo |
| `sega` | Sega | logo |
| `selenium` | Selenium | logo |
| `sellfy` | Sellfy | logo |
| `semantic-release` | semantic-release | logo |
| `semantic-scholar` | Semantic Scholar | logo |
| `semantic-ui` | Semantic UI | logo |
| `semantic-ui-react` | Semantic UI React | logo |
| `semantic-web` | Semantic Web | logo |
| `semaphore-ci` | Semaphore CI | logo |
| `semrush` | Semrush | logo |
| `semver` | SemVer | logo |
| `sencha` | Sencha | logo |
| `sennheiser` | Sennheiser | logo |
| `sensu` | Sensu | logo |
| `sentry` | Sentry | logo |
| `sepa` | SEPA | logo |
| `sequelize` | Sequelize | logo |
| `servbay` | ServBay | logo |
| `server-fault` | Server Fault | logo |
| `serverless` | Serverless | logo |
| `session` | Session | logo |
| `sessionize` | Sessionize | logo |
| `setapp` | Setapp | logo |
| `setuptools` | Setuptools | logo |
| `seven-zip` | 7Zip | logo |
| `sfml` | SFML | logo |
| `shadcn-ui` | shadcn/ui | logo |
| `shadow` | Shadow | logo |
| `shanghai-metro` | Shanghai Metro | logo |
| `sharex` | ShareX | logo |
| `sharp` | sharp | logo |
| `shazam` | Shazam | logo |
| `shell` | Shell | logo |
| `shelly` | Shelly | logo |
| `shenzhen-metro` | Shenzhen Metro | logo |
| `shields-io` | Shields.io | logo |
| `shikimori` | Shikimori | logo |
| `shopee` | Shopee | logo |
| `shopify` | Shopify | logo |
| `shopware` | Shopware | logo |
| `shortcut` | Shortcut | logo |
| `showpad` | Showpad | logo |
| `showtime` | Showtime | logo |
| `showwcase` | Showwcase | logo |
| `sidekiq` | Sidekiq | logo |
| `sidequest` | SideQuest | logo |
| `siemens` | Siemens | logo |
| `sifive` | SiFive | logo |
| `signal` | Signal | logo |
| `silver-airways` | Silver Airways | logo |
| `similarweb` | Similarweb | logo |
| `simkl` | Simkl | logo |
| `simple-analytics` | Simple Analytics | logo |
| `simple-icons` | Simple Icons | logo |
| `simple-icons-cdn` | Simple Icons CDN | logo |
| `simplelocalize` | SimpleLocalize | logo |
| `simplelogin` | SimpleLogin | logo |
| `simplenote` | Simplenote | logo |
| `simplex` | SimpleX | logo |
| `sina-weibo` | Sina Weibo | logo |
| `singapore-airlines` | Singapore Airlines | logo |
| `singlestore` | SingleStore | logo |
| `sitecore` | Sitecore | logo |
| `sitepoint` | SitePoint | logo |
| `siyuan` | SiYuan | logo, sy |
| `skaffold` | Skaffold | logo |
| `skeleton` | Skeleton | logo |
| `sketch` | Sketch | logo |
| `sketchfab` | Sketchfab | logo |
| `sketchup` | SketchUp | logo |
| `skillshare` | Skillshare | logo |
| `skoda` | ŠKODA | logo |
| `sky` | Sky | logo |
| `skypack` | Skypack | logo |
| `slackware` | Slackware | logo |
| `slashdot` | Slashdot | logo |
| `slickpic` | SlickPic | logo |
| `slides` | Slides | logo |
| `slideshare` | SlideShare | logo |
| `slint` | Slint | logo |
| `smart` | smart | logo |
| `smartthings` | SmartThings | logo |
| `smashing-magazine` | Smashing Magazine | logo |
| `smoothcomp` | Smoothcomp | logo |
| `smrt` | SMRT | logo |
| `smugmug` | SmugMug | logo |
| `snapchat` | Snapchat | logo |
| `snapcraft` | Snapcraft | logo |
| `snapdragon` | Snapdragon | logo, qualcomm-snapdragon |
| `sncf` | SNCF | logo |
| `snort` | Snort | logo |
| `snowflake` | Snowflake | logo |
| `snowpack` | Snowpack | logo |
| `snyk` | Snyk | logo |
| `social-blade` | Social Blade | logo |
| `society6` | Society6 | logo |
| `socket` | Socket | logo |
| `socket-io` | Socket.io | logo |
| `softcatala` | Softcatalà | logo |
| `softpedia` | Softpedia | logo |
| `sogou` | Sogou | logo |
| `solana` | Solana | logo |
| `solid` | Solid | logo |
| `solidity` | Solidity | logo |
| `sololearn` | Sololearn | logo |
| `solus` | Solus | logo |
| `solved-ac` | solved.ac | logo |
| `sonar` | Sonar | logo |
| `sonarqube-cloud` | SonarQube Cloud | logo |
| `sonarqube-for-ide` | SonarQube for IDE | logo |
| `sonarqube-server` | SonarQube Server | logo |
| `sonarr` | sonarr | logo |
| `sonatype` | Sonatype | logo |
| `songkick` | Songkick | logo |
| `songoda` | Songoda | logo |
| `sonicwall` | SonicWall | logo |
| `sonos` | Sonos | logo |
| `sony` | Sony | logo |
| `soriana` | Soriana | logo |
| `soundcharts` | Soundcharts | logo |
| `soundcloud` | SoundCloud | logo |
| `source-engine` | Source Engine | logo |
| `sourceforge` | SourceForge | logo |
| `sourcehut` | SourceHut | logo |
| `sourcetree` | Sourcetree | logo |
| `southwest-airlines` | Southwest Airlines | logo |
| `spacemacs` | Spacemacs | logo |
| `spaceship` | Spaceship | logo |
| `spacex` | SpaceX | logo |
| `spacy` | spaCy | logo |
| `spark-ar` | Spark AR | logo |
| `sparkasse` | Sparkasse | logo |
| `sparkfun` | SparkFun | logo |
| `sparkpost` | SparkPost | logo |
| `spdx` | SPDX | logo |
| `speaker-deck` | Speaker Deck | logo |
| `spectrum` | Spectrum | logo |
| `speedtest` | Speedtest | logo |
| `speedypage` | SpeedyPage | logo |
| `sphere-online-judge` | Sphere Online Judge | logo, spoj |
| `sphinx` | Sphinx | logo |
| `spidermonkey` | SpiderMonkey | logo |
| `spigotmc` | SpigotMC | logo |
| `spine` | Spine | logo |
| `spinnaker` | Spinnaker | logo |
| `splunk` | Splunk | logo |
| `spond` | Spond | logo |
| `spotify` | Spotify | logo |
| `spotlight` | Spotlight | logo |
| `spreadshirt` | Spreadshirt | logo |
| `spreaker` | Spreaker | logo |
| `spring` | Spring | logo |
| `spring-boot` | Spring Boot | logo |
| `spring-creators` | Spring | logo |
| `spring-security` | Spring Security | logo |
| `spyder-ide` | Spyder IDE | logo |
| `sqlalchemy` | SQLAlchemy | logo |
| `sqlite` | SQLite | logo |
| `square` | Square | logo |
| `square-enix` | Square Enix | logo |
| `squarespace` | Squarespace | logo |
| `srg-ssr` | SRG SSR | logo |
| `ssrn` | SSRN | logo |
| `sst` | SST | logo |
| `stack-exchange` | Stack Exchange | logo |
| `stack-overflow` | Stack Overflow | logo |
| `stackbit` | Stackbit | logo |
| `stackblitz` | StackBlitz | logo |
| `stackedit` | StackEdit | logo |
| `stackhawk` | StackHawk | logo |
| `stackshare` | StackShare | logo |
| `stadia` | Stadia | logo |
| `staffbase` | Staffbase | logo |
| `stagetimer` | Stagetimer | logo |
| `standard-resume` | Standard Resume | logo |
| `standardjs` | StandardJS | logo |
| `star-trek` | Star Trek | logo |
| `starbucks` | Starbucks | logo |
| `stardock` | Stardock | logo |
| `starling-bank` | Starling Bank | logo |
| `starship` | Starship | logo |
| `start-gg` | start.gg | logo |
| `startpage` | Startpage | logo |
| `starz` | STARZ | logo |
| `statamic` | Statamic | logo |
| `statista` | Statista | logo |
| `statuspage` | Statuspage | logo |
| `statuspal` | Statuspal | logo |
| `steam` | Steam | logo |
| `steam-deck` | Steam Deck | logo |
| `steamdb` | SteamDB | logo |
| `steamworks` | Steamworks | logo |
| `steelseries` | Steelseries | logo |
| `steem` | Steem | logo |
| `steemit` | Steemit | logo |
| `steinberg` | Steinberg | logo |
| `stellar` | Stellar | logo |
| `stencil` | Stencil | logo |
| `stencyl` | Stencyl | logo |
| `stimulus` | Stimulus | logo |
| `stmicroelectronics` | STMicroelectronics | logo |
| `stockx` | StockX | logo |
| `stopstalk` | StopStalk | logo |
| `storyblok` | Storyblok | logo |
| `storybook` | Storybook | logo |
| `strapi` | Strapi | logo |
| `strava` | Strava | logo |
| `streamlabs` | Streamlabs | logo |
| `streamlit` | Streamlit | logo |
| `streamrunners` | StreamRunners | logo |
| `stremio` | Stremio | logo |
| `stripe` | Stripe | logo |
| `strongswan` | strongSwan | logo |
| `stryker` | Stryker | logo |
| `stubhub` | StubHub | logo |
| `studio-3t` | Studio 3T | logo |
| `styled-components` | styled-components | logo |
| `stylelint` | stylelint | logo |
| `styleshare` | StyleShare | logo |
| `stylus` | Stylus | logo |
| `subaru` | Subaru | logo |
| `sublime-text` | Sublime Text | logo |
| `substack` | Substack | logo |
| `subtitle-edit` | Subtitle Edit | logo |
| `subversion` | Subversion | logo |
| `suckless` | suckless | logo |
| `sui` | Sui | logo |
| `suitest` | Suitest | logo |
| `sumo-logic` | Sumo Logic | logo |
| `sumup` | SumUp | logo |
| `suno` | Suno | logo |
| `sunrise` | Sunrise | logo |
| `supabase` | Supabase | logo |
| `super-user` | Super User | logo |
| `supercell` | Supercell | logo |
| `supercrease` | Supercrease | logo |
| `supermicro` | Supermicro | logo |
| `surfshark` | Surfshark | logo |
| `surrealdb` | SurrealDB | logo |
| `surveymonkey` | SurveyMonkey | logo |
| `suse` | SUSE | logo |
| `suzuki` | Suzuki | logo |
| `svelte` | Svelte | logo |
| `svg` | SVG | logo |
| `svg-js` | SVG.js | logo |
| `svgo` | SVGO | logo |
| `svgtrace` | SvgTrace | logo |
| `swagger` | Swagger | logo |
| `swarm` | Swarm | logo |
| `sway` | Sway | logo, swaywm |
| `swc` | SWC | logo |
| `swift` | Swift | logo |
| `swiggy` | Swiggy | logo |
| `swiper` | Swiper | logo |
| `swisscows` | Swisscows | logo |
| `swr` | SWR | logo |
| `symantec` | Symantec | logo |
| `symbolab` | Symbolab | logo |
| `symfony` | Symfony | logo |
| `symphony` | Symphony | logo |
| `sympy` | SymPy | logo |
| `syncthing` | Syncthing | logo |
| `synology` | Synology | logo |
| `system76` | System76 | logo |
| `tabelog` | Tabelog | logo |
| `tablecheck` | TableCheck | logo |
| `taco-bell` | Taco Bell | logo |
| `tado` | tado° | logo |
| `taichi-graphics` | Taichi Graphics | logo |
| `taichi-lang` | Taichi Lang | logo |
| `tails` | Tails | logo |
| `tailscale` | Tailscale | logo |
| `tailwind-css` | Tailwind CSS | logo |
| `taipy` | Taipy | logo |
| `take-two-interactive-software` | Take-Two Interactive Software | logo |
| `talend` | Talend | logo |
| `talenthouse` | Talenthouse | logo |
| `talos` | Talos | logo |
| `tamiya` | Tamiya | logo |
| `tampermonkey` | Tampermonkey | logo |
| `tangled` | Tangled | logo |
| `tanstack` | TanStack | logo |
| `taobao` | Taobao | logo |
| `tapas` | Tapas | logo |
| `target` | Target | logo |
| `tarom` | TAROM | logo |
| `tarteaucitron` | Tarteaucitron | logo |
| `task` | Task | logo |
| `tasmota` | Tasmota | logo |
| `tata` | Tata | logo |
| `tata-consultancy-services` | Tata Consultancy Services | logo, tcs |
| `tauri` | Tauri | logo |
| `taxbuzz` | TaxBuzz | logo |
| `teal` | Teal | logo |
| `teamcity` | TeamCity | logo |
| `teamspeak` | TeamSpeak | logo |
| `teamviewer` | TeamViewer | logo |
| `techcrunch` | TechCrunch | logo |
| `ted` | TED | logo |
| `teepublic` | TeePublic | logo |
| `teespring` | Teespring | logo |
| `tekton` | Tekton | logo |
| `tele-5` | TELE 5 | logo |
| `tele-quebec` | Télé-Québec | logo |
| `telefonica` | Telefónica | logo |
| `telegram` | Telegram | logo |
| `telegraph` | Telegraph | logo |
| `telenor` | Telenor | logo |
| `temporal` | Temporal | logo |
| `tencent-hy` | Tencent Hy | logo |
| `tensorflow` | TensorFlow | logo |
| `teradata` | Teradata | logo |
| `teratail` | teratail | logo |
| `termius` | Termius | logo |
| `terraform` | Terraform | logo |
| `tesco` | Tesco | logo |
| `tesla` | Tesla | logo |
| `testcafe` | TestCafe | logo |
| `testin` | Testin | logo |
| `testing-library` | Testing Library | logo |
| `testrail` | TestRail | logo |
| `tether` | Tether | logo, usdt |
| `textpattern` | Textpattern | logo |
| `textual` | Textual | logo |
| `tga` | TGA | logo, the-game-awards |
| `thangs` | Thangs | logo |
| `thanos` | Thanos | logo |
| `the-algorithms` | The Algorithms | logo |
| `the-boring-company` | The Boring Company | logo |
| `the-conversation` | The Conversation | logo |
| `the-finals` | THE FINALS | logo |
| `the-guardian` | The Guardian | logo |
| `the-irish-times` | The Irish Times | logo |
| `the-mighty` | The Mighty | logo |
| `the-models-resource` | The Models Resource | logo |
| `the-movie-database` | The Movie Database | logo, tmdb |
| `the-north-face` | The North Face | logo |
| `the-odin-project` | The Odin Project | logo |
| `the-planetary-society` | The Planetary Society | logo |
| `the-register` | The Register | logo |
| `the-sounds-resource` | The Sounds Resource | logo |
| `the-spriters-resource` | The Spriters Resource | logo |
| `the-storygraph` | The StoryGraph | logo |
| `the-washington-post` | The Washington Post | logo |
| `the-weather-channel` | The Weather Channel | logo, weather-com |
| `thingiverse` | Thingiverse | logo |
| `things` | Things | logo |
| `thinkpad` | ThinkPad | logo |
| `thirdweb` | thirdweb | logo |
| `threadless` | Threadless | logo |
| `threads` | Threads | logo |
| `three-0-seconds-of-code` | 30 seconds of code | logo |
| `three-65-data-science` | 365 Data Science | logo |
| `three-js` | Three.js | logo |
| `three-m` | 3M | logo |
| `threema` | Threema | logo |
| `thumbtack` | Thumbtack | logo |
| `thunderbird` | Thunderbird | logo |
| `thunderstore` | Thunderstore | logo |
| `thurgauer-kantonalbank` | Thurgauer Kantonalbank | logo |
| `thymeleaf` | Thymeleaf | logo |
| `ticket-tailor` | Ticket Tailor | logo |
| `ticketmaster` | Ticketmaster | logo |
| `ticktick` | TickTick | logo |
| `tidal` | TIDAL | logo |
| `tidb` | TiDB | logo |
| `tiddlywiki` | TiddlyWiki | logo |
| `tide` | Tide | logo |
| `tidyverse` | Tidyverse | logo |
| `tietoevry` | TietoEVRY | logo |
| `tiktok` | TikTok | logo |
| `tilda-publishing` | Tilda Publishing | logo |
| `tile` | Tile | logo |
| `timescale` | Timescale | logo |
| `tina` | Tina | logo |
| `tinder` | Tinder | logo |
| `tindie` | Tindie | logo |
| `tinkercad` | Tinkercad | logo |
| `tinygrad` | tinygrad | logo |
| `tinyletter` | TinyLetter | logo |
| `tistory` | Tistory | logo |
| `tldraw` | tldraw | logo |
| `tmux` | tmux | logo |
| `todoist` | Todoist | logo |
| `toggl` | Toggl | logo |
| `toggl-track` | Toggl Track | logo |
| `tokio` | Tokio | logo |
| `tokyo-metro` | Tokyo Metro | logo |
| `toll` | Toll | logo |
| `toml` | TOML | logo |
| `tomorrowland` | Tomorrowland | logo |
| `tomtom` | TomTom | logo |
| `ton` | TON | logo |
| `top-gg` | Top.gg | logo |
| `topcoder` | Topcoder | logo |
| `toptal` | Toptal | logo |
| `tor-browser` | Tor Browser | logo |
| `tor-project` | Tor Project | logo |
| `torizon` | Torizon | logo |
| `toshiba` | Toshiba | logo |
| `totvs` | TOTVS | logo |
| `tourbox` | TourBox | logo |
| `tower` | Tower | logo |
| `toyota` | Toyota | logo |
| `tp-link` | TP-Link | logo |
| `tqdm` | tqdm | logo |
| `traccar` | Traccar | logo |
| `tradingview` | TradingView | logo |
| `trae` | TRAE | logo |
| `traefik-mesh` | Traefik Mesh | logo |
| `traefik-proxy` | Traefik Proxy | logo |
| `traffic-cv` | Traffic.cv | logo |
| `trailforks` | Trailforks | logo |
| `trainerroad` | TrainerRoad | logo |
| `trakt` | Trakt | logo |
| `transifex` | Transifex | logo |
| `transmission` | Transmission | logo |
| `transport-for-ireland` | Transport for Ireland | logo |
| `transport-for-london` | Transport for London | logo |
| `travis-ci` | Travis CI | logo |
| `traxsource` | Traxsource | logo |
| `treehouse` | Treehouse | logo |
| `trello` | Trello | logo |
| `trend-micro` | Trend Micro | logo |
| `tresorit` | Tresorit | logo |
| `treyarch` | Treyarch | logo |
| `trezor` | Trezor | logo |
| `tricentis` | Tricentis | logo |
| `trilium` | Trilium | logo |
| `triller` | Triller | logo |
| `trillertv` | TrillerTV | logo |
| `trimble` | Trimble | logo |
| `trino` | Trino | logo |
| `trip-com` | Trip.com | logo |
| `tripadvisor` | Tripadvisor | logo |
| `trivago` | trivago | logo |
| `trivy` | Trivy | logo |
| `trmnl` | TRMNL | logo |
| `trove` | Trove | logo |
| `trpc` | tRPC | logo |
| `truenas` | TrueNAS | logo |
| `trueup` | TrueUp | logo |
| `trulia` | trulia | logo |
| `trusted-shops` | Trusted Shops | logo |
| `trustpilot` | Trustpilot | logo |
| `try-it-online` | Try It Online | logo |
| `tryhackme` | TryHackMe | logo |
| `ts-node` | ts-node | logo |
| `tubi` | Tubi | logo |
| `tui` | TUI | logo |
| `tumblr` | Tumblr | logo |
| `turbo` | Turbo | logo |
| `turborepo` | Turborepo | logo |
| `turbosquid` | TurboSquid | logo |
| `turkish-airlines` | Turkish Airlines | logo |
| `turso` | Turso | logo |
| `tuta` | Tuta | logo, tutanota |
| `tuxedo-computers` | TUXEDO Computers | logo |
| `tv-time` | TV Time | logo |
| `tv4-play` | TV4 Play | logo |
| `twenty` | Twenty | logo |
| `twinkly` | Twinkly | logo |
| `twinmotion` | Twinmotion | logo |
| `twitch` | Twitch | logo |
| `two-fas` | 2FAS | logo |
| `two-k` | 2K | logo |
| `ty` | ty | logo |
| `typeform` | Typeform | logo |
| `typeorm` | TypeORM | logo |
| `typer` | Typer | logo |
| `typescript` | TypeScript | logo |
| `typo3` | TYPO3 | logo |
| `typst` | Typst | logo |
| `u-s-news` | U.S. News | logo |
| `uber` | Uber | logo |
| `uber-eats` | Uber Eats | logo |
| `ubiquiti` | Ubiquiti | logo |
| `ubisoft` | Ubisoft | logo |
| `ublock-origin` | uBlock Origin | logo |
| `ubuntu` | Ubuntu | logo |
| `ubuntu-mate` | Ubuntu MATE | logo |
| `udacity` | Udacity | logo |
| `udemy` | Udemy | logo |
| `ufc` | UFC | logo |
| `uikit` | UIkit | logo |
| `uipath` | UiPath | logo |
| `ukca` | UKCA | logo |
| `ultralytics` | Ultralytics | logo |
| `ulule` | Ulule | logo |
| `umami` | Umami | logo |
| `umbraco` | Umbraco | logo |
| `umbrel` | Umbrel | logo |
| `uml` | UML | logo, unified-modelling-language |
| `unacademy` | Unacademy | logo |
| `under-armour` | Under Armour | logo |
| `underscore-js` | Underscore.js | logo |
| `undertale` | Undertale | logo |
| `unicode` | Unicode | logo |
| `unilever` | Unilever | logo |
| `uniqlo` | Uniqlo | logo |
| `uniqlo-ja` | Uniqlo | logo |
| `united-airlines` | United Airlines | logo |
| `united-nations` | United Nations | logo |
| `unity` | Unity | logo |
| `unjs` | UnJS | logo, unified-javascript |
| `unlicense` | Unlicense | logo |
| `unocss` | UnoCSS | logo |
| `unpkg` | unpkg | logo |
| `unraid` | Unraid | logo |
| `unreal-engine` | Unreal Engine | logo |
| `unsplash` | Unsplash | logo |
| `unstop` | Unstop | logo |
| `untappd` | Untappd | logo |
| `upcloud` | UpCloud | logo |
| `uphold` | Uphold | logo |
| `uplabs` | UpLabs | logo |
| `upptime` | Upptime | logo |
| `ups` | UPS | logo |
| `upstash` | Upstash | logo |
| `uptime-kuma` | Uptime Kuma | logo |
| `upwork` | Upwork | logo |
| `uservoice` | UserVoice | logo |
| `usps` | USPS | logo |
| `utorrent` | uTorrent | logo |
| `uv` | uv | logo |
| `v` | V | logo |
| `v0` | v0 | logo |
| `v2ex` | V2EX | logo |
| `v8` | V8 | logo |
| `vaadin` | Vaadin | logo |
| `vagrant` | Vagrant | logo |
| `vala` | Vala | logo |
| `valorant` | Valorant | logo |
| `valve` | Valve | logo |
| `vanilla-extract` | Vanilla Extract | logo |
| `vapor` | Vapor | logo |
| `vault` | Vault | logo |
| `vaultwarden` | Vaultwarden | logo |
| `vauxhall` | Vauxhall | logo |
| `vbulletin` | vBulletin | logo |
| `vectary` | Vectary | logo |
| `vector-logo-zone` | Vector Logo Zone | logo |
| `vectorworks` | Vectorworks | logo |
| `veeam` | Veeam | logo |
| `veed` | VEED | logo |
| `veepee` | Veepee | logo |
| `vega` | Vega | logo |
| `vegas` | VEGAS | logo |
| `velocity` | Velocity | logo |
| `velog` | Velog | logo |
| `vencord` | Vencord | logo |
| `venmo` | Venmo | logo |
| `vercel` | Vercel | logo |
| `verdaccio` | Verdaccio | logo |
| `veritas` | Veritas | logo |
| `verizon` | Verizon | logo |
| `vespa` | Vespa | logo |
| `vestel` | Vestel | logo |
| `vexxhost` | VEXXHOST | logo |
| `vfairs` | vFairs | logo |
| `viadeo` | Viadeo | logo |
| `viaplay` | Viaplay | logo |
| `viber` | Viber | logo |
| `viblo` | Viblo | logo |
| `victoriametrics` | VictoriaMetrics | logo, vm |
| `victron-energy` | Victron Energy | logo |
| `vikunja` | Vikunja | logo |
| `vim` | Vim | logo |
| `vimeo` | Vimeo | logo |
| `vimeo-livestream` | Vimeo Livestream | logo |
| `vinted` | Vinted | logo |
| `virgin` | Virgin | logo, virgin-group |
| `virgin-atlantic` | Virgin Atlantic | logo |
| `virgin-media` | Virgin Media | logo |
| `virtualbox` | VirtualBox | logo, oracle-virtualbox |
| `virustotal` | VirusTotal | logo |
| `visa` | Visa | logo |
| `visual-paradigm` | Visual Paradigm | logo |
| `visx` | visx | logo |
| `vite` | Vite | logo |
| `vitepress` | VitePress | logo |
| `vitess` | Vitess | logo |
| `vitest` | Vitest | logo |
| `viva-wallet` | Viva Wallet | logo |
| `vivaldi` | Vivaldi | logo |
| `vivino` | Vivino | logo |
| `vivint` | Vivint | logo |
| `vivo` | vivo | logo |
| `vk` | VK | logo |
| `vlc-media-player` | VLC media player | logo |
| `vllm` | vLLM | logo |
| `vmware` | VMware | logo |
| `vodafone` | Vodafone | logo |
| `voelkner` | voelkner | logo |
| `void-linux` | Void Linux | logo |
| `voip-ms` | VoIP.ms | logo |
| `volkswagen` | Volkswagen | logo |
| `volvo` | Volvo | logo |
| `vonage` | Vonage | logo |
| `voron-design` | Voron Design | logo |
| `vowpal-wabbit` | Vowpal Wabbit | logo |
| `vox` | VOX | logo |
| `vrchat` | VRChat | logo |
| `vsco` | VSCO | logo |
| `vscodium` | VSCodium | logo |
| `vtex` | VTEX | logo |
| `vue-js` | Vue.js | logo |
| `vuetify` | Vuetify | logo |
| `vueuse` | VueUse | logo |
| `vulkan` | Vulkan | logo |
| `vultr` | Vultr | logo |
| `vyond` | Vyond | logo |
| `w3schools` | W3Schools | logo |
| `wacom` | Wacom | logo |
| `wagmi` | Wagmi | logo |
| `wagtail` | Wagtail | logo |
| `wails` | Wails | logo |
| `wakatime` | WakaTime | logo |
| `walkman` | WALKMAN | logo |
| `wallabag` | Wallabag | logo |
| `walletconnect` | WalletConnect | logo |
| `wantedly` | Wantedly | logo |
| `wappalyzer` | Wappalyzer | logo |
| `warp` | Warp | logo |
| `wasabi` | Wasabi | logo |
| `wasmcloud` | wasmCloud | logo |
| `wasmer` | Wasmer | logo |
| `watchtower` | Watchtower | logo |
| `wattpad` | Wattpad | logo |
| `wayland` | Wayland | logo |
| `waze` | Waze | logo |
| `wazirx` | WazirX | logo |
| `wear-os` | Wear OS | logo |
| `weasyl` | Weasyl | logo |
| `web-awesome` | Web Awesome | logo |
| `web-de` | WEB.DE | logo |
| `web3-js` | Web3.js | logo |
| `webassembly` | WebAssembly | logo, wasm |
| `webauthn` | WebAuthn | logo |
| `webcomponents-org` | webcomponents.org | logo |
| `webdriverio` | WebdriverIO | logo |
| `webex` | Webex | logo |
| `webflow` | Webflow | logo |
| `webgl` | WebGL | logo |
| `webgpu` | WebGPU | logo |
| `weblate` | Weblate | logo |
| `webmin` | Webmin | logo |
| `webmoney` | WebMoney | logo |
| `webpack` | Webpack | logo |
| `webrtc` | WebRTC | logo |
| `webstorm` | WebStorm | logo |
| `webtoon` | WEBTOON | logo |
| `webtrees` | webtrees | logo |
| `wechat` | WeChat | logo |
| `wegame` | WeGame | logo |
| `weights-and-biases` | Weights & Biases | logo |
| `welcome-to-the-jungle` | Welcome to the Jungle | logo, wttj |
| `wellfound` | Wellfound | logo |
| `wells-fargo` | Wells Fargo | logo |
| `wemo` | WEMO | logo |
| `weread` | WeRead | logo |
| `western-union` | Western Union | logo |
| `wetransfer` | WeTransfer | logo |
| `wezterm` | WezTerm | logo |
| `wgpu` | wgpu | logo |
| `what3words` | what3words | logo |
| `whatsapp` | WhatsApp | logo |
| `when-i-work` | When I Work | logo |
| `wiki-gg` | wiki.gg | logo |
| `wiki-js` | Wiki.js | logo |
| `wikibooks` | Wikibooks | logo |
| `wikidata` | Wikidata | logo |
| `wikimedia-commons` | Wikimedia Commons | logo |
| `wikimedia-foundation` | Wikimedia Foundation | logo |
| `wikipedia` | Wikipedia | logo |
| `wikiquote` | Wikiquote | logo |
| `wikisource` | Wikisource | logo |
| `wikiversity` | Wikiversity | logo |
| `wikivoyage` | Wikivoyage | logo |
| `winamp` | Winamp | logo |
| `windsurf` | Windsurf | logo |
| `wine` | Wine | logo |
| `wipro` | Wipro | logo |
| `wire` | Wire | logo |
| `wireguard` | WireGuard | logo |
| `wireshark` | Wireshark | logo |
| `wise` | Wise | logo |
| `wish` | Wish | logo |
| `wistia` | Wistia | logo |
| `wix` | Wix | logo |
| `wizz-air` | Wizz Air | logo |
| `wolfram` | Wolfram | logo |
| `wolfram-language` | Wolfram Language | logo |
| `wolfram-mathematica` | Wolfram Mathematica | logo |
| `wondershare` | Wondershare | logo |
| `wondershare-filmora` | Wondershare Filmora | logo |
| `woo` | Woo | logo |
| `woocommerce` | WooCommerce | logo |
| `wordpress` | WordPress | logo |
| `workplace` | Workplace | logo |
| `world-health-organization` | World Health Organization | logo |
| `wp-engine` | WP Engine | logo |
| `wp-rocket` | WP Rocket | logo |
| `wpexplorer` | WPExplorer | logo |
| `write-as` | Write.as | logo |
| `wwe` | WWE | logo |
| `wwise` | Wwise | logo |
| `wxt` | WXT | logo |
| `wykop` | Wykop | logo |
| `wyze` | Wyze | logo |
| `x` | X | logo, twitter |
| `x-org` | X.Org | logo |
| `xampp` | XAMPP | logo |
| `xcode` | Xcode | logo |
| `xda-developers` | XDA Developers | logo |
| `xendit` | Xendit | logo |
| `xero` | Xero | logo |
| `xfce` | XFCE | logo |
| `xiaohongshu` | Xiaohongshu | logo |
| `xiaomi` | Xiaomi | logo |
| `xing` | Xing | logo |
| `xml` | XML | logo, extensible-markup-language |
| `xmpp` | XMPP | logo |
| `xo` | XO | logo |
| `xrp` | XRP | logo |
| `xsplit` | XSplit | logo |
| `xstate` | XState | logo |
| `xubuntu` | Xubuntu | logo |
| `xyflow` | xyflow | logo, reactflow, svelteflow |
| `y-combinator` | Y Combinator | logo |
| `yaak` | Yaak | logo |
| `yabai` | yabai | logo |
| `yale` | Yale | logo |
| `yamaha-corporation` | Yamaha Corporation | logo |
| `yamaha-motor-corporation` | Yamaha Motor Corporation | logo |
| `yaml` | YAML | logo |
| `yandex-cloud` | Yandex Cloud | logo |
| `yarn` | Yarn | logo |
| `yelp` | Yelp | logo |
| `yeti` | Yeti | logo |
| `yew` | Yew | logo |
| `yii` | Yii | logo |
| `yoast` | Yoast | logo |
| `yolo` | YOLO | logo |
| `youhodler` | YouHodler | logo |
| `youtube` | YouTube | logo |
| `youtube-gaming` | YouTube Gaming | logo |
| `youtube-kids` | YouTube Kids | logo |
| `youtube-music` | YouTube Music | logo |
| `youtube-shorts` | YouTube Shorts | logo |
| `youtube-studio` | YouTube Studio | logo |
| `youtube-tv` | YouTube TV | logo |
| `yr` | Yr | logo |
| `yubico` | Yubico | logo |
| `yunohost` | YunoHost | logo |
| `z-ai` | Z.ai | logo |
| `zabka` | Żabka | logo |
| `zaim` | Zaim | logo |
| `zalando` | Zalando | logo |
| `zalo` | Zalo | logo |
| `zap` | ZAP | logo, zed-attack-proxy |
| `zapier` | Zapier | logo |
| `zara` | Zara | logo |
| `zazzle` | Zazzle | logo |
| `zcash` | Zcash | logo, zec |
| `zcool` | ZCOOL | logo |
| `zdf` | ZDF | logo |
| `zebpay` | ZebPay | logo |
| `zebra-technologies` | Zebra Technologies | logo |
| `zectrix` | ZecTrix | logo |
| `zed-industries` | Zed Industries | logo |
| `zelle` | Zelle | logo |
| `zen-browser` | Zen Browser | logo |
| `zend` | Zend | logo |
| `zendesk` | Zendesk | logo |
| `zenn` | Zenn | logo |
| `zenodo` | Zenodo | logo |
| `zensar` | Zensar | logo |
| `zensical` | Zensical | logo |
| `zerodha` | Zerodha | logo |
| `zerotier` | ZeroTier | logo |
| `zettlr` | Zettlr | logo |
| `zhihu` | Zhihu | logo |
| `zig` | Zig | logo |
| `zigbee` | Zigbee | logo |
| `zigbee2mqtt` | Zigbee2MQTT | logo |
| `ziggo` | Ziggo | logo |
| `zilch` | Zilch | logo |
| `zilliz` | Zilliz | logo |
| `zillow` | Zillow | logo |
| `zincsearch` | ZincSearch | logo |
| `zingat` | Zingat | logo |
| `zod` | Zod | logo |
| `zoho` | Zoho | logo |
| `zoiper` | Zoiper | logo |
| `zola` | Zola | logo |
| `zomato` | Zomato | logo |
| `zoom` | Zoom | logo |
| `zorin` | Zorin | logo |
| `zotero` | Zotero | logo |
| `zsh` | Zsh | logo |
| `zulip` | Zulip | logo |
| `zx` | zx | logo |
| `zyte` | Zyte | logo |

<!-- The end of the rows of lonely-chart/logos. -->

## History

| Date | What changed |
|---|---|
| 2026-12-12 | First written, with `lonely-chart/logos` 0.1.0, from Simple Icons 16.40.0. |
