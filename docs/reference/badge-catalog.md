---
title: "The badge catalog"
type: reference
area: reference
date: 2026-12-12
summary: "Every badge of lonely-chart/badges, a product's name on its brand color: its identifier, the name it shows and its color."
---

# The badge catalog

This page lists every badge of the asset set `lonely-chart/badges`. A badge shows a product
by its name, written in the theme's typeface on the product's brand color, and draws no logo
([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)).
The names and colors come from the data of [Simple Icons](https://simpleicons.org) 16.40.0,
under CC0 1.0; the badges whose color is `none` name products Simple Icons does not hold, and
are drawn in the theme's colors. The list is complete: `make assets` compares its rows with
the set's manifest, in the same order. How a document places a badge, and the rules every set
follows, are in [the asset sets](assets.md#lonely-chartbadges-a-product-by-its-name).

## How to read an entry

Each row gives the identifier a document writes after the alias of the set, as
`asset: badges.postgresql`; the name the badge shows, which is also what a screen reader
says; and the brand color the badge is filled with, or `none` for a badge drawn in the
theme's colors. The name is written in black or in white, whichever reads at 4.5:1 or more on
that color.

```yaml
imports:
  - {assets: lonely-chart/badges, version: 0.1.0}
views:
  - id: stack
    kind: canvas
    appearances:
      - {id: db, asset: badges.postgresql, at: [100, 100], size: [200, 48]}
```

The names are trademarks of their owners. A story shows them to refer to the products they
name, and is not endorsed by those owners.

## The badges

<!-- The rows of lonely-chart/badges, written by tools/import_badges.py. -->

### lonely-chart/badges 0.1.0

| Identifier | Name | Color |
|---|---|---|
| `a-frame` | A-Frame | `#EF2D5E` |
| `ab-download-manager` | AB Download Manager | `#897BFF` |
| `abb` | ABB | `#FF000F` |
| `abbott` | Abbott | `#008FC7` |
| `abbvie` | Abbvie | `#071D49` |
| `about-me` | about.me | `#333333` |
| `abstract` | Abstract | `#191A1B` |
| `abuse-ch` | abuse.ch | `#00465B` |
| `academia` | Academia | `#41454A` |
| `accenture` | Accenture | `#A100FF` |
| `accusoft` | Accusoft | `#A9225C` |
| `accuweather` | AccuWeather | `#FF6600` |
| `acer` | Acer | `#83B81A` |
| `acm` | ACM | `#0085CA` |
| `acode` | Acode | `#3499FE` |
| `actigraph` | ActiGraph | `#3A4259` |
| `activeloop` | Activeloop | `#FFB746` |
| `activision` | Activision | `#000000` |
| `activitypub` | ActivityPub | `#F1007E` |
| `actix` | Actix | `#000000` |
| `actual-budget` | Actual Budget | `#6B46C1` |
| `acura` | Acura | `#000000` |
| `ada` | Ada | `#000000` |
| `adafruit` | Adafruit | `#000000` |
| `adaway` | AdAway | `#B71C1C` |
| `adblock` | AdBlock | `#F40D12` |
| `adblock-plus` | Adblock Plus | `#C70D2C` |
| `addy-io` | addy.io | `#19216C` |
| `adguard` | AdGuard | `#68BC71` |
| `adidas` | Adidas | `#000000` |
| `adminer` | Adminer | `#34567C` |
| `adonisjs` | AdonisJS | `#5A45FF` |
| `adp` | ADP | `#D0271D` |
| `adroll` | Adroll | `#0DBDFF` |
| `advent-of-code` | Advent Of Code | `#FFFF66` |
| `adyen` | Adyen | `#0ABF53` |
| `aegis-authenticator` | Aegis Authenticator | `#005E9D` |
| `aeroflot` | Aeroflot | `#02458D` |
| `aeromexico` | Aeroméxico | `#0B2343` |
| `afdian` | AFDIAN | `#946CE6` |
| `affine` | AFFiNE | `#1E96EB` |
| `afterpay` | Afterpay | `#B2FCE4` |
| `aftership` | AfterShip | `#FF6B2B` |
| `agent-skills` | Agent Skills | `#000000` |
| `agora` | Agora | `#099DFD` |
| `ai-dungeon` | AI Dungeon | `#000000` |
| `ai-sdk` | AI SDK | `#000000` |
| `aib` | AIB | `#7F2B7B` |
| `aiohttp` | AIOHTTP | `#2C5BB4` |
| `aiqfome` | Aiqfome | `#7A1FA2` |
| `air-canada` | Air Canada | `#F01428` |
| `air-china` | Air China | `#E30E17` |
| `air-france` | Air France | `#002157` |
| `air-india` | Air India | `#DA0E29` |
| `air-serbia` | Air Serbia | `#0E203F` |
| `air-transat` | Air Transat | `#172B54` |
| `airasia` | AirAsia | `#FF0000` |
| `airbnb` | Airbnb | `#FF5A5F` |
| `airbrake` | Airbrake | `#FFA500` |
| `airbus` | Airbus | `#00205B` |
| `airbyte` | Airbyte | `#615EFF` |
| `aircall` | Aircall | `#00B388` |
| `airplay-audio` | AirPlay Audio | `#000000` |
| `airplay-video` | AirPlay Video | `#000000` |
| `airtable` | Airtable | `#18BFFF` |
| `airtel` | Airtel | `#E40000` |
| `ajv` | Ajv | `#23C8D2` |
| `akamai` | Akamai | `#0096D6` |
| `akasa-air` | Akasa Air | `#FF6300` |
| `akaunting` | Akaunting | `#6DA252` |
| `akiflow` | Akiflow | `#AF38F9` |
| `alacritty` | Alacritty | `#F46D01` |
| `alamy` | Alamy | `#00FF7B` |
| `albert-heijn` | Albert Heijn | `#04ACE6` |
| `album-of-the-year` | Album of the Year | `#222222` |
| `alby` | Alby | `#FFDF6F` |
| `alchemy` | Alchemy | `#0C0C0E` |
| `aldi-nord` | Aldi Nord | `#2490D7` |
| `aldi-sud` | Aldi Süd | `#00005F` |
| `alfred` | Alfred | `#5C1F87` |
| `algolia` | Algolia | `#003DFF` |
| `algorand` | Algorand | `#000000` |
| `alibaba-cloud` | Alibaba Cloud | `#FF6A00` |
| `alibaba-com` | Alibaba.com | `#FF6A00` |
| `alienware` | Alienware | `#541BAE` |
| `aliexpress` | AliExpress | `#FF4747` |
| `alipay` | Alipay | `#1677FF` |
| `alist` | AList | `#70C6BE` |
| `allegro` | Allegro | `#FF5A00` |
| `alliedmodders` | AlliedModders | `#1578D3` |
| `alltrails` | AllTrails | `#142800` |
| `almalinux` | AlmaLinux | `#000000` |
| `alphaxiv` | alphaXiv | `#9A2036` |
| `alpine-js` | Alpine.js | `#8BC0D0` |
| `alpine-linux` | Alpine Linux | `#0D597F` |
| `alternativeto` | AlternativeTo | `#0289D5` |
| `alwaysdata` | Alwaysdata | `#E9568E` |
| `amazon` | Amazon | none |
| `amazon-api-gateway` | Amazon API Gateway | none |
| `amazon-aurora` | Amazon Aurora | none |
| `amazon-bedrock` | Amazon Bedrock | none |
| `amazon-cloudfront` | Amazon CloudFront | none |
| `amazon-cloudwatch` | Amazon CloudWatch | none |
| `amazon-dynamodb` | Amazon DynamoDB | none |
| `amazon-ec2` | Amazon EC2 | none |
| `amazon-ecs` | Amazon ECS | none |
| `amazon-eks` | Amazon EKS | none |
| `amazon-elasticache` | Amazon ElastiCache | none |
| `amazon-eventbridge` | Amazon EventBridge | none |
| `amazon-kinesis` | Amazon Kinesis | none |
| `amazon-msk` | Amazon MSK | none |
| `amazon-rds` | Amazon RDS | none |
| `amazon-redshift` | Amazon Redshift | none |
| `amazon-route-53` | Amazon Route 53 | none |
| `amazon-s3` | Amazon S3 | none |
| `amazon-sagemaker` | Amazon SageMaker | none |
| `amazon-sns` | Amazon SNS | none |
| `amazon-sqs` | Amazon SQS | none |
| `amd` | AMD | `#ED1C24` |
| `ameba` | Ameba | `#2D8C3C` |
| `american-airlines` | American Airlines | `#0078D2` |
| `american-express` | American Express | `#2E77BC` |
| `amg` | AMG | `#000000` |
| `amp` | AMP | `#005AF0` |
| `amul` | Amul | `#ED1D24` |
| `ana` | ANA | `#13448F` |
| `anaconda` | Anaconda | `#44A833` |
| `analogue` | Analogue | `#1A1A1A` |
| `andela` | Andela | `#173B3F` |
| `android` | Android | `#3DDC84` |
| `android-auto` | Android Auto | `#3DDC84` |
| `android-studio` | Android Studio | `#3DDC84` |
| `angular` | Angular | `#0F0F11` |
| `anichart` | AniChart | `#41B1EA` |
| `anilist` | AniList | `#02A9FF` |
| `animal-planet` | Animal Planet | `#0073FF` |
| `anime-js` | Anime.js | `#000000` |
| `ankermake` | AnkerMake | `#88F387` |
| `anki` | Anki | `#80C2EE` |
| `ansible` | Ansible | `#EE0000` |
| `answer` | Answer | `#0033FF` |
| `ansys` | Ansys | `#FFB71B` |
| `ant-design` | Ant Design | `#0170FE` |
| `anta` | Anta | `#D70010` |
| `antena-3` | Antena 3 | `#FF7328` |
| `antennapod` | AntennaPod | `#364FF3` |
| `anthropic` | Anthropic | `#191919` |
| `antv` | AntV | `#8B5DFF` |
| `anycubic` | Anycubic | `#476695` |
| `anydesk` | AnyDesk | `#EF443B` |
| `anytype` | Anytype | `#FF6A7B` |
| `apache` | Apache | `#D22128` |
| `apache-airflow` | Apache Airflow | `#017CEE` |
| `apache-ant` | Apache Ant | `#A81C7D` |
| `apache-arrow` | Apache Arrow | `#000000` |
| `apache-avro` | Apache Avro | `#30638E` |
| `apache-cassandra` | Apache Cassandra | `#1287B1` |
| `apache-cloudstack` | Apache CloudStack | `#2AA5DC` |
| `apache-cordova` | Apache Cordova | `#E8E8E8` |
| `apache-couchdb` | Apache CouchDB | `#E42528` |
| `apache-dolphinscheduler` | Apache DolphinScheduler | `#85CDF0` |
| `apache-doris` | Apache Doris | `#444FD9` |
| `apache-druid` | Apache Druid | `#29F1FB` |
| `apache-echarts` | Apache ECharts | `#AA344D` |
| `apache-flink` | Apache Flink | `#E6526F` |
| `apache-freemarker` | Apache FreeMarker | `#326CAC` |
| `apache-groovy` | Apache Groovy | `#4298B8` |
| `apache-guacamole` | Apache Guacamole | `#578B34` |
| `apache-hadoop` | Apache Hadoop | `#66CCFF` |
| `apache-hbase` | Apache HBase | `#BE160C` |
| `apache-hive` | Apache Hive | `#FDEE21` |
| `apache-jmeter` | Apache JMeter | `#D22128` |
| `apache-kafka` | Apache Kafka | `#231F20` |
| `apache-kylin` | Apache Kylin | `#F09D13` |
| `apache-lucene` | Apache Lucene | `#019B8F` |
| `apache-maven` | Apache Maven | `#C71A36` |
| `apache-netbeans-ide` | Apache NetBeans IDE | `#1B6AC6` |
| `apache-nifi` | Apache NiFi | `#728E9B` |
| `apache-openoffice` | Apache OpenOffice | `#0E85CD` |
| `apache-parquet` | Apache Parquet | `#50ABF1` |
| `apache-pdfbox` | Apache PDFBox | `#34A5DA` |
| `apache-pulsar` | Apache Pulsar | `#188FFF` |
| `apache-rocketmq` | Apache RocketMQ | `#D77310` |
| `apache-solr` | Apache Solr | `#D9411E` |
| `apache-spark` | Apache Spark | `#E25A1C` |
| `apache-storm` | Apache Storm | `#225593` |
| `apache-superset` | Apache Superset | `#20A6C9` |
| `apache-tomcat` | Apache Tomcat | `#F8DC75` |
| `aparat` | Aparat | `#ED145B` |
| `apifox` | Apifox | `#F44A53` |
| `apm-terminals` | APM Terminals | `#FF6441` |
| `apollo-graphql` | Apollo GraphQL | `#311C87` |
| `apostrophe` | Apostrophe | `#6236FF` |
| `app-store` | App Store | `#0D96F6` |
| `appgallery` | AppGallery | `#FF0000` |
| `appian` | Appian | `#2322F0` |
| `appimage` | AppImage | `#739FB9` |
| `appium` | Appium | `#EE376D` |
| `apple` | Apple | `#000000` |
| `apple-arcade` | Apple Arcade | `#000000` |
| `apple-music` | Apple Music | `#FA243C` |
| `apple-news` | Apple News | `#FD415E` |
| `apple-pay` | Apple Pay | `#000000` |
| `apple-podcasts` | Apple Podcasts | `#9933CC` |
| `apple-tv` | Apple TV | `#000000` |
| `appmanager` | AppManager | `#DCAF74` |
| `appsignal` | AppSignal | `#21375A` |
| `appsmith` | Appsmith | `#2A2F3D` |
| `appveyor` | AppVeyor | `#00B3E0` |
| `appwrite` | Appwrite | `#FD366E` |
| `aqua` | Aqua | `#1904DA` |
| `aral` | ARAL | `#0063CB` |
| `arangodb` | ArangoDB | `#DDDF72` |
| `arc` | Arc | `#FCBFBD` |
| `arcgis` | ArcGIS | `#2C7AC3` |
| `arch-linux` | Arch Linux | `#1793D1` |
| `archicad` | Archicad | `#2D50A5` |
| `archive-of-our-own` | Archive of Our Own | `#990000` |
| `ardour` | Ardour | `#C61C3E` |
| `arduino` | Arduino | `#00878F` |
| `argo` | Argo | `#EF7B4D` |
| `argos` | Argos | `#DA291C` |
| `ariakit` | Ariakit | `#007ACC` |
| `ark-ecosystem` | ARK Ecosystem | `#C9292C` |
| `arlo` | Arlo | `#49B48A` |
| `arm` | Arm | `#0091BD` |
| `arm-keil` | Arm Keil | `#394049` |
| `ars-technica` | Ars Technica | `#FF4E00` |
| `artifact-hub` | Artifact Hub | `#417598` |
| `artix-linux` | Artix Linux | `#10A0CC` |
| `artstation` | ArtStation | `#13AFF0` |
| `arxiv` | arXiv | `#B31B1B` |
| `asahi-linux` | Asahi Linux | `#A61200` |
| `asana` | Asana | `#F06A6A` |
| `asciidoctor` | Asciidoctor | `#E40046` |
| `asciinema` | asciinema | `#D40000` |
| `asda` | ASDA | `#68A51C` |
| `aseprite` | Aseprite | `#7D929E` |
| `aspire` | Aspire | `#7455DD` |
| `assemblyscript` | AssemblyScript | `#007ACC` |
| `asterisk` | Asterisk | `#F68F1E` |
| `aston-martin` | Aston Martin | `#00665E` |
| `astra` | Astra | `#5C2EDE` |
| `astral` | Astral | `#261230` |
| `astro` | Astro | `#BC52EE` |
| `asus` | ASUS | `#000000` |
| `at-and-t` | AT&T | `#009FDB` |
| `atari` | Atari | `#E4202E` |
| `atlasos` | AtlasOS | `#1A91FF` |
| `atlassian` | Atlassian | `#0052CC` |
| `atomgit` | AtomGit | `#DA203E` |
| `auchan` | Auchan | `#D6180B` |
| `audacity` | Audacity | `#0000CC` |
| `audi` | Audi | `#BB0A30` |
| `audible` | Audible | `#F8991C` |
| `audio-technica` | Audio-Technica | `#000000` |
| `audiobookshelf` | Audiobookshelf | `#82612C` |
| `audioboom` | Audioboom | `#007CE2` |
| `audiomack` | Audiomack | `#FFA200` |
| `aurelia` | Aurelia | `#ED2B88` |
| `autentique` | Autentique | `#3379F2` |
| `auth0` | Auth0 | `#EB5424` |
| `authelia` | Authelia | `#113155` |
| `authentik` | Authentik | `#FD4B2D` |
| `autocad` | AutoCAD | `#E51050` |
| `autocannon` | AutoCannon | `#3BA4B7` |
| `autodesk` | Autodesk | `#000000` |
| `autodesk-maya` | Autodesk Maya | `#37A5CC` |
| `autodesk-revit` | Autodesk Revit | `#186BFF` |
| `autohotkey` | AutoHotkey | `#334455` |
| `autoit` | AutoIt | `#5D83AC` |
| `automattic` | Automattic | `#3499CD` |
| `autoprefixer` | Autoprefixer | `#DD3735` |
| `autozone` | AutoZone | `#D52B1E` |
| `avajs` | avajs | `#4B4B77` |
| `avaloniaui` | AvaloniaUI | `#165BFF` |
| `avast` | Avast | `#FF7800` |
| `avianca` | avianca | `#FF0000` |
| `avira` | Avira | `#E02027` |
| `avm` | AVM | `#E2001A` |
| `await` | Await | `#9973FF` |
| `awesome-lists` | Awesome Lists | `#FC60A8` |
| `awesomewm` | awesomeWM | `#535D6C` |
| `aws` | AWS | none |
| `aws-fargate` | AWS Fargate | none |
| `aws-iam` | AWS IAM | none |
| `aws-lambda` | AWS Lambda | none |
| `aws-step-functions` | AWS Step Functions | none |
| `awwwards` | Awwwards | `#222222` |
| `axios` | Axios | `#5A29E4` |
| `axis-bank` | Axis Bank | `#971A4D` |
| `azure-blob-storage` | Azure Blob Storage | none |
| `azure-cosmos-db` | Azure Cosmos DB | none |
| `azure-devops` | Azure DevOps | none |
| `azure-event-hubs` | Azure Event Hubs | none |
| `azure-functions` | Azure Functions | none |
| `azure-kubernetes-service` | Azure Kubernetes Service | none |
| `azure-openai` | Azure OpenAI | none |
| `azure-service-bus` | Azure Service Bus | none |
| `azure-sql-database` | Azure SQL Database | none |
| `b-and-r-automation` | B&R Automation | `#FF8800` |
| `b4x` | B4X | `#14AECB` |
| `babel` | Babel | `#F9DC3E` |
| `babelio` | Babelio | `#FBB91E` |
| `babylon-js` | Babylon.js | `#BB464B` |
| `backblaze` | Backblaze | `#E21E29` |
| `backbone` | Backbone | `#000000` |
| `backbone-js` | Backbone.js | `#0071B5` |
| `backendless` | Backendless | `#1D77BD` |
| `backstage` | Backstage | `#9BF0E1` |
| `backstage-casting` | Backstage | `#000000` |
| `badoo` | Badoo | `#783BF9` |
| `baidu` | Baidu | `#2932E1` |
| `bakalari` | Bakaláři | `#00A2E2` |
| `bamboo` | Bamboo | `#0052CC` |
| `bambu-lab` | Bambu Lab | `#00AE42` |
| `bandcamp` | Bandcamp | `#408294` |
| `bandlab` | BandLab | `#F12C18` |
| `bandsintown` | Bandsintown | `#00CEC8` |
| `bank-of-america` | Bank of America | `#012169` |
| `barclays` | Barclays | `#00AEEF` |
| `baremetrics` | Baremetrics | `#6078FF` |
| `barmenia` | Barmenia | `#009FE3` |
| `base-ui` | Base UI | `#EDEDED` |
| `basecamp` | Basecamp | `#1D2D35` |
| `baserow` | Baserow | `#5190EF` |
| `basic-attention-token` | Basic Attention Token | `#80247B` |
| `bastyon` | Bastyon | `#00A4FF` |
| `bat` | bat | `#31369E` |
| `bata` | Bata | `#DD282E` |
| `battle-net` | Battle.net | `#4381C3` |
| `bazel` | Bazel | `#43A047` |
| `beatport` | Beatport | `#01FF95` |
| `beats` | Beats | `#005571` |
| `beats-by-dre` | Beats by Dre | `#E01F3D` |
| `beatstars` | BeatStars | `#EB0000` |
| `beekeeper-studio` | Beekeeper Studio | `#FAD83B` |
| `behance` | Behance | `#1769FF` |
| `beijing-subway` | Beijing Subway | `#004A9D` |
| `bem` | BEM | `#000000` |
| `bentley` | Bentley | `#333333` |
| `bento` | Bento | `#768CFF` |
| `bentobox` | BentoBox | `#F15541` |
| `bentoml` | BentoML | `#000000` |
| `bereal` | BeReal | `#000000` |
| `betfair` | Betfair | `#FFB80B` |
| `better-auth` | Better Auth | `#FFFFFF` |
| `better-stack` | Better Stack | `#000000` |
| `betterdiscord` | BetterDiscord | `#3E82E5` |
| `bevy` | Bevy | `#232326` |
| `big-cartel` | Big Cartel | `#222222` |
| `bigbasket` | bigbasket | `#A5CD39` |
| `bigbluebutton` | BigBlueButton | `#283274` |
| `bigcommerce` | BigCommerce | `#121118` |
| `bilibili` | Bilibili | `#00A1D6` |
| `billboard` | Billboard | `#000000` |
| `bim` | BIM | `#EB1928` |
| `binance` | Binance | `#F0B90B` |
| `bio-link` | Bio Link | `#000000` |
| `bioconductor` | Bioconductor | `#1A81C2` |
| `biome` | Biome | `#60A5FA` |
| `bisecthosting` | BisectHosting | `#0D1129` |
| `bit` | Bit | `#592EC1` |
| `bitbucket` | Bitbucket | `#0052CC` |
| `bitcoin` | Bitcoin | `#F7931A` |
| `bitcoin-cash` | Bitcoin Cash | `#0AC18E` |
| `bitcoin-sv` | Bitcoin SV | `#EAB300` |
| `bitcomet` | BitComet | `#F49923` |
| `bitdefender` | Bitdefender | `#ED1C24` |
| `bitly` | Bitly | `#EE6123` |
| `bitrise` | Bitrise | `#683D87` |
| `bitsy` | Bitsy | `#6767B2` |
| `bittorrent` | BitTorrent | `#050505` |
| `bitwarden` | Bitwarden | `#175DDC` |
| `bitwig` | Bitwig | `#FF5A00` |
| `black` | Black | `#000000` |
| `blackberry` | Blackberry | `#000000` |
| `blackmagic-design` | Blackmagic Design | `#FFA200` |
| `blazemeter` | Blazemeter | `#CA2133` |
| `blazor` | Blazor | `#512BD4` |
| `blender` | Blender | `#E87D0D` |
| `blibli` | Blibli | `#0072FF` |
| `blockbench` | Blockbench | `#1E93D9` |
| `blockchain-com` | Blockchain.com | `#121D33` |
| `blogger` | Blogger | `#FF5722` |
| `bloglovin` | Bloglovin | `#000000` |
| `blueprint` | Blueprint | `#137CBD` |
| `bluesky` | Bluesky | `#1185FE` |
| `bluesound` | Bluesound | `#0F131E` |
| `bluetooth` | Bluetooth | `#0082FC` |
| `bmc-software` | BMC Software | `#FE5000` |
| `bmw` | BMW | `#0066B1` |
| `bnb-chain` | BNB Chain | `#F0B90B` |
| `boardgamegeek` | BoardGameGeek | `#FF5100` |
| `boat` | boAt | `#E20722` |
| `boehringer-ingelheim` | Boehringer Ingelheim | `#00E47C` |
| `boeing` | Boeing | `#1D439C` |
| `bohemia-interactive` | Bohemia Interactive | `#6BA539` |
| `bombardier` | Bombardier | `#000000` |
| `bookalope` | Bookalope | `#DC2829` |
| `bookbub` | BookBub | `#F44336` |
| `booking-com` | Booking.com | `#003A9A` |
| `bookmeter` | Bookmeter | `#64BC4B` |
| `bookmyshow` | BookMyShow | `#C4242B` |
| `bookstack` | BookStack | `#0288D1` |
| `boost` | Boost | `#F7901E` |
| `boosty` | Boosty | `#F15F2C` |
| `boots` | Boots | `#05054B` |
| `bootstrap` | Bootstrap | `#7952B3` |
| `borgbackup` | BorgBackup | `#00DD00` |
| `bosch` | Bosch | `#EA0016` |
| `bose` | Bose | `#000000` |
| `botble-cms` | Botble CMS | `#205081` |
| `boulanger` | boulanger | `#FD5300` |
| `bower` | Bower | `#EF5734` |
| `box` | Box | `#0061D5` |
| `boxy-svg` | Boxy SVG | `#3584E3` |
| `braintree` | Braintree | `#000000` |
| `braintrust` | Braintrust | `#000000` |
| `brandfetch` | Brandfetch | `#0084FF` |
| `brandfolder` | Brandfolder | `#40D1F5` |
| `brave` | Brave | `#FB542B` |
| `brave-origin` | Brave Origin | `#000000` |
| `breaker` | Breaker | `#003DAD` |
| `brenntag` | Brenntag | `#1A0033` |
| `brevo` | Brevo | `#0B996E` |
| `brex` | Brex | `#212121` |
| `bricks` | Bricks | `#FFD54D` |
| `british-airways` | British Airways | `#2E5C99` |
| `broadcom` | Broadcom | `#E31837` |
| `browserslist` | Browserslist | `#FFD539` |
| `bruno` | Bruno | `#F4AA41` |
| `bsd` | BSD | `#AB2B28` |
| `bspwm` | bspwm | `#2E2E2E` |
| `bt` | BT | `#6400AA` |
| `buddy` | Buddy | `#1A86FD` |
| `budibase` | Budibase | `#000000` |
| `buefy` | Buefy | `#7957D5` |
| `buffer` | Buffer | `#231F20` |
| `bugatti` | Bugatti | `#000000` |
| `bugcrowd` | Bugcrowd | `#F26822` |
| `buhl` | Buhl | `#023E84` |
| `buildkite` | Buildkite | `#14CC80` |
| `builtbybit` | BuiltByBit | `#2D87C3` |
| `bukalapak` | Bukalapak | `#E31E52` |
| `bulma` | Bulma | `#00D1B2` |
| `bun` | Bun | `#000000` |
| `bungie` | Bungie | `#0075BB` |
| `bunny-net` | bunny.net | `#FFAA49` |
| `bunq` | bunq | `#3394D7` |
| `burger-king` | Burger King | `#D62300` |
| `burp-suite` | Burp Suite | `#FF6633` |
| `burton` | Burton | `#000000` |
| `buy-me-a-coffee` | Buy Me A Coffee | `#FFDD00` |
| `buysellads` | BuySellAds | `#EB4714` |
| `buzzfeed` | BuzzFeed | `#EE3322` |
| `bvg` | BVG | `#F0D722` |
| `byju-s` | Byju's | `#813588` |
| `bytedance` | ByteDance | `#3C8CFF` |
| `c` | C | `#A8B9CC` |
| `c-plus-plus` | C++ | `#00599C` |
| `c-plus-plus-builder` | C++ Builder | `#E62431` |
| `c-sharp` | C# | none |
| `cachet` | Cachet | `#7ED321` |
| `cachyos` | CachyOS | `#00AA88` |
| `caddy` | Caddy | `#1F88C0` |
| `cadillac` | Cadillac | `#000000` |
| `cafepress` | CafePress | `#58A616` |
| `cairo-graphics` | Cairo Graphics | `#F39914` |
| `cairo-metro` | Cairo Metro | `#C10C0C` |
| `caixabank` | CaixaBank | `#007EAE` |
| `cakephp` | CakePHP | `#D33C43` |
| `cal-com` | Cal.com | `#292929` |
| `calendly` | Calendly | `#006BFF` |
| `calibre-web` | Calibre-Web | `#45B29D` |
| `campaign-monitor` | Campaign Monitor | `#111324` |
| `camunda` | Camunda | `#FC5D0D` |
| `canonical` | Canonical | `#E95420` |
| `canvas` | Canvas | `#E72429` |
| `capacitor` | Capacitor | `#119EFF` |
| `caprover` | CapRover | `#ED5B26` |
| `car-throttle` | Car Throttle | `#FF9C42` |
| `cardano` | Cardano | `#0133AD` |
| `cardmarket` | Cardmarket | `#012169` |
| `carlsberg-group` | Carlsberg Group | `#00321E` |
| `carrd` | Carrd | `#596CAF` |
| `carrefour` | Carrefour | `#004E9F` |
| `carto` | Carto | `#EB1510` |
| `cash-app` | Cash App | `#00C244` |
| `castbox` | Castbox | `#F55B23` |
| `castorama` | Castorama | `#0078D7` |
| `castro` | Castro | `#00B265` |
| `caterpillar` | Caterpillar | `#FFCD11` |
| `cbc` | CBC | `#E60505` |
| `cbs` | CBS | `#033963` |
| `ccc` | CCC | `#000000` |
| `ccleaner` | CCleaner | `#CB2D29` |
| `cd-projekt` | CD Projekt | `#DC0D15` |
| `ce` | CE | `#000000` |
| `celery` | Celery | `#37814A` |
| `celestron` | Celestron | `#F47216` |
| `centos` | CentOS | `#262577` |
| `ceph` | Ceph | `#EF5C55` |
| `cesium` | Cesium | `#6CADDF` |
| `chai` | Chai | `#A30701` |
| `chainguard` | Chainguard | `#4445E7` |
| `chainlink` | Chainlink | `#375BD2` |
| `chakra-ui` | Chakra UI | `#1BB2A9` |
| `change-detection` | Change Detection | `#3056D3` |
| `channel-4` | Channel 4 | `#AAFF89` |
| `charles` | Charles | `#F3F5F5` |
| `chart-js` | Chart.js | `#FF6384` |
| `chartmogul` | ChartMogul | `#13324B` |
| `chase` | Chase | `#117ACA` |
| `chatbot` | ChatBot | `#0066FF` |
| `chatgpt` | ChatGPT | none |
| `chatwoot` | Chatwoot | `#1F93FF` |
| `checkio` | CheckiO | `#008DB6` |
| `checkmarx` | Checkmarx | `#54B848` |
| `checkmk` | Checkmk | `#15D1A0` |
| `chedraui` | Chedraui | `#E0832F` |
| `cheerio` | Cheerio | `#E88C1F` |
| `chef` | Chef | `#F09820` |
| `chemex` | Chemex | `#4D2B1A` |
| `chess-com` | Chess.com | `#81B64C` |
| `chevrolet` | Chevrolet | `#CD9834` |
| `chia-network` | Chia Network | `#5ECE71` |
| `china-eastern-airlines` | China Eastern Airlines | `#1A2477` |
| `china-railway` | China Railway | `#FF2600` |
| `china-southern-airlines` | China Southern Airlines | `#008BCB` |
| `chocolatey` | Chocolatey | `#80B5E3` |
| `chromatic` | Chromatic | `#FC521F` |
| `chrome-web-store` | Chrome Web Store | `#4285F4` |
| `chrysler` | Chrysler | `#000000` |
| `chupa-chups` | Chupa Chups | `#CF103E` |
| `cilium` | Cilium | `#F8C517` |
| `cinema-4d` | Cinema 4D | `#011A6A` |
| `cinnamon` | Cinnamon | `#DC682E` |
| `cinny` | Cinny | `#000000` |
| `circle` | Circle | `#8669AE` |
| `circleci` | CircleCI | `#343434` |
| `circuitverse` | CircuitVerse | `#42B883` |
| `cirrus-ci` | Cirrus CI | `#4051B5` |
| `cisco` | Cisco | `#1BA0D7` |
| `citrix` | Citrix | `#452170` |
| `citroen` | Citroën | `#DA291C` |
| `civicrm` | CiviCRM | `#81C459` |
| `civo` | Civo | `#239DFF` |
| `clarifai` | Clarifai | `#1955FF` |
| `claris` | Claris | `#000000` |
| `clarivate` | Clarivate | `#93FF9E` |
| `claude` | Claude | `#D97757` |
| `claude-code` | Claude Code | `#D97757` |
| `clerk` | Clerk | `#6C47FF` |
| `clever-cloud` | Clever Cloud | `#171C36` |
| `clickhouse` | ClickHouse | `#FFCC01` |
| `clickup` | ClickUp | `#7B68EE` |
| `cline` | Cline | `#18181B` |
| `clion` | CLion | `#000000` |
| `clockify` | Clockify | `#03A9F4` |
| `clojure` | Clojure | `#5881D8` |
| `cloud-66` | Cloud 66 | `#3C72B9` |
| `cloud-foundry` | Cloud Foundry | `#0C9ED5` |
| `cloud-native-build` | Cloud Native Build | `#F76945` |
| `cloudbees` | CloudBees | `#1997B5` |
| `cloudcannon` | CloudCannon | `#407AFC` |
| `cloudera` | Cloudera | `#F96702` |
| `cloudflare` | Cloudflare | `#F38020` |
| `cloudflare-pages` | Cloudflare Pages | `#F38020` |
| `cloudflare-workers` | Cloudflare Workers | `#F38020` |
| `cloudinary` | Cloudinary | `#3448C5` |
| `cloudron` | Cloudron | `#03A9F4` |
| `cloudsmith` | Cloudsmith | `#2A6FE1` |
| `cloudways` | Cloudways | `#2C39BD` |
| `clubforce` | Clubforce | `#191176` |
| `clubhouse` | Clubhouse | `#FFE450` |
| `clyp` | Clyp | `#3CBDB1` |
| `cmake` | CMake | `#064F8C` |
| `cncf` | CNCF | `#231F20` |
| `cnes` | CNES | `#204F8C` |
| `cnet` | CNET | `#E71D1D` |
| `cnn` | CNN | `#CC0000` |
| `co-op` | Co-op | `#00B1E7` |
| `cobalt` | cobalt | `#FFFFFF` |
| `cobol` | COBOL | none |
| `coca-cola` | Coca-Cola | `#D00013` |
| `cockpit` | Cockpit | `#2A7AE2` |
| `cockroach-labs` | Cockroach Labs | `#6933FF` |
| `cocoapods` | CocoaPods | `#EE3322` |
| `cocos` | Cocos | `#55C2E1` |
| `coda` | Coda | `#F46A54` |
| `codacy` | Codacy | `#222F29` |
| `code-blocks` | Code::Blocks | `#41AD48` |
| `code-climate` | Code Climate | `#000000` |
| `codeberg` | Codeberg | `#2185D0` |
| `codebuddy` | CodeBuddy | `#6C4DFF` |
| `codecademy` | Codecademy | `#1F4056` |
| `codeceptjs` | CodeceptJS | `#F6E05E` |
| `codechef` | CodeChef | `#5B4638` |
| `codecov` | Codecov | `#F01F7A` |
| `codecrafters` | CodeCrafters | `#171920` |
| `codefactor` | CodeFactor | `#F44A6A` |
| `codeforces` | Codeforces | `#1F8ACB` |
| `codefresh` | Codefresh | `#08B1AB` |
| `codeigniter` | CodeIgniter | `#EF4223` |
| `codemagic` | Codemagic | `#F45E3F` |
| `codementor` | Codementor | `#003648` |
| `codemirror` | CodeMirror | `#D30707` |
| `codenewbie` | CodeNewbie | `#9013FE` |
| `codeproject` | CodeProject | `#FF9900` |
| `coder` | Coder | `#090B0B` |
| `coderabbit` | CodeRabbit | `#FF570A` |
| `codersrank` | CodersRank | `#67A4AC` |
| `coderwall` | Coderwall | `#3E8DCC` |
| `codesandbox` | CodeSandbox | `#151515` |
| `codeship` | Codeship | `#004466` |
| `codesignal` | CodeSignal | `#1062FB` |
| `codestream` | CodeStream | `#008C99` |
| `codewars` | Codewars | `#B1361E` |
| `coding-ninjas` | Coding Ninjas | `#DD6620` |
| `codingame` | CodinGame | `#F2BB13` |
| `codio` | Codio | `#4574E0` |
| `coffeescript` | CoffeeScript | `#2F2625` |
| `coggle` | Coggle | `#9ED56B` |
| `coinbase` | Coinbase | `#0052FF` |
| `coinmarketcap` | CoinMarketCap | `#17181B` |
| `collabora-online` | Collabora Online | `#5C2983` |
| `comicfury` | ComicFury | `#79BD42` |
| `comma` | comma | `#51FF00` |
| `commerzbank` | Commerzbank | `#FFCC33` |
| `commitlint` | commitlint | `#000000` |
| `commodore` | Commodore | `#1E2A4E` |
| `common-lisp` | Common Lisp | `#000000` |
| `common-workflow-language` | Common Workflow Language | `#B5314C` |
| `compiler-explorer` | Compiler Explorer | `#67C52A` |
| `composer` | Composer | `#885630` |
| `comptia` | CompTIA | `#C8202F` |
| `comsol` | Comsol | `#368CCB` |
| `conan` | Conan | `#6699CB` |
| `concourse` | Concourse | `#3398DC` |
| `conda-forge` | Conda-Forge | `#000000` |
| `conekta` | Conekta | `#0A1837` |
| `confluence` | Confluence | `#172B4D` |
| `construct-3` | Construct 3 | `#00FFDA` |
| `consul` | Consul | `#F24C53` |
| `contabo` | Contabo | `#00AAEB` |
| `contactless-payment` | Contactless Payment | `#000000` |
| `containerd` | containerd | `#575757` |
| `contao` | Contao | `#F47C00` |
| `contensis` | Contensis | `#37BFA7` |
| `contentful` | Contentful | `#2478CC` |
| `contentstack` | Contentstack | `#E74C3D` |
| `continente` | Continente | `#E31E24` |
| `contributor-covenant` | Contributor Covenant | `#5E0D73` |
| `conventional-commits` | Conventional Commits | `#FE5196` |
| `convertio` | Convertio | `#FF3333` |
| `convex` | Convex | `#EE342F` |
| `cookiecutter` | Cookiecutter | `#D4AA00` |
| `cooler-master` | Cooler Master | `#1E1E28` |
| `coolify` | Coolify | `#6B16ED` |
| `copa-airlines` | Copa Airlines | `#0032A0` |
| `coppel` | Coppel | `#0266AE` |
| `cora` | Cora | `#E61845` |
| `coreboot` | Coreboot | `#000000` |
| `coreldraw` | CorelDRAW | `#000000` |
| `corona-engine` | Corona Engine | `#F96F29` |
| `corona-renderer` | Corona Renderer | `#E6502A` |
| `corsair` | Corsair | `#231F20` |
| `couchbase` | Couchbase | `#EA2328` |
| `counter-strike` | Counter-Strike | `#000000` |
| `countingworks-pro` | CountingWorks PRO | `#2E3084` |
| `coursera` | Coursera | `#0056D2` |
| `coveralls` | Coveralls | `#3F5767` |
| `coze` | Coze | `#4D53E8` |
| `cpanel` | cPanel | `#FF6C2C` |
| `craft-cms` | Craft CMS | `#E5422B` |
| `craftsman` | Craftsman | `#D6001C` |
| `cratedb` | CrateDB | `#009DC7` |
| `crayon` | Crayon | `#FF6A4C` |
| `creality` | Creality | `#000000` |
| `create-react-app` | Create React App | `#09D3AC` |
| `creative-commons` | Creative Commons | `#ED592F` |
| `creative-technology` | Creative Technology | `#000000` |
| `credly` | Credly | `#FF6B00` |
| `crehana` | Crehana | `#4B22F4` |
| `crew-united` | Crew United | `#000000` |
| `crewai` | CrewAI | `#FF5A50` |
| `critical-role` | Critical Role | `#000000` |
| `crowdin` | Crowdin | `#2E3340` |
| `crowdsource` | Crowdsource | `#4285F4` |
| `crunchbase` | Crunchbase | `#0288D1` |
| `crunchyroll` | Crunchyroll | `#FF5E00` |
| `cryengine` | CRYENGINE | `#000000` |
| `cryptomator` | Cryptomator | `#49B04A` |
| `cryptpad` | CryptPad | `#0087FF` |
| `crystal` | Crystal | `#000000` |
| `csdn` | CSDN | `#FC5531` |
| `css` | CSS | `#663399` |
| `css-design-awards` | CSS Design Awards | `#280FEE` |
| `css-modules` | CSS Modules | `#000000` |
| `css-wizardry` | CSS Wizardry | `#F43059` |
| `cts` | CTS | `#E53236` |
| `cucumber` | Cucumber | `#23D96C` |
| `cultura` | Cultura | `#1D2C54` |
| `curl` | curl | `#073551` |
| `curseforge` | CurseForge | `#F16436` |
| `cursor` | Cursor | `#000000` |
| `custom-ink` | Custom Ink | `#FA3C00` |
| `cyberdefenders` | CyberDefenders | `#335EEA` |
| `cycling-74` | Cycling '74 | `#111111` |
| `cypress` | Cypress | `#69D3A7` |
| `cytoscape-js` | Cytoscape.js | `#F7DF1E` |
| `d` | D | `#B03931` |
| `d-edge` | D-EDGE | `#432975` |
| `d-wave-systems` | D-Wave Systems | `#008CD7` |
| `d3` | D3 | `#F9A03C` |
| `dacia` | Dacia | `#646B52` |
| `daf` | DAF | `#00529B` |
| `daily-dev` | daily.dev | `#CE3DF3` |
| `dailymotion` | Dailymotion | `#0A0A0A` |
| `daisyui` | daisyUI | `#FFC63A` |
| `dapr` | Dapr | `#0D2192` |
| `dark-reader` | Dark Reader | `#141E24` |
| `dart` | Dart | `#0175C2` |
| `darty` | Darty | `#EB1B23` |
| `das-erste` | Das Erste | `#001A4B` |
| `dash` | Dash | `#008DE4` |
| `dash0` | Dash0 | `#EA3D3B` |
| `dashlane` | Dashlane | `#0E353D` |
| `dask` | Dask | `#FC6E6B` |
| `dassault-systemes` | Dassault Systèmes | `#005386` |
| `data-ai` | data.ai | `#000000` |
| `databricks` | Databricks | `#FF3621` |
| `datacamp` | DataCamp | `#03EF62` |
| `datadog` | Datadog | `#632CA6` |
| `datagrip` | DataGrip | `#000000` |
| `dataiku` | Dataiku | `#2AB1AC` |
| `datastax` | DataStax | `#000000` |
| `date-fns` | date-fns | `#770C56` |
| `datev` | DATEV | `#9BD547` |
| `datocms` | DatoCMS | `#FF7751` |
| `datto` | Datto | `#199ED9` |
| `davinci-resolve` | DaVinci Resolve | `#233A51` |
| `dazhong-dianping` | Dazhong Dianping | `#FF6633` |
| `dazn` | DAZN | `#F8F8F5` |
| `dbeaver` | DBeaver | `#382923` |
| `dblp` | dblp | `#004F9F` |
| `dc-entertainment` | DC Entertainment | `#0078F0` |
| `de-longhi` | De'Longhi | `#072240` |
| `debian` | Debian | `#A81D33` |
| `debrid-link` | Debrid-Link | `#264E70` |
| `decap-cms` | Decap CMS | `#FF0082` |
| `decentraland` | Decentraland | `#FF2D55` |
| `deepcool` | DeepCool | `#068584` |
| `deepgram` | Deepgram | `#13EF93` |
| `deepin` | deepin | `#007CFF` |
| `deepl` | DeepL | `#0F2B46` |
| `deepmind` | DeepMind | `#4285F4` |
| `deepnote` | Deepnote | `#3793EF` |
| `deepseek` | DeepSeek | `#5786FE` |
| `deezer` | Deezer | `#A238FF` |
| `deliveroo` | Deliveroo | `#00CCBC` |
| `dell` | Dell | `#007DB8` |
| `delphi` | Delphi | `#E62431` |
| `delta` | Delta | `#003366` |
| `deluge` | Deluge | `#094491` |
| `deno` | Deno | `#000000` |
| `deno-deploy` | Deno Deploy | `#002633` |
| `denon` | Denon | `#0B131A` |
| `dependabot` | Dependabot | `#025E8C` |
| `depositphotos` | Depositphotos | `#000000` |
| `der-spiegel` | Der Spiegel | `#E64415` |
| `deutsche-bahn` | Deutsche Bahn | `#F01414` |
| `deutsche-bank` | Deutsche Bank | `#0018A8` |
| `deutsche-post` | Deutsche Post | `#FFCC00` |
| `deutsche-telekom` | Deutsche Telekom | `#E20074` |
| `deutsche-welle` | Deutsche Welle | `#05B2FC` |
| `dev-to` | dev.to | `#0A0A0A` |
| `devbox` | Devbox | `#280459` |
| `development-containers` | Development Containers | `#2753E3` |
| `devexpress` | DevExpress | `#FF7200` |
| `deviantart` | DeviantArt | `#05CC47` |
| `devpost` | Devpost | `#003E54` |
| `devrant` | devRant | `#F99A66` |
| `devuan` | Devuan | `#004489` |
| `dgraph` | Dgraph | `#E50695` |
| `dhl` | DHL | `#FFCC00` |
| `diagrams-net` | diagrams.net | `#F08705` |
| `dialogflow` | Dialogflow | `#FF9800` |
| `diaspora` | Diaspora | `#000000` |
| `dicebear` | DiceBear | `#0284C7` |
| `dictionary-com` | Dictionary.com | `#0049D7` |
| `dify` | Dify | `#0033FF` |
| `digg` | Digg | `#000000` |
| `digi-key-electronics` | Digi-Key Electronics | `#CC0000` |
| `digitalocean` | DigitalOcean | `#0080FF` |
| `diners-club` | Diners Club | `#004C97` |
| `dior` | Dior | `#000000` |
| `directus` | Directus | `#263238` |
| `discogs` | Discogs | `#333333` |
| `discord` | Discord | `#5865F2` |
| `discord-js` | discord.js | `#5865F2` |
| `discourse` | Discourse | `#000000` |
| `discover` | Discover | `#FF6000` |
| `disqus` | Disqus | `#2E9FFF` |
| `disroot` | Disroot | `#50162D` |
| `distrobox` | Distrobox | `#4F433C` |
| `distrokid` | Distrokid | `#231F20` |
| `django` | Django | `#092E20` |
| `dji` | DJI | `#000000` |
| `dlib` | Dlib | `#008000` |
| `dlna` | DLNA | `#48A842` |
| `dlthub` | dlthub | `#59C1D5` |
| `dm` | dm | `#002878` |
| `dmm` | DMM | `#000000` |
| `docker` | Docker | `#6172FF` |
| `docs-rs` | Docs.rs | `#000000` |
| `docsify` | Docsify | `#2ECE53` |
| `doctrine` | Doctrine | `#FC6A31` |
| `docusaurus` | Docusaurus | `#3ECC5F` |
| `dodo-payments` | Dodo Payments | `#C6FE1E` |
| `dogecoin` | Dogecoin | `#C2A633` |
| `doi` | DOI | `#FAB70C` |
| `dolby` | Dolby | `#000000` |
| `dolibarr` | Dolibarr | `#263C5C` |
| `dolphin` | Dolphin | `#00AAFF` |
| `doordash` | DoorDash | `#FF3008` |
| `dot-env` | .ENV | `#ECD53F` |
| `dot-net` | .NET | `#512BD4` |
| `dota-2` | Dota 2 | `#BF2E1A` |
| `douban` | Douban | `#2D963D` |
| `douban-read` | Douban Read | `#24D2C8` |
| `dovecot` | Dovecot | `#54BCAB` |
| `dovetail` | Dovetail | `#190041` |
| `downdetector` | Downdetector | `#FF160A` |
| `doxygen` | Doxygen | `#2C4AA8` |
| `dpd` | DPD | `#DC0032` |
| `dragonframe` | Dragonframe | `#D4911E` |
| `draugiem-lv` | Draugiem.lv | `#FF6600` |
| `dreamstime` | Dreamstime | `#50A901` |
| `dribbble` | Dribbble | `#EA4C89` |
| `drizzle` | Drizzle | `#C5F74F` |
| `drone` | Drone | `#212121` |
| `drooble` | Drooble | `#19C4BE` |
| `dropbox` | Dropbox | `#0061FF` |
| `drupal` | Drupal | `#0678BE` |
| `ds-automobiles` | DS Automobiles | `#1D1717` |
| `dts` | DTS | `#F98B2B` |
| `dtube` | DTube | `#F01A30` |
| `ducati` | Ducati | `#CC0000` |
| `duckdb` | DuckDB | `#FFF000` |
| `duckduckgo` | DuckDuckGo | `#DE5833` |
| `dungeons-and-dragons` | Dungeons & Dragons | `#ED1C24` |
| `dunked` | Dunked | `#2DA9D7` |
| `dunzo` | Dunzo | `#00D290` |
| `duolingo` | Duolingo | `#58CC02` |
| `duplicati` | Duplicati | `#1E3A8A` |
| `dvc` | DVC | `#13ADC7` |
| `dwm` | dwm | `#1177AA` |
| `dynatrace` | Dynatrace | `#1496FF` |
| `e` | /e/ | `#000000` |
| `e-leclerc` | E.Leclerc | `#0066CC` |
| `e3` | E3 | `#E73D2F` |
| `ea` | EA | `#000000` |
| `eac` | EAC | `#000000` |
| `eagle` | Eagle | `#0072EF` |
| `easyeda` | EasyEDA | `#1765F6` |
| `easyjet` | easyJet | `#FF6600` |
| `ebay` | eBay | `#E53238` |
| `ebox` | EBOX | `#BE2323` |
| `eclipse-adoptium` | Eclipse Adoptium | `#FF1464` |
| `eclipse-che` | Eclipse Che | `#525C86` |
| `eclipse-ide` | Eclipse IDE | `#2C2255` |
| `eclipse-jetty` | Eclipse Jetty | `#FC390E` |
| `eclipse-mosquitto` | Eclipse Mosquitto | `#3C5280` |
| `eclipse-vert-x` | Eclipse Vert.x | `#782A90` |
| `ecosia` | Ecosia | `#008009` |
| `ecovacs` | Ecovacs | `#1E384B` |
| `edeka` | EDEKA | `#1B66B3` |
| `edge-impulse` | Edge Impulse | `#3B47C2` |
| `editorconfig` | EditorConfig | `#FEFEFE` |
| `educative` | Educative | `#4951F5` |
| `edx` | edX | `#02262B` |
| `effect` | Effect | `#FFFFFF` |
| `egghead` | egghead | `#FCFBFA` |
| `egnyte` | Egnyte | `#00968F` |
| `eight` | Eight | `#0054FF` |
| `eight-sleep` | Eight Sleep | `#262729` |
| `ejs` | EJS | `#B4CA65` |
| `elastic` | Elastic | `#005571` |
| `elastic-cloud` | Elastic Cloud | `#005571` |
| `elastic-stack` | Elastic Stack | `#005571` |
| `elasticsearch` | Elasticsearch | `#005571` |
| `elavon` | Elavon | `#0C2074` |
| `electron` | Electron | `#47848F` |
| `electron-builder` | electron-builder | `#000000` |
| `electron-fiddle` | Electron Fiddle | `#E79537` |
| `elegoo` | Elegoo | `#2C3A83` |
| `element` | Element | `#0DBD8B` |
| `elementary` | elementary | `#64BAFF` |
| `elementor` | Elementor | `#92003B` |
| `elevenlabs` | ElevenLabs | `#000000` |
| `eleventy` | Eleventy | `#222222` |
| `elgato` | Elgato | `#101010` |
| `elixir` | Elixir | `#8847B9` |
| `elk` | Elk | `#EA9E44` |
| `elm` | Elm | `#1293D8` |
| `elsevier` | Elsevier | `#FF6C00` |
| `embarcadero` | Embarcadero | `#ED1F35` |
| `embark` | Embark | `#000000` |
| `ember-js` | Ember.js | `#E04E39` |
| `emby` | Emby | `#52B54B` |
| `emirates` | Emirates | `#D71921` |
| `emlakjet` | Emlakjet | `#0AE524` |
| `endeavouros` | EndeavourOS | `#7F7FFF` |
| `enpass` | Enpass | `#0D47A1` |
| `ens` | ENS | `#0080BC` |
| `ente` | Ente | `#00BC45` |
| `enterprisedb` | EnterpriseDB | `#FF3E00` |
| `envato` | Envato | `#87E64B` |
| `envoy-proxy` | Envoy Proxy | `#AC6199` |
| `epel` | EPEL | `#FC0000` |
| `epic-games` | Epic Games | `#313131` |
| `epson` | Epson | `#003399` |
| `equinix-metal` | Equinix Metal | `#ED2224` |
| `eraser` | Eraser | `#EC2C40` |
| `ericsson` | Ericsson | `#0082F0` |
| `erlang` | Erlang | `#A90533` |
| `erpnext` | ERPNext | `#0089FF` |
| `esbuild` | esbuild | `#FFCF00` |
| `esea` | ESEA | `#0E9648` |
| `eslgaming` | ESLGaming | `#FFFF09` |
| `eslint` | ESLint | `#4B32C3` |
| `esoteric-software` | Esoteric Software | `#3FA9F5` |
| `esphome` | ESPHome | `#18BCF2` |
| `espressif` | Espressif | `#E7352C` |
| `esri` | ESRI | `#000000` |
| `etcd` | etcd | `#419EDA` |
| `ethereum` | Ethereum | `#3C3C3D` |
| `ethers` | Ethers | `#2535A0` |
| `ethiopian-airlines` | Ethiopian Airlines | `#648B1A` |
| `etihad-airways` | Etihad Airways | `#BD8B13` |
| `etsy` | Etsy | `#F16521` |
| `european-union` | European Union | `#003399` |
| `eve` | eve | `#000000` |
| `event-store` | Event Store | `#5AB552` |
| `evernote` | Evernote | `#00A82D` |
| `every-org` | Every.org | `#2BD7B0` |
| `excalidraw` | Excalidraw | `#6965DB` |
| `exercism` | Exercism | `#009CAB` |
| `exordo` | Exordo | `#DAA449` |
| `exoscale` | Exoscale | `#DA291C` |
| `expedia` | Expedia | `#191E3B` |
| `expensify` | Expensify | `#0185FF` |
| `experts-exchange` | Experts Exchange | `#00AAE7` |
| `expo` | Expo | `#1C2024` |
| `express` | Express | `#0A0A0A` |
| `express-com` | Express.com | `#000000` |
| `expressvpn` | ExpressVPN | `#DA3940` |
| `eyeem` | EyeEm | `#000000` |
| `f-droid` | F-Droid | `#1976D2` |
| `f-sharp` | F# | `#378BBA` |
| `f1` | F1 | `#E10600` |
| `f5` | F5 | `#E4002B` |
| `facebook` | Facebook | `#0866FF` |
| `facebook-gaming` | Facebook Gaming | `#005FED` |
| `facebook-live` | Facebook Live | `#ED4242` |
| `faceit` | FACEIT | `#FF5500` |
| `facepunch` | Facepunch | `#EC1C24` |
| `fairphone` | Fairphone | `#4495D1` |
| `faker` | Faker | `#779B2E` |
| `falco` | Falco | `#00AEC7` |
| `falcon` | Falcon | `#F0AD4E` |
| `fampay` | FamPay | `#FFAD00` |
| `fandango` | Fandango | `#FF7300` |
| `fandom` | Fandom | `#FA005A` |
| `fanfou` | Fanfou | `#00CCFF` |
| `fantom` | Fantom | `#0928FF` |
| `farcaster` | Farcaster | `#855DCD` |
| `fareharbor` | FareHarbor | `#0A6ECE` |
| `farfetch` | FARFETCH | `#000000` |
| `fastapi` | FastAPI | `#009688` |
| `fastify` | Fastify | `#000000` |
| `fastlane` | Fastlane | `#00F200` |
| `fastly` | Fastly | `#FF282D` |
| `fathom` | Fathom | `#9187FF` |
| `fauna` | Fauna | `#3A1AB6` |
| `favro` | Favro | `#512DA8` |
| `fawry` | Fawry | `#FFD300` |
| `fcc` | FCC | `#1C3664` |
| `fedex` | FedEx | `#4D148C` |
| `fedora` | Fedora | `#51A2DA` |
| `feedly` | Feedly | `#2BB24C` |
| `ferrari` | Ferrari | `#D40000` |
| `ferrari-n-v` | Ferrari N.V. | `#EB2E2C` |
| `ferretdb` | FerretDB | `#042133` |
| `ffmpeg` | FFmpeg | `#007808` |
| `fi` | Fi | `#00B899` |
| `fiat` | Fiat | `#941711` |
| `fido-alliance` | Fido Alliance | `#FFBF3B` |
| `fifa` | FIFA | `#326295` |
| `fig` | Fig | `#000000` |
| `figma` | Figma | `#F24E1E` |
| `figshare` | figshare | `#556472` |
| `fila` | Fila | `#002D62` |
| `filament` | Filament | `#FDAE4B` |
| `file-io` | File.io | `#3D3C9D` |
| `filen` | Filen | `#000000` |
| `files` | Files | `#4285F4` |
| `filezilla` | FileZilla | `#BF0000` |
| `fillout` | Fillout | `#FFC738` |
| `fineco` | Fineco | `#00549F` |
| `fing` | Fing | `#009AEE` |
| `firebase` | Firebase | `#DD2C00` |
| `firefish` | Firefish | `#F07A5B` |
| `firefly-iii` | Firefly III | `#CD5029` |
| `firefox` | Firefox | `#FF7139` |
| `firefox-browser` | Firefox Browser | `#FF7139` |
| `fireship` | Fireship | `#EB844E` |
| `firewalla` | Firewalla | `#C8332D` |
| `first` | FIRST | `#0066B3` |
| `fish-audio` | Fish Audio | `#9B90E8` |
| `fish-shell` | fish shell | `#34C534` |
| `fitbit` | Fitbit | `#00B0B9` |
| `five-00px` | 500px | `#222222` |
| `fivem` | FiveM | `#F40552` |
| `fiverr` | Fiverr | `#1DBF73` |
| `fizz` | Fizz | `#00D672` |
| `flashforge` | Flashforge | `#000000` |
| `flask` | Flask | `#3BABC3` |
| `flat` | Flat | `#3481FE` |
| `flathub` | Flathub | `#000000` |
| `flatpak` | Flatpak | `#4A90D9` |
| `flickr` | Flickr | `#0063DC` |
| `flightaware` | Flightaware | `#19315B` |
| `flipboard` | Flipboard | `#E12828` |
| `floatplane` | Floatplane | `#00AEEF` |
| `flood` | Flood | `#4285F4` |
| `floorp` | Floorp | `#5309E8` |
| `flower` | Flower | `#F2B705` |
| `fluent-bit` | Fluent Bit | `#49BDA5` |
| `fluentd` | Fluentd | `#0E83C8` |
| `fluke` | Fluke | `#FFC20E` |
| `flutter` | Flutter | `#02569B` |
| `flux` | Flux | `#5468FF` |
| `fluxer` | Fluxer | `#4641D9` |
| `fly-io` | Fly.io | `#24175B` |
| `flyway` | Flyway | `#CC0200` |
| `fmod` | FMOD | `#000000` |
| `fnac` | Fnac | `#E1A925` |
| `folium` | Folium | `#77B829` |
| `folo` | Folo | `#FF5C00` |
| `fonoma` | Fonoma | `#02B78F` |
| `font-awesome` | Font Awesome | `#538DD7` |
| `fontbase` | FontBase | `#3D03A7` |
| `fontforge` | FontForge | `#F2712B` |
| `foobar2000` | foobar2000 | `#000000` |
| `foodpanda` | foodpanda | `#D70F64` |
| `ford` | Ford | `#00274E` |
| `forgejo` | Forgejo | `#FB923C` |
| `formbricks` | Formbricks | `#00C4B8` |
| `formik` | Formik | `#2563EB` |
| `formspree` | Formspree | `#E5122E` |
| `formstack` | Formstack | `#21B573` |
| `fortinet` | Fortinet | `#EE3124` |
| `fortnite` | Fortnite | `#000000` |
| `fortran` | Fortran | `#734F96` |
| `fossa` | Fossa | `#289E6D` |
| `fossil-scm` | Fossil SCM | `#548294` |
| `foundry-virtual-tabletop` | Foundry Virtual Tabletop | `#FE6A1F` |
| `four-2` | 42 | `#000000` |
| `four-chan` | 4chan | `#006600` |
| `four-d` | 4D | `#004088` |
| `foursquare` | Foursquare | `#3333FF` |
| `fox` | FOX | `#000000` |
| `foxtel` | Foxtel | `#EB5205` |
| `fozzy` | Fozzy | `#F15B29` |
| `framer` | Framer | `#0055FF` |
| `framework` | Framework | `#000000` |
| `framework7` | Framework7 | `#EE350F` |
| `franprix` | Franprix | `#EC6237` |
| `frappe` | Frappe | `#0089FF` |
| `fraunhofer-gesellschaft` | Fraunhofer-Gesellschaft | `#179C7D` |
| `freebsd` | FreeBSD | `#AB2B28` |
| `freecad` | FreeCAD | `#418FDE` |
| `freecodecamp` | freeCodeCamp | `#0A0A23` |
| `freedesktop-org` | freedesktop.org | `#3B80AE` |
| `freelancer` | Freelancer | `#29B2FE` |
| `freelancermap` | freelancermap | `#00CFD6` |
| `freenas` | FreeNAS | `#343434` |
| `freenet` | freenet | `#84BC34` |
| `freepik` | Freepik | `#1273EB` |
| `freetube` | FreeTube | `#F04242` |
| `fresh` | Fresh | `#FFDB1E` |
| `freshrss` | FreshRSS | `#0062BE` |
| `frigate` | Frigate | `#000000` |
| `fritz` | FRITZ! | `#E2001A` |
| `frontend-mentor` | Frontend Mentor | `#3F54A3` |
| `frontify` | Frontify | `#2D3232` |
| `fubo` | Fubo | `#C83D1E` |
| `fueler` | Fueler | `#09C9E3` |
| `fuga-cloud` | Fuga Cloud | `#242F4B` |
| `fujifilm` | Fujifilm | `#FB0020` |
| `fujitsu` | Fujitsu | `#FF0000` |
| `fur-affinity` | Fur Affinity | `#36566F` |
| `furry-network` | Furry Network | `#2E75B4` |
| `fusionauth` | FusionAuth | `#F58320` |
| `futurelearn` | FutureLearn | `#DE00A5` |
| `fyle` | Fyle | `#FF2E63` |
| `g2` | G2 | `#FF492C` |
| `g2a` | G2A | `#F05F00` |
| `g2g` | G2G | `#ED1C24` |
| `galaxus` | Galaxus | `#000000` |
| `game-developer` | Game Developer | `#E60012` |
| `game-jolt` | Game Jolt | `#CCFF00` |
| `game-science` | Game Science | `#000000` |
| `gamebanana` | GameBanana | `#FCEF40` |
| `gameloft` | Gameloft | `#000000` |
| `gamemaker` | Gamemaker | `#000000` |
| `gandi` | Gandi | `#6640FE` |
| `garmin` | Garmin | `#000000` |
| `garuda-linux` | Garuda Linux | `#8839EF` |
| `gatling` | Gatling | `#FF9E2A` |
| `gatsby` | Gatsby | `#663399` |
| `gcore` | Gcore | `#FF4C00` |
| `gdal` | GDAL | `#5CAE58` |
| `geeksforgeeks` | GeeksforGeeks | `#2F8D46` |
| `general-electric` | General Electric | `#0870D8` |
| `general-motors` | General Motors | `#0170CE` |
| `genius` | Genius | `#FFFF64` |
| `gentoo` | Gentoo | `#54487A` |
| `geocaching` | Geocaching | `#00874D` |
| `geode` | Geode | `#8D7ACF` |
| `geopandas` | GeoPandas | `#139C5A` |
| `gerrit` | Gerrit | `#EEEEEE` |
| `getx` | GetX | `#8A2BE2` |
| `ghost` | Ghost | `#15171A` |
| `ghostery` | Ghostery | `#00AEF0` |
| `ghostfolio` | Ghostfolio | `#36CFCC` |
| `ghostty` | Ghostty | `#3551F3` |
| `gimp` | GIMP | `#8C8073` |
| `gin` | Gin | `#008ECF` |
| `giphy` | GIPHY | `#FF6666` |
| `git` | Git | `#F03C2E` |
| `git-extensions` | Git Extensions | `#212121` |
| `git-for-windows` | Git for Windows | `#80B3FF` |
| `git-lfs` | Git LFS | `#F64935` |
| `gitbook` | GitBook | `#BBDDE5` |
| `gitcode` | GitCode | `#DA203E` |
| `gitconnected` | Gitconnected | `#2E69AE` |
| `gitea` | Gitea | `#609926` |
| `gitee` | Gitee | `#C71D23` |
| `github` | GitHub | `#181717` |
| `github-actions` | GitHub Actions | `#2088FF` |
| `github-copilot` | GitHub Copilot | `#000000` |
| `github-pages` | GitHub Pages | `#222222` |
| `github-sponsors` | GitHub Sponsors | `#EA4AAA` |
| `gitignore-io` | gitignore.io | `#204ECF` |
| `gitkraken` | GitKraken | `#179287` |
| `gitlab` | GitLab | `#FC6D26` |
| `gitpod` | Gitpod | `#FFAE33` |
| `gitter` | Gitter | `#ED1965` |
| `gl-inet` | GL.iNet | `#636363` |
| `glance` | Glance | `#D9C38C` |
| `glass` | Glass | `#FFCC00` |
| `glassdoor` | Glassdoor | `#00A162` |
| `gleam` | Gleam | `#FFAFF3` |
| `glide` | Glide | `#18BED4` |
| `glitch` | Glitch | `#3333FF` |
| `globus` | Globus | `#CA6201` |
| `glovo` | Glovo | `#F2CC38` |
| `gltf` | glTF | `#87C540` |
| `gmail` | Gmail | `#EA4335` |
| `gmx` | GMX | `#1C449B` |
| `gnome` | GNOME | `#4A86CF` |
| `gnome-terminal` | GNOME Terminal | `#241F31` |
| `gnu` | GNU | `#A42E2B` |
| `gnu-bash` | GNU Bash | `#4EAA25` |
| `gnu-emacs` | GNU Emacs | `#7F5AB6` |
| `gnu-icecat` | GNU IceCat | `#002F5B` |
| `gnu-privacy-guard` | GNU Privacy Guard | `#0093DD` |
| `gnu-social` | GNU social | `#A22430` |
| `go` | Go | `#00ADD8` |
| `gocd` | GoCD | `#94399E` |
| `godaddy` | GoDaddy | `#1BDBDB` |
| `godot-engine` | Godot Engine | `#478CBF` |
| `godox` | Godox | `#FF6600` |
| `gofundme` | GoFundMe | `#00B964` |
| `gog-com` | GOG.com | `#86328A` |
| `gojek` | Gojek | `#00AA13` |
| `goland` | GoLand | `#000000` |
| `goldman-sachs` | Goldman Sachs | `#7399C6` |
| `goodreads` | Goodreads | `#1E1914` |
| `google` | Google | `#4285F4` |
| `google-admob` | Google AdMob | `#EA4335` |
| `google-ads` | Google Ads | `#4285F4` |
| `google-adsense` | Google AdSense | `#4285F4` |
| `google-analytics` | Google Analytics | `#E37400` |
| `google-apps-script` | Google Apps Script | `#4285F4` |
| `google-assistant` | Google Assistant | `#4285F4` |
| `google-authenticator` | Google Authenticator | `#4285F4` |
| `google-bigquery` | Google BigQuery | `#669DF6` |
| `google-bigtable` | Google Bigtable | `#669DF6` |
| `google-calendar` | Google Calendar | `#4285F4` |
| `google-campaign-manager-360` | Google Campaign Manager 360 | `#1E8E3E` |
| `google-cardboard` | Google Cardboard | `#FF7143` |
| `google-cast` | Google Cast | `#4285F4` |
| `google-chat` | Google Chat | `#34A853` |
| `google-chrome` | Google Chrome | `#4285F4` |
| `google-chronicle` | Google Chronicle | `#4285F4` |
| `google-classroom` | Google Classroom | `#0F9D58` |
| `google-cloud` | Google Cloud | `#4285F4` |
| `google-cloud-composer` | Google Cloud Composer | `#4285F4` |
| `google-cloud-spanner` | Google Cloud Spanner | `#4285F4` |
| `google-cloud-storage` | Google Cloud Storage | `#AECBFA` |
| `google-colab` | Google Colab | `#F9AB00` |
| `google-container-optimized-os` | Google Container Optimized OS | `#4285F4` |
| `google-dataflow` | Google Dataflow | `#AECBFA` |
| `google-dataproc` | Google Dataproc | `#AECBFA` |
| `google-display-and-video-360` | Google Display & Video 360 | `#34A853` |
| `google-docs` | Google Docs | `#4285F4` |
| `google-drive` | Google Drive | `#4285F4` |
| `google-earth` | Google Earth | `#4285F4` |
| `google-earth-engine` | Google Earth Engine | `#4285F4` |
| `google-fonts` | Google Fonts | `#4285F4` |
| `google-forms` | Google Forms | `#7248B9` |
| `google-gemini` | Google Gemini | `#8E75B2` |
| `google-home` | Google Home | `#4285F4` |
| `google-jules` | Google Jules | `#715CD7` |
| `google-keep` | Google Keep | `#FFBB00` |
| `google-lens` | Google Lens | `#4285F4` |
| `google-maps` | Google Maps | `#4285F4` |
| `google-marketing-platform` | Google Marketing Platform | `#4285F4` |
| `google-meet` | Google Meet | `#00897B` |
| `google-messages` | Google Messages | `#1A73E8` |
| `google-nearby` | Google Nearby | `#4285F4` |
| `google-news` | Google News | `#174EA6` |
| `google-pay` | Google Pay | `#4285F4` |
| `google-photos` | Google Photos | `#4285F4` |
| `google-play` | Google Play | `#414141` |
| `google-pub-sub` | Google Pub/Sub | `#AECBFA` |
| `google-scholar` | Google Scholar | `#4285F4` |
| `google-search-console` | Google Search Console | `#458CF5` |
| `google-sheets` | Google Sheets | `#34A853` |
| `google-slides` | Google Slides | `#FBBC04` |
| `google-street-view` | Google Street View | `#FEC111` |
| `google-summer-of-code` | Google Summer of Code | `#F9AB00` |
| `google-tag-manager` | Google Tag Manager | `#246FDB` |
| `google-tasks` | Google Tasks | `#2684FC` |
| `google-translate` | Google Translate | `#4285F4` |
| `google-tv` | Google TV | `#4285F4` |
| `gotomeeting` | GoToMeeting | `#F68D2E` |
| `gplv3` | GPLv3 | `#BD0000` |
| `grab` | Grab | `#00B14F` |
| `gradio` | Gradio | `#F97316` |
| `gradle` | Gradle | `#02303A` |
| `gradle-play-publisher` | Gradle Play Publisher | `#82B816` |
| `grafana` | Grafana | `#F46800` |
| `grammarly` | Grammarly | `#027E6F` |
| `grand-frais` | Grand Frais | `#ED2D2F` |
| `grapheneos` | GrapheneOS | `#0053A3` |
| `graphite` | Graphite | `#000000` |
| `graphite-editor` | Graphite | `#473A3A` |
| `graphql` | GraphQL | `#E10098` |
| `grav` | Grav | `#221E1F` |
| `gravatar` | Gravatar | `#1E8CBE` |
| `graylog` | Graylog | `#FF3633` |
| `greasy-fork` | Greasy Fork | `#670000` |
| `great-learning` | Great Learning | `#0E39A9` |
| `greenhouse` | Greenhouse | `#24A47F` |
| `greensock` | GreenSock | `#88CE02` |
| `greptimedb` | GreptimeDB | `#8322FF` |
| `grid-ai` | Grid.ai | `#78FF96` |
| `gridsome` | Gridsome | `#00A672` |
| `grocy` | Grocy | `#337AB7` |
| `groupme` | GroupMe | `#00AFF0` |
| `groupon` | Groupon | `#53A318` |
| `grpc` | gRPC | none |
| `grunt` | Grunt | `#FAA918` |
| `gsap` | GSAP | `#0AE448` |
| `gsk` | GSK | `#F36633` |
| `gsma` | GSMA | `#DC002B` |
| `gsmarena-com` | GSMArena.com | `#D50000` |
| `gstreamer` | GStreamer | `#FF3131` |
| `gtk` | GTK | `#7FE719` |
| `guangzhou-metro` | Guangzhou Metro | `#C51935` |
| `guilded` | Guilded | `#F5C400` |
| `guitar-pro` | Guitar Pro | `#569FFF` |
| `gulp` | gulp | `#CF4647` |
| `gumroad` | Gumroad | `#FF90E8` |
| `gumtree` | Gumtree | `#72EF36` |
| `gunicorn` | Gunicorn | `#499848` |
| `gurobi` | Gurobi | `#EE3524` |
| `gusto` | Gusto | `#F45D48` |
| `gutenberg` | Gutenberg | `#000000` |
| `h-and-m` | H&M | `#E50010` |
| `h2-database` | H2 Database | `#09476B` |
| `h3` | H3 | `#1E54B7` |
| `habr` | Habr | `#65A3BE` |
| `hack-club` | Hack Club | `#EC3750` |
| `hack-the-box` | Hack The Box | `#9FEF00` |
| `hackaday` | Hackaday | `#1A1A1A` |
| `hacker-noon` | Hacker Noon | `#00FE00` |
| `hackerearth` | HackerEarth | `#2C3454` |
| `hackerone` | HackerOne | `#494649` |
| `hackerrank` | HackerRank | `#00EA64` |
| `hackmd` | HackMD | `#453AFF` |
| `hackster` | Hackster | `#2E9FE6` |
| `hal` | HAL | `#B03532` |
| `handlebars-js` | Handlebars.js | `#000000` |
| `handshake` | Handshake | `#D3FB52` |
| `handshake-protocol` | Handshake | `#000000` |
| `happycow` | HappyCow | `#7C4EC4` |
| `haproxy` | HAProxy | `#169BD6` |
| `harbor` | Harbor | `#60B932` |
| `harmonyos` | HarmonyOS | `#000000` |
| `hashcat` | Hashcat | `#FFFFFF` |
| `hashicorp` | HashiCorp | `#000000` |
| `hashnode` | Hashnode | `#2962FF` |
| `haskell` | Haskell | `#5D4F85` |
| `hasura` | Hasura | `#1EB4D4` |
| `hatena-bookmark` | Hatena Bookmark | `#00A4DE` |
| `have-i-been-pwned` | Have I Been Pwned | `#030304` |
| `havells` | Havells | `#ED1C24` |
| `haxe` | Haxe | `#EA8220` |
| `haystack` | Haystack | `#0EAF9C` |
| `hbo` | HBO | `#000000` |
| `hbo-max` | HBO Max | `#000000` |
| `hcl` | HCL | `#006BB6` |
| `hdfc-bank` | HDFC Bank | `#004B8D` |
| `headless-ui` | Headless UI | `#66E3FF` |
| `headphone-zone` | Headphone Zone | `#3C07FF` |
| `headspace` | Headspace | `#F47D31` |
| `hearth` | Hearth | `#A33035` |
| `hearthis-at` | hearthis.at | `#000000` |
| `hedera` | Hedera | `#222222` |
| `hedgedoc` | HedgeDoc | `#B51F08` |
| `helium` | Helium | `#0ACF83` |
| `helium-browser` | Helium Browser | `#3450D1` |
| `helix` | Helix | `#281733` |
| `hellofresh` | HelloFresh | `#99CC33` |
| `helly-hansen` | Helly Hansen | `#DA2128` |
| `helm` | Helm | `#0F1689` |
| `help-scout` | Help Scout | `#1292EE` |
| `helpdesk` | HelpDesk | `#2FC774` |
| `hepsiemlak` | Hepsiemlak | `#E1251B` |
| `here` | HERE | `#00AFAA` |
| `hermes` | Hermes | `#0091CD` |
| `heroic-games-launcher` | Heroic Games Launcher | `#4B93FF` |
| `heroku` | Heroku | none |
| `heroui` | HeroUI | `#000000` |
| `hetzner` | Hetzner | `#D50C2D` |
| `hevy` | Hevy | `#000000` |
| `hexlet` | Hexlet | `#116EF5` |
| `hexo` | Hexo | `#0E83CD` |
| `hey` | HEY | `#5522FA` |
| `hi-bob` | Hi Bob | `#E42C51` |
| `hibernate` | Hibernate | `#59666C` |
| `hilton` | Hilton | `#231F20` |
| `hilton-hotels-and-resorts` | Hilton Hotels & Resorts | `#1E4380` |
| `hitachi` | Hitachi | `#E60027` |
| `hive` | Hive | `#FF7A00` |
| `hive-blockchain` | Hive | `#E31337` |
| `hivemq` | HiveMQ | `#FFC000` |
| `homarr` | Homarr | `#FA5252` |
| `home-assistant` | Home Assistant | `#18BCF2` |
| `home-assistant-community-store` | Home Assistant Community Store | `#41BDF5` |
| `homeadvisor` | HomeAdvisor | `#F68315` |
| `homebrew` | Homebrew | `#FBB040` |
| `homebridge` | Homebridge | `#491F59` |
| `homepage` | Homepage | `#009BD5` |
| `homify` | homify | `#7DCDA3` |
| `honda` | Honda | `#E40521` |
| `honey` | Honey | `#FF6801` |
| `honeybadger` | Honeybadger | `#EA5937` |
| `honeygain` | Honeygain | `#F9C900` |
| `hono` | Hono | `#E36002` |
| `honor` | Honor | `#000000` |
| `hootsuite` | Hootsuite | `#FF4C46` |
| `hoppscotch` | Hoppscotch | `#09090B` |
| `hostinger` | Hostinger | `#673DE6` |
| `hotels-com` | Hotels.com | `#EF3346` |
| `hotjar` | Hotjar | `#FF3C00` |
| `hotwire` | Hotwire | `#FFE801` |
| `houdini` | Houdini | `#FF4713` |
| `houzz` | Houzz | `#4DBC15` |
| `hp` | HP | `#0096D6` |
| `hsbc` | HSBC | `#DB0011` |
| `htc` | HTC | `#A5CF4C` |
| `htc-vive` | HTC Vive | `#00B2E3` |
| `html-academy` | HTML Academy | `#302683` |
| `html5` | HTML5 | `#E34F26` |
| `htmx` | htmx | `#3366CC` |
| `htop` | htop | `#009020` |
| `httpie` | HTTPie | `#73DC8C` |
| `huawei` | Huawei | `#FF0000` |
| `hubspot` | HubSpot | `#FF7A59` |
| `hugging-face` | Hugging Face | `#FFD21E` |
| `hugo` | Hugo | `#FF4088` |
| `humble-bundle` | Humble Bundle | `#CC2929` |
| `humhub` | HumHub | `#1B8291` |
| `hungry-jack-s` | Hungry Jack's | `#D0021B` |
| `husqvarna` | Husqvarna | `#273A60` |
| `hyper` | Hyper | `#000000` |
| `hyperskill` | Hyperskill | `#8C5AFF` |
| `hyperx` | HyperX | `#E21836` |
| `hypit` | Hypit | `#DF3C68` |
| `hypothesis` | Hypothesis | `#BD1C2B` |
| `hyprland` | Hyprland | `#58E1FF` |
| `hyundai` | Hyundai | `#002C5E` |
| `i18next` | i18next | `#26A69A` |
| `i3` | i3 | `#52C0FF` |
| `iata` | IATA | `#004E81` |
| `ibeacon` | iBeacon | `#3D7EBB` |
| `iberia` | Iberia | `#D7192D` |
| `ibm` | IBM | none |
| `ibm-db2` | IBM Db2 | none |
| `iced` | Iced | `#3645FF` |
| `iceland` | Iceland | `#CC092F` |
| `icici-bank` | ICICI Bank | `#AE282E` |
| `icinga` | Icinga | `#06062C` |
| `icloud` | iCloud | `#3693F3` |
| `icomoon` | IcoMoon | `#825794` |
| `icon` | ICON | `#31B8BB` |
| `iconfinder` | Iconfinder | `#1A1B1F` |
| `iconify` | Iconify | `#026C9C` |
| `iconjar` | IconJar | `#16A5F3` |
| `icons8` | Icons8 | `#1FB141` |
| `icq` | ICQ | `#24FF00` |
| `ieee` | IEEE | `#00629B` |
| `ifixit` | iFixit | `#0071CE` |
| `ifood` | iFood | `#EA1D2C` |
| `ifttt` | IFTTT | `#000000` |
| `igdb` | IGDB | `#9147FF` |
| `ign` | IGN | `#BF1313` |
| `iheartradio` | iHeartRadio | `#C6002B` |
| `ikea` | IKEA | `#0058A3` |
| `ile-de-france-mobilites` | Île-de-France Mobilités | `#67B4E7` |
| `ilovepdf` | iLovePDF | `#E5322D` |
| `image-sc` | Image.sc | `#039CB2` |
| `image-toolbox` | Image Toolbox | `#60EA78` |
| `imagej` | ImageJ | `#00D8E0` |
| `imdb` | IMDb | `#F5C518` |
| `imessage` | iMessage | `#34DA50` |
| `imgur` | Imgur | `#1BB76E` |
| `immer` | Immer | `#00E7C3` |
| `immersive-translate` | Immersive Translate | `#EA4C89` |
| `immich` | Immich | `#4250AF` |
| `imou` | Imou | `#E89313` |
| `improvmx` | ImprovMX | `#2FBEFF` |
| `indeed` | Indeed | `#003A9B` |
| `indian-super-league` | Indian Super League | `#ED2F21` |
| `indie-hackers` | Indie Hackers | `#0E2439` |
| `indieweb` | IndieWeb | `#FF0000` |
| `indigo` | IndiGo | `#09009B` |
| `inductive-automation` | Inductive Automation | `#445C6D` |
| `inertia` | Inertia | `#9553E9` |
| `infiniti` | INFINITI | `#020B24` |
| `infinityfree` | InfinityFree | `#7738C8` |
| `influxdb` | InfluxDB | `#22ADF6` |
| `infomaniak` | Infomaniak | `#0098FF` |
| `infoq` | InfoQ | `#2C6CAF` |
| `infosys` | Infosys | `#007CC3` |
| `infracost` | Infracost | `#DB44B8` |
| `infuse` | Infuse | `#FF8000` |
| `ingress` | Ingress | `#783CBD` |
| `inkdrop` | Inkdrop | `#7A78D7` |
| `inkscape` | Inkscape | `#000000` |
| `inoreader` | Inoreader | `#1875F3` |
| `inquirer` | Inquirer | `#F0DB4F` |
| `insomnia` | Insomnia | `#4000BF` |
| `inspire` | INSPIRE | `#00E5FF` |
| `insta360` | Insta360 | `#FFEE00` |
| `instacart` | Instacart | `#43B02A` |
| `instagram` | Instagram | `#FF0069` |
| `instapaper` | Instapaper | `#1F1F1F` |
| `instatus` | Instatus | `#4EE3C2` |
| `instructables` | Instructables | `#FABF15` |
| `instructure` | Instructure | `#2A7BA0` |
| `intel` | Intel | `#0071C5` |
| `intellij-idea` | IntelliJ IDEA | `#000000` |
| `interaction-design-foundation` | Interaction Design Foundation | `#2B2B2B` |
| `interactjs` | InteractJS | `#2599ED` |
| `interbase` | Interbase | `#E62431` |
| `intercom` | Intercom | `#6AFDEF` |
| `intermarche` | Intermarche | `#E2001A` |
| `internet-archive` | Internet Archive | `#666666` |
| `internet-computer` | Internet Computer | `#3B00B9` |
| `intigriti` | Intigriti | `#161A36` |
| `intuit` | Intuit | `#236CFF` |
| `invidious` | Invidious | `#00B6F0` |
| `invoice-ninja` | Invoice Ninja | `#000000` |
| `iobroker` | ioBroker | `#3399CC` |
| `ionic` | Ionic | `#3880FF` |
| `ionos` | Ionos | `#003D8F` |
| `ios` | iOS | `#000000` |
| `iota` | IOTA | `#131F37` |
| `ipfs` | IPFS | `#65C2CB` |
| `iris` | IRIS | `#25313C` |
| `irobot` | iRobot | `#6CB86A` |
| `isc2` | ISC2 | `#468145` |
| `isro` | ISRO | `#F58220` |
| `issuu` | Issuu | `#F36D5D` |
| `istio` | Istio | `#466BB0` |
| `itch-io` | Itch.io | `#FA5C5C` |
| `iterm2` | iTerm2 | `#000000` |
| `itunes` | iTunes | `#FB5BC5` |
| `itvx` | ITVx | `#DEEB52` |
| `iveco` | IVECO | `#1554FF` |
| `jabber` | Jabber | `#CC0000` |
| `jaeger` | Jaeger | `#66CFE3` |
| `jameson` | Jameson | `#004027` |
| `jamstack` | Jamstack | `#F0047F` |
| `japan-airlines` | Japan Airlines | `#C00000` |
| `jasmine` | Jasmine | `#8A4182` |
| `java` | Java | none |
| `javascript` | JavaScript | `#F7DF1E` |
| `jbl` | JBL | `#FF3300` |
| `jcb` | JCB | `#0B4EA2` |
| `jdoodle` | JDoodle | `#FD5200` |
| `jeep` | Jeep | `#000000` |
| `jekyll` | Jekyll | `#CC0000` |
| `jellyfin` | Jellyfin | `#00A4DC` |
| `jenkins` | Jenkins | `#D24939` |
| `jest` | Jest | `#C21325` |
| `jet` | JET | `#FBBA00` |
| `jetblue` | JetBlue | `#001E59` |
| `jetbrains` | JetBrains | `#000000` |
| `jetpack-compose` | Jetpack Compose | `#4285F4` |
| `jfrog` | JFrog | `#40BE46` |
| `jfrog-pipelines` | JFrog Pipelines | `#40BE46` |
| `jhipster` | JHipster | `#3E8ACC` |
| `jinja` | Jinja | `#7E0C1B` |
| `jio` | Jio | `#0A2885` |
| `jira` | Jira | `#0052CC` |
| `jira-software` | Jira Software | `#0052CC` |
| `jitpack` | JitPack | `#000000` |
| `jitsi` | Jitsi | `#97979A` |
| `john-deere` | John Deere | `#367C2B` |
| `joomla` | Joomla | `#5091CD` |
| `joplin` | Joplin | `#1071D3` |
| `jordan` | Jordan | `#000000` |
| `jouav` | JOUAV | `#E1B133` |
| `jovian` | Jovian | `#0D61FF` |
| `jpeg` | JPEG | `#8A8A8A` |
| `jquery` | jQuery | `#0769AD` |
| `jr-group` | JR Group | `#44AF35` |
| `jsdelivr` | jsDelivr | `#E84D3D` |
| `jsfiddle` | JSFiddle | `#0084FF` |
| `json` | JSON | `#000000` |
| `json-web-tokens` | JSON Web Tokens | `#000000` |
| `jsr` | JSR | `#F7DF1E` |
| `jss` | JSS | `#F7DF1E` |
| `juce` | JUCE | `#8DC63F` |
| `juejin` | Juejin | `#007FFF` |
| `juke` | JUKE | `#6CD74A` |
| `julia` | Julia | `#9558B2` |
| `juniper-networks` | Juniper Networks | `#84B135` |
| `junit5` | JUnit5 | `#25A162` |
| `jupyter` | Jupyter | `#F37626` |
| `just` | Just | `#000000` |
| `just-eat` | Just Eat | `#FF8000` |
| `justgiving` | JustGiving | `#AD29B6` |
| `k3s` | K3s | `#FFC61C` |
| `k6` | k6 | `#7D64FF` |
| `kaggle` | Kaggle | `#20BEFF` |
| `kagi` | Kagi | `#FFB319` |
| `kahoot` | Kahoot! | `#46178F` |
| `kaios` | KaiOS | `#6F02B5` |
| `kakao` | Kakao | `#FFCD00` |
| `kakaotalk` | KakaoTalk | `#FFCD00` |
| `kali-linux` | Kali Linux | `#557C94` |
| `kamailio` | Kamailio | `#506365` |
| `kando` | Kando | `#EACFCF` |
| `kaniko` | Kaniko | `#FFA600` |
| `karakeep` | Karakeep | `#000000` |
| `karlsruher-verkehrsverbund` | Karlsruher Verkehrsverbund | `#9B2321` |
| `kasa-smart` | Kasa Smart | `#4ACBD6` |
| `kashflow` | KashFlow | `#E5426E` |
| `kaspersky` | Kaspersky | `#006D5C` |
| `katana` | Katana | `#000000` |
| `kaufland` | Kaufland | `#E10915` |
| `kde` | KDE | `#1D99F3` |
| `kde-neon` | KDE neon | `#3DC08D` |
| `kde-plasma` | KDE Plasma | `#1D99F3` |
| `kdenlive` | Kdenlive | `#527EB2` |
| `kedro` | Kedro | `#FFC900` |
| `keenetic` | Keenetic | `#009EE2` |
| `keep-a-changelog` | Keep a Changelog | `#E05735` |
| `keepassxc` | KeePassXC | `#6CAC4D` |
| `keeper` | Keeper | `#FFC700` |
| `keeweb` | KeeWeb | `#528BFF` |
| `kenmei` | Kenmei | `#545C64` |
| `kentico` | Kentico | `#F05A22` |
| `keploy` | Keploy | `#FF914D` |
| `keras` | Keras | `#D00000` |
| `keybase` | Keybase | `#33A0FF` |
| `keycdn` | KeyCDN | `#047AED` |
| `keycloak` | Keycloak | `#4D4D4D` |
| `keystone` | Keystone | `#166BFF` |
| `kfc` | KFC | `#F40027` |
| `khan-academy` | Khan Academy | `#14BF96` |
| `khronos-group` | Khronos Group | `#CC3333` |
| `kia` | Kia | `#05141F` |
| `kibana` | Kibana | `#005571` |
| `kicad` | KiCad | `#314CB0` |
| `kick` | Kick | `#53FC19` |
| `kickstarter` | Kickstarter | `#05CE78` |
| `kik` | Kik | `#82BC23` |
| `kimi` | Kimi | `#000000` |
| `kingston-technology` | Kingston Technology | `#000000` |
| `kinopoisk` | Kinopoisk | `#FF5500` |
| `kinsta` | Kinsta | `#5333ED` |
| `kirby` | Kirby | `#000000` |
| `kit` | Kit | `#000000` |
| `kitsu` | Kitsu | `#FD755C` |
| `kitty` | kitty | `#000000` |
| `kiwix` | Kiwix | `#000000` |
| `klarna` | Klarna | `#FFB3C7` |
| `kleinanzeigen` | Kleinanzeigen | `#1D4B00` |
| `klm` | KLM | `#00A1DE` |
| `klook` | Klook | `#FF5722` |
| `knative` | Knative | `#0865AD` |
| `knex-js` | Knex.js | `#D26B38` |
| `knime` | KNIME | `#FDD800` |
| `knip` | Knip | `#F56E0F` |
| `knowledgebase` | KnowledgeBase | `#9146FF` |
| `known` | Known | `#333333` |
| `ko-fi` | Ko-fi | `#FF6433` |
| `koa` | Koa | `#33333D` |
| `koc` | Koc | `#F9423A` |
| `kodak` | Kodak | `#ED0000` |
| `kodi` | Kodi | `#17B2E7` |
| `kodular` | Kodular | `#4527A0` |
| `koenigsegg` | Koenigsegg | `#000000` |
| `kofax` | Kofax | `#00558C` |
| `komoot` | Komoot | `#6AA127` |
| `konami` | Konami | `#B60014` |
| `kong` | Kong | `#003459` |
| `kongregate` | Kongregate | `#F04438` |
| `konva` | Konva | `#0D83CD` |
| `koreader` | KOReader | `#00A89C` |
| `kotlin` | Kotlin | `#7F52FF` |
| `koyeb` | Koyeb | `#121212` |
| `kred` | Kred | `#72BE50` |
| `krita` | Krita | `#3BABFF` |
| `ktm` | KTM | `#FF6600` |
| `ktor` | Ktor | `#087CFA` |
| `kuaishou` | Kuaishou | `#FF4906` |
| `kubernetes` | Kubernetes | `#326CE5` |
| `kubespray` | Kubespray | `#3D647F` |
| `kubuntu` | Kubuntu | `#0079C1` |
| `kucoin` | KuCoin | `#01BC8D` |
| `kueski` | Kueski | `#0075FF` |
| `kuma` | Kuma | `#290B53` |
| `kununu` | Kununu | `#FFC62E` |
| `kuula` | Kuula | `#4092B4` |
| `kx` | KX | `#101820` |
| `kyocera` | Kyocera | `#DF0522` |
| `l-equipe` | L'Équipe | `#E42829` |
| `labex` | LabEx | `#2E7EEE` |
| `labview` | LabVIEW | `#FFDB00` |
| `lada` | LADA | `#ED6B21` |
| `lamborghini` | Lamborghini | `#B6A272` |
| `langchain` | LangChain | `#7FC8FF` |
| `langchain-corporate` | LangChain Corporate | `#7FC8FF` |
| `langflow` | Langflow | `#000000` |
| `langgraph` | LangGraph | `#7FC8FF` |
| `languagetool` | LanguageTool | `#45A1FC` |
| `lapce` | Lapce | `#3B82F6` |
| `laragon` | Laragon | `#0E83CD` |
| `laravel` | Laravel | `#FF2D20` |
| `laravel-horizon` | Laravel Horizon | `#405263` |
| `laravel-nova` | Laravel Nova | `#252D37` |
| `last-fm` | Last.fm | `#D51007` |
| `lastpass` | LastPass | `#D32D27` |
| `latex` | LaTeX | `#008080` |
| `launchpad` | Launchpad | `#E95420` |
| `lazarus` | Lazarus | `#000000` |
| `lazyvim` | LazyVim | `#2E7DE9` |
| `lbry` | LBRY | `#2F9176` |
| `leader-price` | Leader Price | `#E50005` |
| `leaflet` | Leaflet | `#199900` |
| `league-of-legends` | League of Legends | `#C28F2C` |
| `leanpub` | Leanpub | `#262425` |
| `leetcode` | LeetCode | `#FFA116` |
| `lefthook` | Lefthook | `#FF1E1E` |
| `legacy-games` | Legacy Games | `#144B9E` |
| `leica` | Leica | `#E20612` |
| `lemmy` | Lemmy | `#000000` |
| `lemon-squeezy` | Lemon Squeezy | `#FFC233` |
| `lenovo` | Lenovo | `#E2231A` |
| `lens` | Lens | `#3D90CE` |
| `leptos` | Leptos | `#EF3939` |
| `lerna` | Lerna | `#C084FC` |
| `leroy-merlin` | Leroy Merlin | `#78BE20` |
| `les-libraires` | Les libraires | `#CF4A0C` |
| `less` | Less | `#1D365D` |
| `let-s-encrypt` | Let's Encrypt | `#003A70` |
| `letterboxd` | Letterboxd | `#202830` |
| `levels-fyi` | levels.fyi | `#788B95` |
| `lg` | LG | `#A50034` |
| `li-ning` | Li-Ning | `#C5242C` |
| `libera-chat` | Libera.Chat | `#FF55DD` |
| `liberapay` | Liberapay | `#F6C915` |
| `libraries-io` | Libraries.io | `#337AB7` |
| `librarything` | LibraryThing | `#251A15` |
| `libreoffice` | LibreOffice | `#18A303` |
| `libreoffice-base` | LibreOffice Base | `#7324A9` |
| `libreoffice-calc` | LibreOffice Calc | `#007C3C` |
| `libreoffice-draw` | LibreOffice Draw | `#CB6D30` |
| `libreoffice-impress` | LibreOffice Impress | `#D0120D` |
| `libreoffice-math` | LibreOffice Math | `#C10018` |
| `libreoffice-writer` | LibreOffice Writer | `#083FA6` |
| `libretranslate` | LibreTranslate | `#1565C0` |
| `libretube` | LibreTube | `#FF9699` |
| `librewolf` | LibreWolf | `#00ACFF` |
| `libuv` | libuv | `#403C3D` |
| `lichess` | Lichess | `#000000` |
| `lidl` | Lidl | `#0050AA` |
| `lifx` | LIFX | `#000000` |
| `lightburn` | LightBurn | `#57182D` |
| `lighthouse` | Lighthouse | `#F44B21` |
| `lightning` | Lightning | `#792EE5` |
| `limesurvey` | LimeSurvey | `#14AE5C` |
| `line` | LINE | `#00C300` |
| `lineageos` | LineageOS | `#167C80` |
| `linear` | Linear | `#5E6AD2` |
| `linkedin` | LinkedIn | none |
| `linkerd` | Linkerd | `#2BEDA7` |
| `linkfire` | Linkfire | `#FF3850` |
| `linksys` | Linksys | `#000000` |
| `linktree` | Linktree | `#43E55E` |
| `linkvertise` | Linkvertise | `#FF8114` |
| `linphone` | Linphone | `#FF5E00` |
| `lintcode` | LintCode | `#13B4FF` |
| `linux` | Linux | `#FCC624` |
| `linux-containers` | Linux Containers | `#333333` |
| `linux-foundation` | Linux Foundation | `#003778` |
| `linux-mint` | Linux Mint | `#86BE43` |
| `linux-professional-institute` | Linux Professional Institute | `#FDC300` |
| `linuxserver` | LinuxServer | `#DA3B8A` |
| `lion-air` | Lion Air | `#ED3237` |
| `liquibase` | Liquibase | `#2962FF` |
| `listenhub` | ListenHub | `#000000` |
| `listmonk` | listmonk | `#0055D4` |
| `lit` | Lit | `#324FFF` |
| `litecoin` | Litecoin | `#A6A9AA` |
| `literal` | Literal | `#000000` |
| `litiengine` | LITIENGINE | `#00A5BC` |
| `livechat` | LiveChat | `#FF5100` |
| `livejournal` | LiveJournal | `#00B0EA` |
| `livekit` | LiveKit | `#FFFFFF` |
| `livewire` | Livewire | `#4E56A6` |
| `llvm` | LLVM | `#262D3A` |
| `lm-studio` | LM Studio | `#000000` |
| `lmms` | LMMS | `#10B146` |
| `lobsters` | Lobsters | `#AC130D` |
| `local` | Local | `#51BB7B` |
| `localsend` | LocalSend | `#008080` |
| `localxpose` | LocalXpose | `#6023C0` |
| `locust` | Locust | `#B8EE4B` |
| `lodash` | Lodash | `#3492FF` |
| `logmein` | LogMeIn | `#45B6F2` |
| `logseq` | Logseq | `#85C8C8` |
| `logstash` | Logstash | `#005571` |
| `longhorn` | Longhorn | `#5F224B` |
| `looker` | Looker | `#4285F4` |
| `loom` | Loom | `#625DF5` |
| `loop` | Loop | `#F29400` |
| `loopback` | LoopBack | `#3F5DFF` |
| `loops` | Loops | `#FC5200` |
| `loot-crate` | Loot Crate | `#1E1E1E` |
| `lospec` | Lospec | `#EAEAEA` |
| `lot-polish-airlines` | LOT Polish Airlines | `#11397E` |
| `lottiefiles` | LottieFiles | `#00DDB3` |
| `ltspice` | LTspice | `#900028` |
| `lua` | Lua | `#000080` |
| `luanti` | Luanti | `#53AC56` |
| `luau` | Luau | `#00A2FF` |
| `lubuntu` | Lubuntu | `#0068C8` |
| `lucia` | Lucia | `#5F57FF` |
| `lucid` | Lucid | `#282C33` |
| `lucide` | Lucide | `#F56565` |
| `ludwig` | Ludwig | `#FFFFFF` |
| `lufthansa` | Lufthansa | `#05164D` |
| `lumen` | Lumen | `#E74430` |
| `lunacy` | Lunacy | `#179DE3` |
| `luogu` | Luogu | `#5B9BD5` |
| `lutris` | Lutris | `#FF9900` |
| `lvgl` | LVGL | `#343839` |
| `lydia` | Lydia | `#0180FF` |
| `lyft` | Lyft | `#FF00BF` |
| `m5stack` | M5Stack | `#0077C8` |
| `maas` | MAAS | `#E95420` |
| `macos` | macOS | `#000000` |
| `macpaw` | MacPaw | `#000000` |
| `macports` | MacPorts | `#1E79E9` |
| `macy-s` | Macy's | `#E21A2C` |
| `magasins-u` | Magasins U | `#E71B34` |
| `magic` | Magic | `#6851FF` |
| `magisk` | Magisk | `#00AF9C` |
| `mahindra` | Mahindra | `#DD052B` |
| `mail-com` | mail.com | `#004788` |
| `mail-ru` | Mail.Ru | `#005FF9` |
| `mailbox` | mailbox | `#ABE659` |
| `mailchimp` | MailChimp | `#FFE01B` |
| `mailgun` | Mailgun | `#F06B66` |
| `mailtrap` | Mailtrap | `#22D172` |
| `mainwp` | MainWP | `#7FB100` |
| `major-league-hacking` | Major League Hacking | `#265A8F` |
| `make` | Make | `#6D00CC` |
| `makerbot` | MakerBot | `#FF1E0D` |
| `malt` | Malt | `#FC5757` |
| `malwarebytes` | Malwarebytes | `#0D3ECC` |
| `mamba-ui` | Mamba UI | `#6D28D9` |
| `mamp` | MAMP | `#02749C` |
| `man` | MAN | `#E40045` |
| `manageiq` | ManageIQ | `#EF2929` |
| `mangacollec` | Mangacollec | `#DA1F05` |
| `mangaupdates` | MangaUpdates | `#FF8C15` |
| `manjaro` | Manjaro | `#35BFA4` |
| `mantine` | Mantine | `#339AF0` |
| `mapbox` | Mapbox | `#000000` |
| `mapillary` | Mapillary | `#00AF66` |
| `maplibre` | MapLibre | `#396CB2` |
| `maptiler` | MapTiler | `#323357` |
| `mariadb` | MariaDB | `#003545` |
| `mariadb-foundation` | MariaDB Foundation | `#1F305F` |
| `markdown` | Markdown | `#000000` |
| `marko` | Marko | `#CC0067` |
| `marriott` | Marriott | `#A70023` |
| `marvelapp` | MarvelApp | `#1FB6FF` |
| `maserati` | Maserati | `#0C2340` |
| `mastercard` | MasterCard | `#EB001B` |
| `mastercomfig` | mastercomfig | `#009688` |
| `mastodon` | Mastodon | `#6364FF` |
| `material-design` | Material Design | `#6750A4` |
| `material-design-icons` | Material Design Icons | `#2196F3` |
| `material-for-mkdocs` | Material for MkDocs | `#526CFE` |
| `matillion` | Matillion | `#19E57F` |
| `matomo` | Matomo | `#3152A0` |
| `matrix` | Matrix | `#000000` |
| `matter-js` | Matter.js | `#4B5562` |
| `mattermost` | Mattermost | `#0058CC` |
| `matternet` | Matternet | `#261C29` |
| `mautic` | Mautic | `#4E5E9E` |
| `max` | Max | `#525252` |
| `max-planck-gesellschaft` | Max-Planck-Gesellschaft | `#006C66` |
| `maytag` | Maytag | `#002E5F` |
| `mazda` | Mazda | `#101010` |
| `maze` | Maze | `#000000` |
| `mcafee` | McAfee | `#C01818` |
| `mcdonald-s` | McDonald's | `#FBC817` |
| `mclaren` | McLaren | `#FF0000` |
| `mdblist` | MDBList | `#4284CA` |
| `mdbook` | mdBook | `#000000` |
| `mdn-web-docs` | MDN Web Docs | `#000000` |
| `mdx` | MDX | `#1B1F24` |
| `mealie` | Mealie | `#E58325` |
| `mediafire` | MediaFire | `#1299F3` |
| `mediamarkt` | MediaMarkt | `#DF0000` |
| `mediapipe` | MediaPipe | `#0097A7` |
| `mediatek` | MediaTek | `#EC9430` |
| `medibang-paint` | MediBang Paint | `#00DBDE` |
| `medium` | Medium | `#000000` |
| `medusa` | Medusa | `#000000` |
| `meetup` | Meetup | `#ED1C40` |
| `mega` | MEGA | `#D9272E` |
| `meilisearch` | Meilisearch | `#FF5CAA` |
| `meituan` | Meituan | `#FFD100` |
| `meizu` | Meizu | `#FF4132` |
| `mendeley` | Mendeley | `#9D1620` |
| `mentorcruise` | MentorCruise | `#172E59` |
| `mercado-pago` | Mercado Pago | `#00B1EA` |
| `merck` | Merck | `#007A73` |
| `mercurial` | Mercurial | `#999999` |
| `mermaid` | Mermaid | `#FF3670` |
| `messenger` | Messenger | `#0866FF` |
| `meta` | Meta | `#0467DF` |
| `meta-ai` | Meta AI | `#9844FF` |
| `metabase` | Metabase | `#509EE3` |
| `metacritic` | Metacritic | `#000000` |
| `metafilter` | MetaFilter | `#065A8F` |
| `metager` | MetaGer | `#F47216` |
| `metasploit` | Metasploit | `#2596CD` |
| `meteor` | Meteor | `#DE4F4F` |
| `metro` | Metro | `#EF4242` |
| `metro-de-la-ciudad-de-mexico` | Metro de la Ciudad de México | `#F77E1C` |
| `metro-de-madrid` | Metro de Madrid | `#255E9C` |
| `metro-de-paris` | Métro de Paris | `#003E95` |
| `mewe` | MeWe | `#17377F` |
| `mezmo` | Mezmo | `#E9FF92` |
| `mg` | MG | `#FF0000` |
| `micro-bit` | micro:bit | `#00ED00` |
| `micro-blog` | Micro.blog | `#FF8800` |
| `micro-editor` | Micro Editor | `#2E3192` |
| `micropython` | MicroPython | `#2B2728` |
| `microsoft` | Microsoft | none |
| `microsoft-azure` | Microsoft Azure | none |
| `microsoft-excel` | Microsoft Excel | none |
| `microsoft-fabric` | Microsoft Fabric | none |
| `microsoft-sql-server` | Microsoft SQL Server | none |
| `microsoft-teams` | Microsoft Teams | none |
| `microstation` | Microstation | `#62BB47` |
| `microstrategy` | MicroStrategy | `#D9232E` |
| `midi` | MIDI | `#000000` |
| `migadu` | Migadu | `#0043CE` |
| `mihon` | Mihon | `#0058A0` |
| `mihoyo` | miHoYo | `#4EA4DD` |
| `mikrotik` | MikroTik | `#293239` |
| `milanote` | Milanote | `#31303A` |
| `milvus` | Milvus | `#00A1EA` |
| `minds` | Minds | `#FED12F` |
| `mingw-w64` | MinGW-w64 | `#000000` |
| `mini` | Mini | `#000000` |
| `minimax` | MiniMax | `#E73562` |
| `minio` | MinIO | `#C72E49` |
| `mintlify` | Mintlify | `#18E299` |
| `minutemailer` | Minutemailer | `#30B980` |
| `miraheze` | Miraheze | `#FFFC00` |
| `miro` | Miro | `#050038` |
| `misskey` | Misskey | `#A1CA03` |
| `mistral-ai` | Mistral AI | `#FA520F` |
| `mitsubishi` | Mitsubishi | `#E60012` |
| `mix` | Mix | `#FF8126` |
| `mixcloud` | Mixcloud | `#5000FF` |
| `mixpanel` | Mixpanel | `#7856FF` |
| `mlb` | MLB | `#041E42` |
| `mlflow` | MLflow | `#0194E2` |
| `mobx` | MobX | `#FF9955` |
| `mobx-state-tree` | MobX-State-Tree | `#FF7102` |
| `mocha` | Mocha | `#8D6748` |
| `mock-service-worker` | Mock Service Worker | `#FF6A33` |
| `modal` | Modal | `#7FEE64` |
| `model-context-protocol` | Model Context Protocol | `#000000` |
| `modelscope` | ModelScope | `#624AFF` |
| `modin` | Modin | `#001729` |
| `modrinth` | Modrinth | `#00AF5C` |
| `modx` | MODX | `#102C53` |
| `mojeek` | Mojeek | `#7AB93C` |
| `moleculer` | Moleculer | `#3CAFCE` |
| `momenteo` | Momenteo | `#5A6AB1` |
| `monero` | Monero | `#FF6600` |
| `moneygram` | MoneyGram | `#DA291C` |
| `mongodb` | MongoDB | `#47A248` |
| `mongoose` | Mongoose | `#880000` |
| `mongoosedotws` | Mongoose | `#F04D35` |
| `monica` | Monica | `#2C2B29` |
| `monkey-tie` | monkey tie | `#1A52C2` |
| `monkeytype` | Monkeytype | `#E2B714` |
| `monogame` | MonoGame | `#E73C00` |
| `monoprix` | Monoprix | `#FB1911` |
| `monster` | Monster | `#6D4C9F` |
| `monzo` | Monzo | `#14233C` |
| `moo` | Moo | `#00945E` |
| `moodle` | Moodle | `#F98012` |
| `moonrepo` | Moonrepo | `#6F53F3` |
| `moonshot-ai` | Moonshot AI | `#000000` |
| `moq` | Moq | `#F4BE00` |
| `moqups` | Moqups | `#006BE5` |
| `morrisons` | Morrisons | `#007531` |
| `moscow-metro` | Moscow Metro | `#D9232E` |
| `motorola` | Motorola | `#E1140A` |
| `movistar` | Movistar | `#019DF4` |
| `mozilla` | Mozilla | `#161616` |
| `mpv` | mpv | `#691F69` |
| `mqtt` | MQTT | `#660066` |
| `msi` | MSI | `#FF0000` |
| `msi-business` | MSI Business | `#9A8555` |
| `mta` | MTA | `#0039A6` |
| `mtr` | MTR | `#AC2E45` |
| `mubi` | MUBI | `#000000` |
| `mui` | MUI | `#007FFF` |
| `muller` | Müller | `#F46519` |
| `mullvad` | Mullvad | `#294D73` |
| `multisim` | Multisim | `#57B685` |
| `mumble` | Mumble | `#000000` |
| `muo` | MUO | `#C60D0D` |
| `mural` | Mural | `#FF4B4B` |
| `musicbrainz` | MusicBrainz | `#BA478F` |
| `mx-linux` | MX Linux | `#000000` |
| `myanimelist` | MyAnimeList | `#2E51A2` |
| `myget` | MyGet | `#0C79CE` |
| `myob` | MYOB | `#7B14EF` |
| `myshows` | MyShows | `#CC0000` |
| `myspace` | Myspace | `#030303` |
| `mysql` | MySQL | `#4479A1` |
| `n26` | N26 | `#48AC98` |
| `n8n` | n8n | `#FF91AC` |
| `namebase` | Namebase | `#0068FF` |
| `namecheap` | Namecheap | `#DE3723` |
| `namemc` | NameMC | `#12161A` |
| `namesilo` | NameSilo | `#031B4E` |
| `namu-wiki` | Namu Wiki | `#008275` |
| `nano` | Nano | `#209CE9` |
| `nano-stores` | Nano Stores | `#000000` |
| `napster` | Napster | `#2259FF` |
| `nasa` | NASA | `#E03C31` |
| `national-grid` | National Grid | `#00148C` |
| `national-rail` | National Rail | `#003366` |
| `nativescript` | NativeScript | `#65ADF1` |
| `nats-io` | NATS.io | `#27AAE1` |
| `naver` | Naver | `#03C75A` |
| `nba` | NBA | `#253B73` |
| `nbb` | NBB | `#FF7100` |
| `nbc` | NBC | `#222222` |
| `ndi` | NDI | `#000000` |
| `ndr` | NDR | `#0C1754` |
| `near` | NEAR | `#000000` |
| `nebula` | Nebula | `#2CADFE` |
| `nec` | NEC | `#1414A0` |
| `nederlandse-spoorwegen` | Nederlandse Spoorwegen | `#003082` |
| `neo4j` | Neo4j | `#4581C3` |
| `neon` | Neon | `#34D59A` |
| `neovim` | Neovim | `#57A143` |
| `neptune` | Neptune | `#5B69C2` |
| `nestjs` | NestJS | `#E0234E` |
| `netapp` | NetApp | `#0067C5` |
| `netbsd` | NetBSD | `#FF6600` |
| `netcup` | netcup | `#056473` |
| `netdata` | Netdata | `#00AB44` |
| `netease-cloud-music` | NetEase Cloud Music | `#D43C33` |
| `netflix` | Netflix | `#E50914` |
| `netgear` | NETGEAR | `#2C262D` |
| `netim` | Netim | `#FE8427` |
| `netlify` | Netlify | `#000000` |
| `nette` | Nette | `#3484D2` |
| `netto` | Netto | `#FFE500` |
| `neutralinojs` | Neutralinojs | `#F89901` |
| `new-api` | New API | `#A39AE6` |
| `new-balance` | New Balance | `#CF0A2C` |
| `new-japan-pro-wrestling` | New Japan Pro-Wrestling | `#FF160B` |
| `new-relic` | New Relic | `#1CE783` |
| `new-york-times` | New York Times | `#000000` |
| `newegg` | Newegg | `#E05E00` |
| `newgrounds` | Newgrounds | `#FDA238` |
| `newpipe` | NewPipe | `#CD201F` |
| `nexon` | NEXON | `#000000` |
| `next-js` | Next.js | `#000000` |
| `nextbike` | nextbike | `#0046D7` |
| `nextbillion-ai` | NextBillion.ai | `#8D5A9E` |
| `nextcloud` | Nextcloud | `#0082C9` |
| `nextdns` | NextDNS | `#007BFF` |
| `nextdoor` | Nextdoor | `#8ED500` |
| `nextflow` | Nextflow | `#0DC09D` |
| `nextra` | Nextra | `#000000` |
| `nf-core` | nf-core | `#24B064` |
| `nfc` | NFC | `#002E5F` |
| `nginx` | NGINX | `#009639` |
| `nginx-proxy-manager` | Nginx Proxy Manager | `#F15833` |
| `ngrok` | ngrok | `#1F1E37` |
| `ngrx` | NgRx | `#BA2BD2` |
| `nhl` | NHL | `#000000` |
| `nhost` | Nhost | `#0052CD` |
| `nicehash` | NiceHash | `#FBC342` |
| `niconico` | niconico | `#231815` |
| `nike` | Nike | `#111111` |
| `nikon` | Nikon | `#FFE100` |
| `nim` | Nim | `#FFE953` |
| `nine-9designs` | 99designs | `#FE5F50` |
| `nine-gag` | 9GAG | `#000000` |
| `niri` | niri | `#D55C44` |
| `nissan` | Nissan | `#C3002F` |
| `nixos` | NixOS | `#5277C3` |
| `nobara-linux` | Nobara Linux | `#000000` |
| `node-js` | Node.js | `#5FA04E` |
| `node-red` | Node-RED | `#8F0000` |
| `nodebb` | NodeBB | `#1E5EBC` |
| `nodegui` | NodeGui | `#000000` |
| `nodemon` | Nodemon | `#76D04B` |
| `nokia` | Nokia | `#005AFF` |
| `nomad` | Nomad | `#00CA8E` |
| `norco` | Norco | `#00FF00` |
| `nordic-semiconductor` | Nordic Semiconductor | `#00A9CE` |
| `nordvpn` | NordVPN | `#4687FF` |
| `normalize-css` | Normalize.css | `#E3695F` |
| `norton` | Norton | `#FFE01A` |
| `norwegian` | Norwegian | `#D81939` |
| `note` | Note | `#000000` |
| `notebooklm` | NotebookLM | `#000000` |
| `notepad-plus-plus` | Notepad++ | `#90E59A` |
| `notesnook` | Notesnook | `#000000` |
| `notion` | Notion | `#000000` |
| `notist` | Notist | `#333333` |
| `noun-project` | Noun Project | `#000000` |
| `novu` | Novu | `#000000` |
| `now` | NOW | `#001211` |
| `npm` | npm | `#CB3837` |
| `nrwl` | Nrwl | `#96D7E8` |
| `nsis` | NSIS | `#01B0F0` |
| `ntfy` | ntfy | `#317F6F` |
| `nubank` | Nubank | `#820AD1` |
| `nucleo` | Nucleo | `#252B2D` |
| `nuget` | NuGet | `#004880` |
| `nuke` | Nuke | `#000000` |
| `numba` | Numba | `#00A3E0` |
| `numpy` | NumPy | `#013243` |
| `nunjucks` | Nunjucks | `#1C4913` |
| `nushell` | Nushell | `#4E9A06` |
| `nutanix` | Nutanix | `#024DA1` |
| `nuxt` | Nuxt | `#00DC82` |
| `nvidia` | NVIDIA | `#76B900` |
| `nvm` | nvm | `#F4DD4B` |
| `nx` | Nx | `#0C0C0D` |
| `nxp` | NXP | `#000000` |
| `nzxt` | NZXT | `#000000` |
| `o-reilly` | O'Reilly | `#D3002D` |
| `o2` | O2 | `#0050FF` |
| `obb` | ÖBB | `#E40327` |
| `obs-studio` | OBS Studio | `#302E31` |
| `observable` | Observable | `#353E58` |
| `obsidian` | Obsidian | `#7C3AED` |
| `obtainium` | Obtainium | `#D2BCFD` |
| `ocaml` | OCaml | `#EC6813` |
| `oceanbase` | OceanBase | `#0181FD` |
| `oclc` | OCLC | `#007DBA` |
| `oclif` | oclif | `#000000` |
| `octane-render` | Octane Render | `#000000` |
| `octave` | Octave | `#0790C0` |
| `october-cms` | October CMS | `#DB6A26` |
| `octoprint` | OctoPrint | `#13C100` |
| `octopus-deploy` | Octopus Deploy | `#2F93E0` |
| `oculus` | Oculus | `#1C1E20` |
| `odido` | Odido | `#2C72FF` |
| `odin` | Odin | `#3882D2` |
| `odnoklassniki` | Odnoklassniki | `#EE8208` |
| `odoo` | Odoo | `#714B67` |
| `odysee` | Odysee | `#EF1970` |
| `oh-dear` | Oh Dear | `#FF3900` |
| `okcupid` | okcupid | `#0500BE` |
| `okta` | Okta | `#007DC1` |
| `okx` | OKX | `#000000` |
| `ollama` | Ollama | `#000000` |
| `omada-cloud` | Omada Cloud | `#10C1D0` |
| `omarchy` | Omarchy | `#9ECE6A` |
| `one-001tracklists` | 1001Tracklists | `#40AEF0` |
| `one-1-1-1` | 1.1.1.1 | `#221E68` |
| `one-and-1` | 1&1 | `#003D8F` |
| `one-panel` | 1Panel | `#0854C1` |
| `one-password` | 1Password | `#145FE4` |
| `oneplus` | OnePlus | `#F5010C` |
| `onestream` | OneStream | `#000000` |
| `onlyfans` | OnlyFans | `#00AFF0` |
| `onlyoffice` | ONLYOFFICE | `#444444` |
| `onnx` | ONNX | `#005CED` |
| `onstar` | OnStar | `#003D7D` |
| `oomol` | OOMOL | `#0D1117` |
| `opel` | Opel | `#F7FF14` |
| `open-access` | Open Access | `#F68212` |
| `open-badges` | Open Badges | `#073B5A` |
| `open-bug-bounty` | Open Bug Bounty | `#F67909` |
| `open-collective` | Open Collective | `#7FADF2` |
| `open-containers-initiative` | Open Containers Initiative | `#262261` |
| `open-source-hardware` | Open Source Hardware | `#0099B0` |
| `open-source-initiative` | Open Source Initiative | `#3DA639` |
| `open3d` | Open3D | `#000000` |
| `openai` | OpenAI | none |
| `openai-gym` | OpenAI Gym | `#0081A5` |
| `openapi-initiative` | OpenAPI Initiative | `#6BA539` |
| `openbao` | OpenBao | `#336D5C` |
| `openbsd` | OpenBSD | `#F2CA30` |
| `opencage` | OpenCage | `#1A8865` |
| `opencode` | OpenCode | `#000000` |
| `opencritic` | OpenCritic | `#FC3E04` |
| `opencv` | OpenCV | `#5C3EE8` |
| `openfaas` | OpenFaaS | `#3B5EE9` |
| `opengl` | OpenGL | `#5586A4` |
| `openhab` | openHAB | `#E64A19` |
| `openid` | OpenID | `#F78C40` |
| `openjdk` | OpenJDK | `#000000` |
| `openjs-foundation` | OpenJS Foundation | `#0075C9` |
| `openlayers` | Openlayers | `#1F6B75` |
| `openmediavault` | openmediavault | `#5DACDF` |
| `openmined` | OpenMined | `#ED986C` |
| `opennebula` | OpenNebula | `#0097C2` |
| `openproject` | OpenProject | `#0770B8` |
| `openrouter` | OpenRouter | `#94A3B8` |
| `openscad` | OpenSCAD | `#F9D72C` |
| `opensea` | OpenSea | `#2081E2` |
| `opensearch` | OpenSearch | `#005EB8` |
| `openssl` | OpenSSL | `#721412` |
| `openstack` | OpenStack | `#ED1944` |
| `openstreetmap` | OpenStreetMap | `#7EBC6F` |
| `opensuse` | openSUSE | `#73BA25` |
| `opentelemetry` | OpenTelemetry | `#000000` |
| `opentext` | OpenText | `#000000` |
| `opentofu` | OpenTofu | `#FFDA18` |
| `opentui` | OpenTUI | `#000000` |
| `openverse` | Openverse | `#FFE033` |
| `openvpn` | OpenVPN | `#EA7E20` |
| `openvsx` | OpenVSX | `#8B1FD6` |
| `openwrt` | OpenWrt | `#00B5E2` |
| `openzeppelin` | OpenZeppelin | `#4E5EE4` |
| `openzfs` | OpenZFS | `#2A667F` |
| `opera` | Opera | `#FF1B2D` |
| `opera-gx` | Opera GX | `#EE2950` |
| `opnsense` | OPNsense | `#E44A20` |
| `oppo` | OPPO | `#2D683D` |
| `opsgenie` | Opsgenie | `#172B4D` |
| `opslevel` | OpsLevel | `#0A53E0` |
| `optimism` | Optimism | `#FF0420` |
| `optuna` | Optuna | `#002C76` |
| `oracle` | Oracle | none |
| `oracle-database` | Oracle Database | none |
| `orange` | Orange | `#FF7900` |
| `orchard-core` | Orchard Core | `#41B670` |
| `orcid` | ORCID | `#A6CE39` |
| `org` | Org | `#77AA99` |
| `organic-maps` | Organic Maps | `#006C35` |
| `origin` | Origin | `#F56C2D` |
| `ory` | Ory | `#4F46E5` |
| `osano` | Osano | `#7764FA` |
| `osf` | OSF | `#2CB9F1` |
| `osgeo` | OSGeo | `#4CB05B` |
| `oshkosh` | Oshkosh | `#E6830F` |
| `osmand` | OsmAnd | `#FF8800` |
| `osmc` | OSMC | `#17394A` |
| `osu` | osu! | `#FF66AA` |
| `otto` | Otto | `#D4021D` |
| `outline` | Outline | `#000000` |
| `overcast` | Overcast | `#FC7E0F` |
| `overleaf` | Overleaf | `#47A141` |
| `ovh` | OVH | `#123F6D` |
| `owasp` | OWASP | `#000000` |
| `owasp-dependency-check` | OWASP Dependency-Check | `#F78D0A` |
| `owncloud` | ownCloud | `#041E42` |
| `oxc` | Oxc | `#00F7F1` |
| `oxygen` | Oxygen | `#3A209E` |
| `oyo` | OYO | `#EE2E24` |
| `p5-js` | p5.js | `#ED225D` |
| `packagist` | Packagist | `#F28D1A` |
| `packer` | Packer | `#02A8EF` |
| `packt` | Packt | `#F37143` |
| `paddle` | Paddle | `#FDDD35` |
| `paddlepaddle` | PaddlePaddle | `#0062B0` |
| `paddy-power` | Paddy Power | `#004833` |
| `padlet` | Padlet | `#FF4081` |
| `pagekit` | Pagekit | `#212121` |
| `pagerduty` | PagerDuty | `#06AC38` |
| `pagespeed-insights` | PageSpeed Insights | `#4285F4` |
| `pagseguro` | PagSeguro | `#FFC801` |
| `palantir` | Palantir | `#101113` |
| `palo-alto-networks` | Palo Alto Networks | `#F04E23` |
| `palo-alto-software` | Palo Alto Software | `#83DA77` |
| `panasonic` | Panasonic | `#0049AB` |
| `pandas` | pandas | `#150458` |
| `pandoc` | Pandoc | `#4093DA` |
| `pandora` | Pandora | `#224099` |
| `pangolin` | Pangolin | `#F36118` |
| `pantheon` | Pantheon | `#FFDC28` |
| `paperless-ngx` | Paperless-ngx | `#17541F` |
| `papers-with-code` | Papers With Code | `#21CBCE` |
| `paperspace` | Paperspace | `#000000` |
| `paradox-interactive` | Paradox Interactive | `#101010` |
| `paramount-plus` | Paramount+ | `#0064FF` |
| `parity-substrate` | Parity Substrate | `#282828` |
| `parrot-security` | Parrot Security | `#15E0ED` |
| `parse-ly` | Parse.ly | `#5BA745` |
| `passbolt` | Passbolt | `#D40101` |
| `passport` | Passport | `#34E27A` |
| `pastebin` | Pastebin | `#02456C` |
| `patreon` | Patreon | `#000000` |
| `payback` | PAYBACK | `#003EB0` |
| `paychex` | Paychex | `#004B8D` |
| `payhip` | Payhip | `#5C6AC4` |
| `payload-cms` | Payload CMS | `#000000` |
| `payoneer` | Payoneer | `#FF4800` |
| `paypal` | PayPal | `#002991` |
| `paysafe` | Paysafe | `#5A28FF` |
| `paytm` | Paytm | `#20336B` |
| `pcgamingwiki` | PCGamingWiki | `#556DB3` |
| `pdm` | PDM | `#AC75D7` |
| `pdq` | PDQ | `#231F20` |
| `peak-design` | Peak Design | `#1C1B1C` |
| `pearson` | Pearson | `#000000` |
| `peerlist` | Peerlist | `#00AA45` |
| `peertube` | PeerTube | `#F1680D` |
| `pegasus-airlines` | Pegasus Airlines | `#FDC43E` |
| `pelican` | Pelican | `#14A0C4` |
| `peloton` | Peloton | `#181A1D` |
| `penny` | Penny | `#CD1414` |
| `penpot` | Penpot | `#000000` |
| `percy` | Percy | `#9E66BF` |
| `perforce` | Perforce | `#4C00FF` |
| `perl` | Perl | `#0073A1` |
| `perplexity` | Perplexity | `#1FB8CD` |
| `persistent` | Persistent | `#FD5F07` |
| `personio` | Personio | `#000000` |
| `pets-at-home` | Pets at Home | `#00AA28` |
| `peugeot` | Peugeot | `#000000` |
| `pexels` | Pexels | `#05A081` |
| `pfsense` | pfSense | `#212121` |
| `phabricator` | Phabricator | `#4A5F88` |
| `philips-hue` | Philips Hue | `#0065D3` |
| `phoenix-framework` | Phoenix Framework | `#FD4F00` |
| `phonepe` | PhonePe | `#5F259F` |
| `phosphor-icons` | Phosphor Icons | `#3C402B` |
| `photobucket` | Photobucket | `#1C47CB` |
| `photocrowd` | Photocrowd | `#3DAD4B` |
| `photon` | Photon | `#004480` |
| `photopea` | Photopea | `#18A497` |
| `php` | PHP | `#777BB4` |
| `phpbb` | phpBB | `#009BDF` |
| `phpmyadmin` | phpMyAdmin | `#6C78AF` |
| `phpstorm` | PhpStorm | `#000000` |
| `pi` | Pi | `#000000` |
| `pi-hole` | Pi-hole | `#96060C` |
| `pi-network` | Pi Network | `#F4AF47` |
| `piaggio-group` | Piaggio Group | `#000000` |
| `piapro` | Piapro | `#E4007B` |
| `picard-surgeles` | Picard Surgelés | `#2D4999` |
| `picarto-tv` | Picarto.TV | `#1DA456` |
| `picnic` | Picnic | `#E1171E` |
| `picpay` | PicPay | `#21C25E` |
| `picrew` | Picrew | `#FFBD16` |
| `picsart` | Picsart | `#C209C1` |
| `picxy` | Picxy | `#2E3192` |
| `pimcore` | Pimcore | `#6428B4` |
| `pinboard` | Pinboard | `#0000FF` |
| `pine-script` | Pine Script | `#00B453` |
| `pingdom` | Pingdom | `#FFF000` |
| `pinia` | Pinia | `#FFD859` |
| `pino` | pino | `#687634` |
| `pinterest` | Pinterest | `#BD081C` |
| `pioneer-dj` | Pioneer DJ | `#1A1928` |
| `pipecat` | Pipecat | `#000000` |
| `piped` | Piped | `#F84330` |
| `pipx` | pipx | `#2CFFAA` |
| `pivotal-tracker` | Pivotal Tracker | `#517A9E` |
| `piwigo` | Piwigo | `#FF7700` |
| `pix` | Pix | `#77B6A8` |
| `pixabay` | Pixabay | `#191B26` |
| `pixelfed` | Pixelfed | `#6366F1` |
| `pixiv` | pixiv | `#0096FA` |
| `pixlr` | Pixlr | `#3EBBDF` |
| `pkgsrc` | pkgsrc | `#FF6600` |
| `plane` | Plane | `#121212` |
| `planet` | Planet | `#009DB1` |
| `planetscale` | PlanetScale | `#000000` |
| `plangrid` | PlanGrid | `#0085DE` |
| `platform-sh` | Platform.sh | `#1A182A` |
| `platformio` | PlatformIO | `#F5822A` |
| `platzi` | Platzi | `#98CA3F` |
| `plausible-analytics` | Plausible Analytics | `#5850EC` |
| `playcanvas` | PlayCanvas | `#E05F2C` |
| `player-fm` | Player FM | `#C8122A` |
| `player-me` | Player.me | `#C0379A` |
| `playstation` | PlayStation | `#0070D1` |
| `playstation-2` | PlayStation 2 | `#003791` |
| `playstation-3` | PlayStation 3 | `#003791` |
| `playstation-4` | PlayStation 4 | `#003791` |
| `playstation-5` | PlayStation 5 | `#003791` |
| `playstation-portable` | PlayStation Portable | `#003791` |
| `playstation-vita` | PlayStation Vita | `#003791` |
| `pleroma` | Pleroma | `#FBA457` |
| `plesk` | Plesk | `#52BBE6` |
| `plex` | Plex | `#EBAF00` |
| `plotly` | Plotly | `#7A76FF` |
| `plume` | Plume | `#7C5CDF` |
| `pluralsight` | Pluralsight | `#F15B2A` |
| `plurk` | Plurk | `#FF574D` |
| `pm2` | PM2 | `#2B037A` |
| `pnpm` | pnpm | `#F69220` |
| `pocket-casts` | Pocket Casts | `#F43E37` |
| `pocketbase` | PocketBase | `#B8DBE4` |
| `podcast-addict` | Podcast Addict | `#F4842D` |
| `podcast-index` | Podcast Index | `#F90000` |
| `podman` | Podman | `#892CA0` |
| `poe` | Poe | `#5D5CDE` |
| `poetry` | Poetry | `#60A5FA` |
| `polars` | Polars | `#0075FF` |
| `polestar` | Polestar | `#000000` |
| `polkadot` | Polkadot | `#E6007A` |
| `poly` | Poly | `#EB3C00` |
| `polygon` | Polygon | `#7B3FE4` |
| `polymer-project` | Polymer Project | `#FF4470` |
| `polywork` | Polywork | `#543DE0` |
| `pomerium` | Pomerium | `#6F43E7` |
| `pond5` | Pond5 | `#000000` |
| `pop-os` | Pop!_OS | `#48B9C7` |
| `porkbun` | Porkbun | `#EF7878` |
| `porsche` | Porsche | `#B12B28` |
| `portableapps-com` | PortableApps.com | `#818F95` |
| `portainer` | Portainer | `#13BEF9` |
| `portswigger` | PortSwigger | `#FF6633` |
| `posit` | Posit | `#447099` |
| `postcss` | PostCSS | `#DD3A0A` |
| `postgresql` | PostgreSQL | `#4169E1` |
| `posthog` | PostHog | `#000000` |
| `postiz` | Postiz | `#612BD3` |
| `postman` | Postman | `#FF6C37` |
| `postmates` | Postmates | `#FFDF18` |
| `power-bi` | Power BI | none |
| `powers` | POWERS | `#E74536` |
| `pr-co` | pr.co | `#0080FF` |
| `pre-commit` | pre-commit | `#FAB040` |
| `preact` | Preact | `#673AB8` |
| `prefect` | Prefect | `#070E10` |
| `prek` | prek | `#F54327` |
| `premid` | PreMiD | `#7289DA` |
| `premier-league` | Premier League | `#360D3A` |
| `prepbytes` | PrepBytes | `#5A87C6` |
| `prestashop` | PrestaShop | `#DF0067` |
| `presto` | Presto | `#5890FF` |
| `prettier` | Prettier | `#F7B93E` |
| `pretzel` | Pretzel | `#1BB3A4` |
| `prevention` | Prevention | `#44C1C5` |
| `prezi` | Prezi | `#3181FF` |
| `primefaces` | PrimeFaces | `#263238` |
| `primeng` | PrimeNG | `#DD0031` |
| `primereact` | PrimeReact | `#03C4E8` |
| `primevue` | PrimeVue | `#41B883` |
| `printables` | Printables | `#FA6831` |
| `prisma` | Prisma | `#2D3748` |
| `prismic` | Prismic | `#5163BA` |
| `private-division` | Private Division | `#000000` |
| `private-internet-access` | Private Internet Access | `#1E811F` |
| `pro-tools` | Pro Tools | `#7ACB10` |
| `probot` | Probot | `#00B0D8` |
| `processing-foundation` | Processing Foundation | `#006699` |
| `processon` | ProcessOn | `#067BEF` |
| `processwire` | ProcessWire | `#2480E6` |
| `product-hunt` | Product Hunt | `#DA552F` |
| `progate` | Progate | `#380953` |
| `progress` | Progress | `#5CE500` |
| `prometheus` | Prometheus | `#E6522C` |
| `pronouns-page` | Pronouns.page | `#C71585` |
| `prosemirror` | ProseMirror | `#000000` |
| `prosieben` | ProSieben | `#E6000F` |
| `proteus` | Proteus | `#1C79B3` |
| `proto-io` | Proto.io | `#34A7C1` |
| `protocols-io` | protocols.io | `#4D9FE7` |
| `proton` | Proton | `#6D4AFF` |
| `proton-calendar` | Proton Calendar | `#50B0E9` |
| `proton-drive` | Proton Drive | `#EB508D` |
| `proton-mail` | Proton Mail | `#6D4AFF` |
| `proton-vpn` | Proton VPN | `#66DEB1` |
| `protondb` | ProtonDB | `#F50057` |
| `protractor` | Protractor | `#ED163A` |
| `proxmox` | Proxmox | `#E57000` |
| `pterodactyl` | Pterodactyl | `#10539F` |
| `pubg` | PUBG | `#F4B942` |
| `publons` | Publons | `#336699` |
| `pubmed` | PubMed | `#326599` |
| `pug` | Pug | `#A86454` |
| `pulumi` | Pulumi | `#8A3391` |
| `puma` | Puma | `#242B2F` |
| `puppet` | Puppet | `#FFAE1A` |
| `puppeteer` | Puppeteer | `#40B5A4` |
| `purescript` | PureScript | `#14161A` |
| `purgecss` | PurgeCSS | `#14161A` |
| `purism` | Purism | `#2D2D2D` |
| `pushbullet` | Pushbullet | `#4AB367` |
| `pusher` | Pusher | `#300D4F` |
| `pwa` | PWA | `#5A0FC8` |
| `pycharm` | PyCharm | `#000000` |
| `pycqa` | PyCQA | `#201B44` |
| `pydantic` | Pydantic | `#E92063` |
| `pyg` | PyG | `#3C2179` |
| `pypi` | PyPI | `#3775A9` |
| `pypy` | PyPy | `#193440` |
| `pyscaffold` | PyScaffold | `#005CA0` |
| `pysyft` | PySyft | `#F1BF7A` |
| `pytest` | Pytest | `#0A9EDC` |
| `python` | Python | `#3776AB` |
| `pythonanywhere` | PythonAnywhere | `#1D9FD7` |
| `pytorch` | PyTorch | `#EE4C2C` |
| `pyup` | PyUp | `#9F55FF` |
| `qantas` | Qantas | `#E40000` |
| `qase` | Qase | `#4F46DC` |
| `qatar-airways` | Qatar Airways | `#5C0D34` |
| `qbittorrent` | qbittorrent | `#2F67BA` |
| `qdrant` | Qdrant | `#DC244C` |
| `qemu` | QEMU | `#FF6600` |
| `qgis` | QGIS | `#589632` |
| `qi` | Qi | `#000000` |
| `qiita` | Qiita | `#55C500` |
| `qiskit` | Qiskit | `#6929C4` |
| `qiwi` | QIWI | `#FF8C00` |
| `qlik` | Qlik | `#009848` |
| `qlty` | Qlty | `#66FAEC` |
| `qmk` | QMK | `#333333` |
| `qnap` | QNAP | `#0C2E82` |
| `qodo` | Qodo | `#7968FA` |
| `qq` | QQ | `#1EBAFC` |
| `qt` | Qt | `#41CD52` |
| `quad9` | Quad9 | `#DC205E` |
| `qualcomm` | Qualcomm | `#3253DC` |
| `qualtrics` | Qualtrics | `#00B4EF` |
| `qualys` | Qualys | `#ED2E26` |
| `quantcast` | Quantcast | `#000000` |
| `quantconnect` | QuantConnect | `#F98309` |
| `quarkus` | Quarkus | `#4695EB` |
| `quarto` | Quarto | `#39729E` |
| `quasar` | Quasar | `#050A14` |
| `qubes-os` | Qubes OS | `#3874D8` |
| `quest` | Quest | `#FB4F14` |
| `quickbooks` | QuickBooks | `#2CA01C` |
| `quicklook` | QuickLook | `#0078D3` |
| `quicktime` | QuickTime | `#1C69F0` |
| `quicktype` | quicktype | `#159588` |
| `quizlet` | Quizlet | `#4255FF` |
| `quora` | Quora | `#B92B27` |
| `qwant` | Qwant | `#282B2F` |
| `qwen` | QWen | `#6950EF` |
| `qwik` | Qwik | `#AC7EF4` |
| `qwiklabs` | Qwiklabs | `#F5CD0E` |
| `qzone` | Qzone | `#FECE00` |
| `r` | R | `#276DC3` |
| `r3` | R3 | `#EC1D24` |
| `rabbitmq` | RabbitMQ | `#FF6600` |
| `racket` | Racket | `#9F1D20` |
| `rad-studio` | RAD Studio | `#E62431` |
| `radar` | Radar | `#007AFF` |
| `radarr` | radarr | `#FFCB3D` |
| `radiant-earth` | Radiant Earth | `#469695` |
| `radio-france` | Radio France | `#2B00E7` |
| `radix-ui` | Radix UI | `#161618` |
| `railway` | Railway | `#0B0D0E` |
| `rainmeter` | Rainmeter | `#19519B` |
| `rainyun` | RainYun | `#DAD9D9` |
| `rakuten` | Rakuten | `#BF0000` |
| `rakuten-kobo` | Rakuten Kobo | `#BF0000` |
| `ram` | Ram | `#000000` |
| `rancher` | Rancher | `#0075A8` |
| `rapid` | Rapid | `#0055DA` |
| `rarible` | Rarible | `#FEDA03` |
| `rasa` | Rasa | `#5A17EE` |
| `raspberry-pi` | Raspberry Pi | `#A22846` |
| `ratatui` | Ratatui | `#000000` |
| `ravelry` | Ravelry | `#EE6E62` |
| `ray` | Ray | `#028CF0` |
| `raycast` | Raycast | `#FF6363` |
| `raylib` | Raylib | `#000000` |
| `razer` | Razer | `#00FF00` |
| `razorpay` | Razorpay | `#0C2451` |
| `rclone` | Rclone | `#3F79AD` |
| `react` | React | `#61DAFB` |
| `react-bootstrap` | React Bootstrap | `#41E0FD` |
| `react-hook-form` | React Hook Form | `#EC5990` |
| `react-query` | React Query | `#FF4154` |
| `react-router` | React Router | `#CA4245` |
| `react-table` | React Table | `#FF4154` |
| `reactive-resume` | Reactive Resume | `#000000` |
| `reactivex` | ReactiveX | `#B7178C` |
| `reactos` | ReactOS | `#0088CC` |
| `read-cv` | Read.cv | `#111111` |
| `read-the-docs` | Read the Docs | `#000000` |
| `readme` | ReadMe | `#018EF5` |
| `reason` | Reason | `#DD4B39` |
| `reason-studios` | Reason Studios | `#FFFFFF` |
| `recoil` | Recoil | `#3578E5` |
| `red` | Red | `#B32629` |
| `red-bull` | Red Bull | `#DB0A40` |
| `red-candle-games` | Red Candle Games | `#D23735` |
| `red-hat` | Red Hat | `#EE0000` |
| `red-hat-open-shift` | Red Hat Open Shift | `#EE0000` |
| `redash` | Redash | `#FF7964` |
| `redbubble` | Redbubble | `#E41321` |
| `reddit` | Reddit | `#FF4500` |
| `redis` | Redis | `#FF4438` |
| `redmine` | Redmine | `#B32024` |
| `redox` | Redox | `#000000` |
| `redragon` | Redragon | `#E60012` |
| `redsys` | Redsys | `#DC7C26` |
| `redux` | Redux | `#764ABC` |
| `redux-saga` | Redux-Saga | `#999999` |
| `redwoodjs` | RedwoodJS | `#BF4722` |
| `reebok` | Reebok | `#E41D1B` |
| `refine` | Refine | `#14141F` |
| `refined-github` | Refined GitHub | `#9E95B7` |
| `reflex` | Reflex | `#6E56CF` |
| `reka-ui` | Reka UI | `#16A353` |
| `relay` | Relay | `#F26B00` |
| `reliance-industries-limited` | Reliance Industries Limited | `#D1AB66` |
| `remark` | remark | `#000000` |
| `remedy-entertainment` | Remedy Entertainment | `#D6001C` |
| `remix` | Remix | `#000000` |
| `remove-bg` | remove.bg | `#54616C` |
| `ren-py` | Ren'Py | `#FF7F7F` |
| `renault` | Renault | `#FFCC33` |
| `render` | Render | `#000000` |
| `renovate` | Renovate | `#308BE3` |
| `renren` | Renren | `#217DC6` |
| `replicate` | Replicate | `#000000` |
| `replit` | Replit | `#F26207` |
| `republic-of-gamers` | Republic of Gamers | `#FF0029` |
| `rescript` | ReScript | `#E6484F` |
| `rescuetime` | RescueTime | `#161A3B` |
| `researchgate` | ResearchGate | `#00CCBB` |
| `resend` | Resend | `#000000` |
| `resharper` | ReSharper | `#000000` |
| `resurrection-remix-os` | Resurrection Remix OS | `#000000` |
| `retool` | Retool | `#3D3D3D` |
| `retro-achievements` | Retro Achievements | `#1065DF` |
| `retroarch` | RetroArch | `#000000` |
| `retropie` | RetroPie | `#CC0000` |
| `revanced` | ReVanced | `#9ED5FF` |
| `reveal-js` | reveal.js | `#F2E142` |
| `revenuecat` | RevenueCat | `#F2545B` |
| `reverbnation` | ReverbNation | `#E43526` |
| `revolt-chat` | Revolt.chat | `#FF4655` |
| `revolut` | Revolut | `#191C1F` |
| `rewe` | REWE | `#CC071E` |
| `rezgo` | Rezgo | `#F76C00` |
| `rhinoceros` | Rhinoceros | `#801010` |
| `rich` | Rich | `#FAE742` |
| `rider` | Rider | `#000000` |
| `rimac-automobili` | Rimac Automobili | `#0A222E` |
| `rime` | Rime | `#000000` |
| `ring` | Ring | `#1C9AD6` |
| `riot-games` | Riot Games | `#EB0029` |
| `ripple` | Ripple | `#0085C0` |
| `risc-v` | RISC-V | `#283272` |
| `riseup` | Riseup | `#FF0000` |
| `ritz-carlton` | Ritz Carlton | `#000000` |
| `rive` | Rive | `#1D1D1D` |
| `roadmap-sh` | roadmap.sh | `#000000` |
| `roam-research` | Roam Research | `#343A40` |
| `robinhood` | Robinhood | `#CCFF00` |
| `roblox` | Roblox | `#000000` |
| `roblox-studio` | Roblox Studio | `#00A2FF` |
| `roboflow` | Roboflow | `#6706CE` |
| `robot-framework` | Robot Framework | `#000000` |
| `rocket` | Rocket | `#D33847` |
| `rocket-chat` | Rocket.Chat | `#F5455C` |
| `rocksdb` | RocksDB | `#2A2A2A` |
| `rockstar-games` | Rockstar Games | `#FCAF17` |
| `rockwell-automation` | Rockwell Automation | `#CD163F` |
| `rocky-linux` | Rocky Linux | `#10B981` |
| `roku` | Roku | `#662D91` |
| `roll20` | Roll20 | `#E10085` |
| `rollbar` | Rollbar | `#3569F3` |
| `rolldown` | Rolldown | `#FF4100` |
| `rolls-royce` | Rolls-Royce | `#281432` |
| `rollup-js` | rollup.js | `#EC4A3F` |
| `rook` | Rook | `#2AC6EA` |
| `roon` | Roon | `#2039F3` |
| `root` | ROOT | `#1ED3E4` |
| `root-me` | Root Me | `#000000` |
| `roots` | Roots | `#525DDC` |
| `roots-bedrock` | Roots Bedrock | `#525DDC` |
| `roots-sage` | Roots Sage | `#525DDC` |
| `ros` | ROS | `#22314E` |
| `rossmann` | Rossmann | `#C3002D` |
| `rotary-international` | Rotary International | `#F7A81B` |
| `rotten-tomatoes` | Rotten Tomatoes | `#FA320A` |
| `roundcube` | Roundcube | `#37BEFF` |
| `rsocket` | RSocket | `#EF0092` |
| `rss` | RSS | `#FFA500` |
| `rstudio-ide` | RStudio IDE | `#75AADB` |
| `rte` | RTÉ | `#00A7B3` |
| `rtl` | RTL | `#FA002E` |
| `rtlzwei` | RTLZWEI | `#00BCF6` |
| `rtm` | RTM | `#36474F` |
| `rubocop` | RuboCop | `#000000` |
| `ruby` | Ruby | `#CC342D` |
| `ruby-on-rails` | Ruby on Rails | `#D30001` |
| `ruby-sinatra` | Ruby Sinatra | `#000000` |
| `rubygems` | RubyGems | `#E9573F` |
| `rubymine` | RubyMine | `#000000` |
| `ruff` | Ruff | `#D7FF64` |
| `rumahweb` | Rumahweb | `#2EB4E3` |
| `rumble` | Rumble | `#85C742` |
| `rundeck` | Rundeck | `#F73F39` |
| `runkeeper` | Runkeeper | `#001E62` |
| `runkit` | RunKit | `#491757` |
| `runrun-it` | Runrun.it | `#DB3729` |
| `rust` | Rust | `#000000` |
| `rustdesk` | RustDesk | `#024EFF` |
| `rustfs` | RustFS | `#0196D0` |
| `rxdb` | RxDB | `#8D1F89` |
| `ryanair` | Ryanair | `#073590` |
| `rye` | Rye | `#000000` |
| `s7-airlines` | S7 Airlines | `#C4D600` |
| `sabanci` | Sabanci | `#004B93` |
| `safari` | Safari | `#006CFF` |
| `sage` | Sage | `#00D639` |
| `sagemath` | SageMath | `#3333FF` |
| `sahibinden` | Sahibinden | `#FFE800` |
| `sailfish-os` | Sailfish OS | `#053766` |
| `sails-js` | Sails.js | `#14ACC2` |
| `salesforce` | Salesforce | none |
| `salla` | Salla | `#BAF3E6` |
| `salt-project` | Salt Project | `#57BCAD` |
| `sam-s-club` | Sam's Club | `#0067A0` |
| `samsung` | Samsung | `#1428A0` |
| `samsung-pay` | Samsung Pay | `#1428A0` |
| `san-francisco-municipal-railway` | San Francisco Municipal Railway | `#BA0C2F` |
| `sanic` | Sanic | `#FF0D68` |
| `sanity` | Sanity | `#0D0E12` |
| `sao-paulo-metro` | São Paulo Metro | `#004382` |
| `sap` | SAP | `#0FAAFF` |
| `sartorius` | Sartorius | `#FFED00` |
| `sass` | Sass | `#CC6699` |
| `sat-1` | Sat.1 | `#047DA3` |
| `satellite` | Satellite | `#000000` |
| `saturn` | Saturn | `#EB680B` |
| `sauce-labs` | Sauce Labs | `#3DDC91` |
| `saudia` | Saudia | `#026938` |
| `scala` | Scala | `#DC322F` |
| `scalar` | Scalar | `#1A1A1A` |
| `scaleway` | Scaleway | `#4F0599` |
| `scan` | Scan | `#004C97` |
| `scania` | Scania | `#041E42` |
| `schneider-electric` | Schneider Electric | `#3DCD58` |
| `scikit-learn` | scikit-learn | `#F7931E` |
| `scilab` | Scilab | `#CD1925` |
| `scipy` | SciPy | `#8CAAE6` |
| `scopus` | Scopus | `#E9711C` |
| `scp-foundation` | SCP Foundation | `#FFFFFF` |
| `scrapbox` | Scrapbox | `#06B632` |
| `scrapy` | Scrapy | `#60A839` |
| `scratch` | Scratch | `#855CD6` |
| `screencastify` | Screencastify | `#FF8282` |
| `scrimba` | Scrimba | `#2B283A` |
| `scrollreveal` | ScrollReveal | `#FFCB36` |
| `scrum-alliance` | Scrum Alliance | `#009FDA` |
| `scrutinizer-ci` | Scrutinizer CI | `#8A9296` |
| `scylladb` | ScyllaDB | `#6CD5E7` |
| `seafile` | Seafile | `#FF9800` |
| `seagate` | Seagate | `#6EBE49` |
| `searxng` | SearXNG | `#3050FF` |
| `seat` | SEAT | `#33302E` |
| `seatgeek` | SeatGeek | `#FF5B49` |
| `securityscorecard` | SecurityScorecard | `#7033FD` |
| `sefaria` | Sefaria | `#212E50` |
| `sega` | Sega | `#0089CF` |
| `selenium` | Selenium | `#43B02A` |
| `sellfy` | Sellfy | `#21B352` |
| `semantic-release` | semantic-release | `#494949` |
| `semantic-scholar` | Semantic Scholar | `#1857B6` |
| `semantic-ui` | Semantic UI | `#00B5AD` |
| `semantic-ui-react` | Semantic UI React | `#35BDB2` |
| `semantic-web` | Semantic Web | `#005A9C` |
| `semaphore-ci` | Semaphore CI | `#19A974` |
| `semrush` | Semrush | `#FF642D` |
| `semver` | SemVer | `#3F4551` |
| `sencha` | Sencha | `#86BC40` |
| `sennheiser` | Sennheiser | `#000000` |
| `sensu` | Sensu | `#89C967` |
| `sentry` | Sentry | `#362D59` |
| `sepa` | SEPA | `#2350A9` |
| `sequelize` | Sequelize | `#52B0E7` |
| `servbay` | ServBay | `#00103C` |
| `server-fault` | Server Fault | `#E7282D` |
| `serverless` | Serverless | `#FD5750` |
| `session` | Session | `#000000` |
| `sessionize` | Sessionize | `#1AB394` |
| `setapp` | Setapp | `#E6C3A5` |
| `setuptools` | Setuptools | `#336790` |
| `seven-zip` | 7Zip | `#000000` |
| `sfml` | SFML | `#8CC445` |
| `shadcn-ui` | shadcn/ui | `#000000` |
| `shadow` | Shadow | `#0A0C0D` |
| `shanghai-metro` | Shanghai Metro | `#EC1C24` |
| `sharex` | ShareX | `#2885F1` |
| `sharp` | sharp | `#99CC00` |
| `shazam` | Shazam | `#0088FF` |
| `shell` | Shell | `#FFD500` |
| `shelly` | Shelly | `#4495D1` |
| `shenzhen-metro` | Shenzhen Metro | `#009943` |
| `shields-io` | Shields.io | `#000000` |
| `shikimori` | Shikimori | `#343434` |
| `shopee` | Shopee | `#EE4D2D` |
| `shopify` | Shopify | `#7AB55C` |
| `shopware` | Shopware | `#189EFF` |
| `shortcut` | Shortcut | `#494BCB` |
| `showpad` | Showpad | `#2D2E83` |
| `showtime` | Showtime | `#B10000` |
| `showwcase` | Showwcase | `#0A0D14` |
| `sidekiq` | Sidekiq | `#B1003E` |
| `sidequest` | SideQuest | `#101227` |
| `siemens` | Siemens | `#009999` |
| `sifive` | SiFive | `#252323` |
| `signal` | Signal | `#3B45FD` |
| `silver-airways` | Silver Airways | `#D0006F` |
| `similarweb` | Similarweb | `#092540` |
| `simkl` | Simkl | `#000000` |
| `simple-analytics` | Simple Analytics | `#FF4F64` |
| `simple-icons` | Simple Icons | `#111111` |
| `simple-icons-cdn` | Simple Icons CDN | `#111111` |
| `simplelocalize` | SimpleLocalize | `#222B33` |
| `simplelogin` | SimpleLogin | `#EA319F` |
| `simplenote` | Simplenote | `#3361CC` |
| `simplex` | SimpleX | `#000000` |
| `sina-weibo` | Sina Weibo | `#E6162D` |
| `singapore-airlines` | Singapore Airlines | `#F99F1C` |
| `singlestore` | SingleStore | `#AA00FF` |
| `sitecore` | Sitecore | `#EB1F1F` |
| `sitepoint` | SitePoint | `#258AAF` |
| `siyuan` | SiYuan | `#D23F31` |
| `skaffold` | Skaffold | `#2AA2D6` |
| `skeleton` | Skeleton | `#000000` |
| `sketch` | Sketch | `#F7B500` |
| `sketchfab` | Sketchfab | `#1CAAD9` |
| `sketchup` | SketchUp | `#005F9E` |
| `skillshare` | Skillshare | `#00FF84` |
| `skoda` | ŠKODA | `#0E3A2F` |
| `sky` | Sky | `#0072C9` |
| `skypack` | Skypack | `#3167FF` |
| `slack` | Slack | none |
| `slackware` | Slackware | `#000000` |
| `slashdot` | Slashdot | `#026664` |
| `slickpic` | SlickPic | `#FF880F` |
| `slides` | Slides | `#E4637C` |
| `slideshare` | SlideShare | `#008ED2` |
| `slint` | Slint | `#2379F4` |
| `smart` | smart | `#D7E600` |
| `smartthings` | SmartThings | `#15BFFF` |
| `smashing-magazine` | Smashing Magazine | `#E85C33` |
| `smoothcomp` | Smoothcomp | `#000000` |
| `smrt` | SMRT | `#EE2E24` |
| `smugmug` | SmugMug | `#6DB944` |
| `snapchat` | Snapchat | `#FFFC00` |
| `snapcraft` | Snapcraft | `#E95420` |
| `snapdragon` | Snapdragon | `#C33139` |
| `sncf` | SNCF | `#CA0939` |
| `snort` | Snort | `#F6A7AA` |
| `snowflake` | Snowflake | `#29B5E8` |
| `snowpack` | Snowpack | `#2E5E82` |
| `snyk` | Snyk | `#4C4A73` |
| `social-blade` | Social Blade | `#B3382C` |
| `society6` | Society6 | `#000000` |
| `socket` | Socket | `#C93CD7` |
| `socket-io` | Socket.io | `#010101` |
| `softcatala` | Softcatalà | `#BA2626` |
| `softpedia` | Softpedia | `#002873` |
| `sogou` | Sogou | `#FB6022` |
| `solana` | Solana | `#9945FF` |
| `solid` | Solid | `#2C4F7C` |
| `solidity` | Solidity | `#363636` |
| `sololearn` | Sololearn | `#149EF2` |
| `solus` | Solus | `#5294E2` |
| `solved-ac` | solved.ac | `#17CE3A` |
| `sonar` | Sonar | `#FD3456` |
| `sonarqube-cloud` | SonarQube Cloud | `#126ED3` |
| `sonarqube-for-ide` | SonarQube for IDE | `#126ED3` |
| `sonarqube-server` | SonarQube Server | `#126ED3` |
| `sonarr` | sonarr | `#2596BE` |
| `sonatype` | Sonatype | `#1B1C30` |
| `songkick` | Songkick | `#F80046` |
| `songoda` | Songoda | `#FC494A` |
| `sonicwall` | SonicWall | `#FF791A` |
| `sonos` | Sonos | `#000000` |
| `sony` | Sony | `#FFFFFF` |
| `soriana` | Soriana | `#D52B1E` |
| `soundcharts` | Soundcharts | `#0C1528` |
| `soundcloud` | SoundCloud | `#FF5500` |
| `source-engine` | Source Engine | `#F79A10` |
| `sourceforge` | SourceForge | `#FF6600` |
| `sourcehut` | SourceHut | `#000000` |
| `sourcetree` | Sourcetree | `#0052CC` |
| `southwest-airlines` | Southwest Airlines | `#304CB2` |
| `spacemacs` | Spacemacs | `#9266CC` |
| `spaceship` | Spaceship | `#394EFF` |
| `spacex` | SpaceX | `#000000` |
| `spacy` | spaCy | `#09A3D5` |
| `spark-ar` | Spark AR | `#FF5C83` |
| `sparkasse` | Sparkasse | `#FF0000` |
| `sparkfun` | SparkFun | `#E53525` |
| `sparkpost` | SparkPost | `#FA6423` |
| `spdx` | SPDX | `#4398CC` |
| `speaker-deck` | Speaker Deck | `#009287` |
| `spectrum` | Spectrum | `#7B16FF` |
| `speedtest` | Speedtest | `#141526` |
| `speedypage` | SpeedyPage | `#1C71F9` |
| `sphere-online-judge` | Sphere Online Judge | `#337AB7` |
| `sphinx` | Sphinx | `#000000` |
| `spidermonkey` | SpiderMonkey | `#FFD681` |
| `spigotmc` | SpigotMC | `#ED8106` |
| `spine` | Spine | `#FF4000` |
| `spinnaker` | Spinnaker | `#139BB4` |
| `splunk` | Splunk | `#000000` |
| `spond` | Spond | `#EE4353` |
| `spotify` | Spotify | `#1ED760` |
| `spotlight` | Spotlight | `#352A71` |
| `spreadshirt` | Spreadshirt | `#00B2A5` |
| `spreaker` | Spreaker | `#F5C300` |
| `spring` | Spring | `#6DB33F` |
| `spring-boot` | Spring Boot | `#6DB33F` |
| `spring-creators` | Spring | `#000000` |
| `spring-security` | Spring Security | `#6DB33F` |
| `spyder-ide` | Spyder IDE | `#8C0000` |
| `sql` | SQL | none |
| `sqlalchemy` | SQLAlchemy | `#D71F00` |
| `sqlite` | SQLite | `#003B57` |
| `square` | Square | `#3E4348` |
| `square-enix` | Square Enix | `#ED1C24` |
| `squarespace` | Squarespace | `#000000` |
| `srg-ssr` | SRG SSR | `#AF001E` |
| `ssrn` | SSRN | `#154881` |
| `sst` | SST | `#E27152` |
| `stack-exchange` | Stack Exchange | `#1E5397` |
| `stack-overflow` | Stack Overflow | `#F58025` |
| `stackbit` | Stackbit | `#207BEA` |
| `stackblitz` | StackBlitz | `#1269D3` |
| `stackedit` | StackEdit | `#606060` |
| `stackhawk` | StackHawk | `#00CBC6` |
| `stackshare` | StackShare | `#0690FA` |
| `stadia` | Stadia | `#CD2640` |
| `staffbase` | Staffbase | `#00A4FD` |
| `stagetimer` | Stagetimer | `#00A66C` |
| `standard-resume` | Standard Resume | `#2A3FFB` |
| `standardjs` | StandardJS | `#F3DF49` |
| `star-trek` | Star Trek | `#FFE200` |
| `starbucks` | Starbucks | `#006241` |
| `stardock` | Stardock | `#004B8D` |
| `starling-bank` | Starling Bank | `#6935D3` |
| `starship` | Starship | `#DD0B78` |
| `start-gg` | start.gg | `#2E75BA` |
| `startpage` | Startpage | `#6563FF` |
| `starz` | STARZ | `#082125` |
| `statamic` | Statamic | `#FF269E` |
| `statista` | Statista | `#001327` |
| `statuspage` | Statuspage | `#172B4D` |
| `statuspal` | Statuspal | `#4934BF` |
| `steam` | Steam | `#000000` |
| `steam-deck` | Steam Deck | `#1A9FFF` |
| `steamdb` | SteamDB | `#000000` |
| `steamworks` | Steamworks | `#1E1E1E` |
| `steelseries` | Steelseries | `#FF5200` |
| `steem` | Steem | `#171FC9` |
| `steemit` | Steemit | `#06D6A9` |
| `steinberg` | Steinberg | `#C90827` |
| `stellar` | Stellar | `#FDDA24` |
| `stencil` | Stencil | `#5530FF` |
| `stencyl` | Stencyl | `#8E1C04` |
| `stimulus` | Stimulus | `#77E8B9` |
| `stmicroelectronics` | STMicroelectronics | `#03234B` |
| `stockx` | StockX | `#006340` |
| `stopstalk` | StopStalk | `#536DFE` |
| `storyblok` | Storyblok | `#09B3AF` |
| `storybook` | Storybook | `#FF4785` |
| `strapi` | Strapi | `#4945FF` |
| `strava` | Strava | `#FC4C02` |
| `streamlabs` | Streamlabs | `#80F5D2` |
| `streamlit` | Streamlit | `#FF4B4B` |
| `streamrunners` | StreamRunners | `#6644F8` |
| `stremio` | Stremio | `#685CEE` |
| `stripe` | Stripe | `#635BFF` |
| `strongswan` | strongSwan | `#E00033` |
| `stryker` | Stryker | `#E74C3C` |
| `stubhub` | StubHub | `#003168` |
| `studio-3t` | Studio 3T | `#17AF66` |
| `styled-components` | styled-components | `#DB7093` |
| `stylelint` | stylelint | `#263238` |
| `styleshare` | StyleShare | `#212121` |
| `stylus` | Stylus | `#333333` |
| `subaru` | Subaru | `#013C74` |
| `sublime-text` | Sublime Text | `#FF9800` |
| `substack` | Substack | `#FF6719` |
| `subtitle-edit` | Subtitle Edit | `#CC2424` |
| `subversion` | Subversion | `#809CC9` |
| `suckless` | suckless | `#1177AA` |
| `sui` | Sui | `#4DA2FF` |
| `suitest` | Suitest | `#F06060` |
| `sumo-logic` | Sumo Logic | `#000099` |
| `sumup` | SumUp | `#1E1C1C` |
| `suno` | Suno | `#000000` |
| `sunrise` | Sunrise | `#DA291C` |
| `supabase` | Supabase | `#3FCF8E` |
| `super-user` | Super User | `#38A1CE` |
| `supercell` | Supercell | `#FFFFFF` |
| `supercrease` | Supercrease | `#000000` |
| `supermicro` | Supermicro | `#151F6D` |
| `surfshark` | Surfshark | `#1EBFBF` |
| `surrealdb` | SurrealDB | `#FF00A0` |
| `surveymonkey` | SurveyMonkey | `#00BF6F` |
| `suse` | SUSE | `#0C322C` |
| `suzuki` | Suzuki | `#E30613` |
| `svelte` | Svelte | `#FF3E00` |
| `svg` | SVG | `#FFB13B` |
| `svg-js` | SVG.js | `#FF0066` |
| `svgo` | SVGO | `#3E7FC1` |
| `svgtrace` | SvgTrace | `#F453C4` |
| `swagger` | Swagger | `#85EA2D` |
| `swarm` | Swarm | `#FFA633` |
| `sway` | Sway | `#68751C` |
| `swc` | SWC | `#F8C457` |
| `swift` | Swift | `#F05138` |
| `swiggy` | Swiggy | `#FC8019` |
| `swiper` | Swiper | `#6332F6` |
| `swisscows` | Swisscows | `#000000` |
| `swr` | SWR | `#000000` |
| `symantec` | Symantec | `#FDB511` |
| `symbolab` | Symbolab | `#DB3F59` |
| `symfony` | Symfony | `#000000` |
| `symphony` | Symphony | `#0098FF` |
| `sympy` | SymPy | `#3B5526` |
| `syncthing` | Syncthing | `#0891D1` |
| `synology` | Synology | `#B5B5B6` |
| `system76` | System76 | `#585048` |
| `tabelog` | Tabelog | `#F2CC38` |
| `tablecheck` | TableCheck | `#7935D2` |
| `taco-bell` | Taco Bell | `#38096C` |
| `tado` | tado° | `#FFA900` |
| `taichi-graphics` | Taichi Graphics | `#000000` |
| `taichi-lang` | Taichi Lang | `#000000` |
| `tails` | Tails | `#56347C` |
| `tailscale` | Tailscale | `#242424` |
| `tailwind-css` | Tailwind CSS | `#06B6D4` |
| `taipy` | Taipy | `#FF371A` |
| `take-two-interactive-software` | Take-Two Interactive Software | `#000000` |
| `talend` | Talend | `#FF6D70` |
| `talenthouse` | Talenthouse | `#000000` |
| `talos` | Talos | `#FF7300` |
| `tamiya` | Tamiya | `#000000` |
| `tampermonkey` | Tampermonkey | `#00485B` |
| `tangled` | Tangled | `#000000` |
| `tanstack` | TanStack | `#ECE8D1` |
| `taobao` | Taobao | `#E94F20` |
| `tapas` | Tapas | `#FFCE00` |
| `target` | Target | `#CC0000` |
| `tarom` | TAROM | `#003366` |
| `tarteaucitron` | Tarteaucitron | `#F7D917` |
| `task` | Task | `#29BEB0` |
| `tasmota` | Tasmota | `#1FA3EC` |
| `tata` | Tata | `#486AAE` |
| `tata-consultancy-services` | Tata Consultancy Services | `#EE3984` |
| `tauri` | Tauri | `#24C8D8` |
| `taxbuzz` | TaxBuzz | `#ED8B0B` |
| `teal` | Teal | `#005149` |
| `teamcity` | TeamCity | `#000000` |
| `teamspeak` | TeamSpeak | `#4B69B6` |
| `teamviewer` | TeamViewer | `#050A52` |
| `techcrunch` | TechCrunch | `#029F00` |
| `ted` | TED | `#E62B1E` |
| `teepublic` | TeePublic | `#4E64DF` |
| `teespring` | Teespring | `#ED2761` |
| `tekton` | Tekton | `#FD495C` |
| `tele-5` | TELE 5 | `#FF00FF` |
| `tele-quebec` | Télé-Québec | `#1343FB` |
| `telefonica` | Telefónica | `#0066FF` |
| `telegram` | Telegram | `#26A5E4` |
| `telegraph` | Telegraph | `#FAFAFA` |
| `telenor` | Telenor | `#00C8FF` |
| `temporal` | Temporal | `#000000` |
| `tencent-hy` | Tencent Hy | `#0052D9` |
| `tensorflow` | TensorFlow | `#FF6F00` |
| `teradata` | Teradata | `#F37440` |
| `teratail` | teratail | `#F4C51C` |
| `termius` | Termius | `#000000` |
| `terraform` | Terraform | `#844FBA` |
| `tesco` | Tesco | `#00539F` |
| `tesla` | Tesla | `#CC0000` |
| `testcafe` | TestCafe | `#36B6E5` |
| `testin` | Testin | `#007DD7` |
| `testing-library` | Testing Library | `#E33332` |
| `testrail` | TestRail | `#65C179` |
| `tether` | Tether | `#50AF95` |
| `textpattern` | Textpattern | `#FFDA44` |
| `textual` | Textual | `#FFFFFF` |
| `tga` | TGA | `#0014FF` |
| `thangs` | Thangs | `#FFBC00` |
| `thanos` | Thanos | `#6D41FF` |
| `the-algorithms` | The Algorithms | `#00BCB4` |
| `the-boring-company` | The Boring Company | `#000000` |
| `the-conversation` | The Conversation | `#D8352A` |
| `the-finals` | THE FINALS | `#D31F3C` |
| `the-guardian` | The Guardian | `#052962` |
| `the-irish-times` | The Irish Times | `#000000` |
| `the-mighty` | The Mighty | `#D0072A` |
| `the-models-resource` | The Models Resource | `#3A75BD` |
| `the-movie-database` | The Movie Database | `#01B4E4` |
| `the-north-face` | The North Face | `#000000` |
| `the-odin-project` | The Odin Project | `#A9792B` |
| `the-planetary-society` | The Planetary Society | `#000000` |
| `the-register` | The Register | `#FF0000` |
| `the-sounds-resource` | The Sounds Resource | `#39BE6B` |
| `the-spriters-resource` | The Spriters Resource | `#BE3939` |
| `the-storygraph` | The StoryGraph | `#000000` |
| `the-washington-post` | The Washington Post | `#231F20` |
| `the-weather-channel` | The Weather Channel | `#003399` |
| `thingiverse` | Thingiverse | `#248BFB` |
| `things` | Things | `#2473E7` |
| `thinkpad` | ThinkPad | `#EE2624` |
| `thirdweb` | thirdweb | `#F213A4` |
| `threadless` | Threadless | `#0099FF` |
| `threads` | Threads | `#000000` |
| `three-0-seconds-of-code` | 30 seconds of code | `#5395FD` |
| `three-65-data-science` | 365 Data Science | `#000C1F` |
| `three-js` | Three.js | `#000000` |
| `three-m` | 3M | `#FF0000` |
| `threema` | Threema | `#3FE669` |
| `thumbtack` | Thumbtack | `#009FD9` |
| `thunderbird` | Thunderbird | `#0A84FF` |
| `thunderstore` | Thunderstore | `#23FFB0` |
| `thurgauer-kantonalbank` | Thurgauer Kantonalbank | `#006D41` |
| `thymeleaf` | Thymeleaf | `#005F0F` |
| `ticket-tailor` | Ticket Tailor | `#222432` |
| `ticketmaster` | Ticketmaster | `#026CDF` |
| `ticktick` | TickTick | `#4772FA` |
| `tidal` | TIDAL | `#000000` |
| `tidb` | TiDB | `#DC150B` |
| `tiddlywiki` | TiddlyWiki | `#111111` |
| `tide` | Tide | `#4050FB` |
| `tidyverse` | Tidyverse | `#1A162D` |
| `tietoevry` | TietoEVRY | `#063752` |
| `tiktok` | TikTok | `#000000` |
| `tilda-publishing` | Tilda Publishing | `#FFA282` |
| `tile` | Tile | `#000000` |
| `timescale` | Timescale | `#FDB515` |
| `tina` | Tina | `#EC4815` |
| `tinder` | Tinder | `#FF6B6B` |
| `tindie` | Tindie | `#17AEB9` |
| `tinkercad` | Tinkercad | `#1477D1` |
| `tinygrad` | tinygrad | `#FFFFFF` |
| `tinyletter` | TinyLetter | `#ED1C24` |
| `tistory` | Tistory | `#000000` |
| `tldraw` | tldraw | `#FAFAFA` |
| `tmux` | tmux | `#1BB91F` |
| `todoist` | Todoist | `#E44332` |
| `toggl` | Toggl | `#FFDE91` |
| `toggl-track` | Toggl Track | `#E57CD8` |
| `tokio` | Tokio | `#000000` |
| `tokyo-metro` | Tokyo Metro | `#149DD3` |
| `toll` | Toll | `#007A68` |
| `toml` | TOML | `#9C4121` |
| `tomorrowland` | Tomorrowland | `#000000` |
| `tomtom` | TomTom | `#DF1B12` |
| `ton` | TON | `#0098EA` |
| `top-gg` | Top.gg | `#FF3366` |
| `topcoder` | Topcoder | `#29A7DF` |
| `toptal` | Toptal | `#3863A0` |
| `tor-browser` | Tor Browser | `#7D4698` |
| `tor-project` | Tor Project | `#7D4698` |
| `torizon` | Torizon | `#FAAF00` |
| `toshiba` | Toshiba | `#FF0000` |
| `totvs` | TOTVS | `#363636` |
| `tourbox` | TourBox | `#231F20` |
| `tower` | Tower | `#00CAF4` |
| `toyota` | Toyota | `#EB0A1E` |
| `tp-link` | TP-Link | `#4ACBD6` |
| `tqdm` | tqdm | `#FFC107` |
| `traccar` | Traccar | `#000000` |
| `tradingview` | TradingView | `#131622` |
| `trae` | TRAE | `#32F08C` |
| `traefik-mesh` | Traefik Mesh | `#9D0FB0` |
| `traefik-proxy` | Traefik Proxy | `#24A1C1` |
| `traffic-cv` | Traffic.cv | `#635BFF` |
| `trailforks` | Trailforks | `#FFCD00` |
| `trainerroad` | TrainerRoad | `#DA291C` |
| `trakt` | Trakt | `#9F42C6` |
| `transifex` | Transifex | `#0064AB` |
| `transmission` | Transmission | `#D70008` |
| `transport-for-ireland` | Transport for Ireland | `#00B274` |
| `transport-for-london` | Transport for London | `#113B92` |
| `travis-ci` | Travis CI | `#3EAAAF` |
| `traxsource` | Traxsource | `#40A0FF` |
| `treehouse` | Treehouse | `#5FCF80` |
| `trello` | Trello | `#0052CC` |
| `trend-micro` | Trend Micro | `#D71921` |
| `tresorit` | Tresorit | `#00A9E2` |
| `treyarch` | Treyarch | `#000000` |
| `trezor` | Trezor | `#141609` |
| `tricentis` | Tricentis | `#12438C` |
| `trilium` | Trilium | `#000000` |
| `triller` | Triller | `#FF0089` |
| `trillertv` | TrillerTV | `#E61414` |
| `trimble` | Trimble | `#0063A3` |
| `trino` | Trino | `#DD00A1` |
| `trip-com` | Trip.com | `#287DFA` |
| `tripadvisor` | Tripadvisor | `#34E0A1` |
| `trivago` | trivago | `#E32851` |
| `trivy` | Trivy | `#1904DA` |
| `trmnl` | TRMNL | `#F8654B` |
| `trove` | Trove | `#2D004B` |
| `trpc` | tRPC | `#2596BE` |
| `truenas` | TrueNAS | `#0095D5` |
| `trueup` | TrueUp | `#4E71DA` |
| `trulia` | trulia | `#0A0B09` |
| `trusted-shops` | Trusted Shops | `#FFDC0F` |
| `trustpilot` | Trustpilot | `#00B67A` |
| `try-it-online` | Try It Online | `#303030` |
| `tryhackme` | TryHackMe | `#212C42` |
| `ts-node` | ts-node | `#3178C6` |
| `tubi` | Tubi | `#7408FF` |
| `tui` | TUI | `#D40E14` |
| `tumblr` | Tumblr | `#36465D` |
| `turbo` | Turbo | `#5CD8E5` |
| `turborepo` | Turborepo | `#FF1E56` |
| `turbosquid` | TurboSquid | `#FF8135` |
| `turkish-airlines` | Turkish Airlines | `#C70A0C` |
| `turso` | Turso | `#4FF8D2` |
| `tuta` | Tuta | `#850122` |
| `tuxedo-computers` | TUXEDO Computers | `#000000` |
| `tv-time` | TV Time | `#FFD400` |
| `tv4-play` | TV4 Play | `#E0001C` |
| `twenty` | Twenty | `#000000` |
| `twinkly` | Twinkly | `#FCC15E` |
| `twinmotion` | Twinmotion | `#000000` |
| `twitch` | Twitch | `#9146FF` |
| `two-fas` | 2FAS | `#EC1C24` |
| `two-k` | 2K | `#DD0700` |
| `ty` | ty | `#46EBE1` |
| `typeform` | Typeform | `#262627` |
| `typeorm` | TypeORM | `#FE0803` |
| `typer` | Typer | `#000000` |
| `typescript` | TypeScript | `#3178C6` |
| `typo3` | TYPO3 | `#FF8700` |
| `typst` | Typst | `#239DAD` |
| `u-s-news` | U.S. News | `#005EA6` |
| `uber` | Uber | `#000000` |
| `uber-eats` | Uber Eats | `#06C167` |
| `ubiquiti` | Ubiquiti | `#0559C9` |
| `ubisoft` | Ubisoft | `#000000` |
| `ublock-origin` | uBlock Origin | `#800000` |
| `ubuntu` | Ubuntu | `#E95420` |
| `ubuntu-mate` | Ubuntu MATE | `#84A454` |
| `udacity` | Udacity | `#02B3E4` |
| `udemy` | Udemy | `#A435F0` |
| `ufc` | UFC | `#D20A0A` |
| `uikit` | UIkit | `#2396F3` |
| `uipath` | UiPath | `#FA4616` |
| `ukca` | UKCA | `#000000` |
| `ultralytics` | Ultralytics | `#111F68` |
| `ulule` | Ulule | `#18A5D6` |
| `umami` | Umami | `#000000` |
| `umbraco` | Umbraco | `#3544B1` |
| `umbrel` | Umbrel | `#5351FB` |
| `uml` | UML | `#FABD14` |
| `unacademy` | Unacademy | `#08BD80` |
| `under-armour` | Under Armour | `#1D1D1D` |
| `underscore-js` | Underscore.js | `#0371B5` |
| `undertale` | Undertale | `#E71D29` |
| `unicode` | Unicode | `#5455FE` |
| `unilever` | Unilever | `#1F36C7` |
| `uniqlo` | Uniqlo | `#FF0000` |
| `uniqlo-ja` | Uniqlo | `#FF0000` |
| `united-airlines` | United Airlines | `#002244` |
| `united-nations` | United Nations | `#009EDB` |
| `unity` | Unity | `#FFFFFF` |
| `unjs` | UnJS | `#ECDC5A` |
| `unlicense` | Unlicense | `#808080` |
| `unocss` | UnoCSS | `#333333` |
| `unpkg` | unpkg | `#000000` |
| `unraid` | Unraid | `#F15A2C` |
| `unreal-engine` | Unreal Engine | `#0E1128` |
| `unsplash` | Unsplash | `#000000` |
| `unstop` | Unstop | `#1C4980` |
| `untappd` | Untappd | `#FFC000` |
| `upcloud` | UpCloud | `#7B00FF` |
| `uphold` | Uphold | `#49CC68` |
| `uplabs` | UpLabs | `#3930D8` |
| `upptime` | Upptime | `#1ABC9C` |
| `ups` | UPS | `#150400` |
| `upstash` | Upstash | `#00E9A3` |
| `uptime-kuma` | Uptime Kuma | `#5CDD8B` |
| `upwork` | Upwork | `#6FDA44` |
| `uservoice` | UserVoice | `#FF6720` |
| `usps` | USPS | `#333366` |
| `utorrent` | uTorrent | `#76B83F` |
| `uv` | uv | `#DE5FE9` |
| `v` | V | `#5D87BF` |
| `v0` | v0 | `#000000` |
| `v2ex` | V2EX | `#1F1F1F` |
| `v8` | V8 | `#4B8BF5` |
| `vaadin` | Vaadin | `#00B4F0` |
| `vagrant` | Vagrant | `#1868F2` |
| `vala` | Vala | `#7239B3` |
| `valorant` | Valorant | `#FA4454` |
| `valve` | Valve | `#F74843` |
| `vanilla-extract` | Vanilla Extract | `#F786AD` |
| `vapor` | Vapor | `#0D0D0D` |
| `vault` | Vault | `#FFEC6E` |
| `vaultwarden` | Vaultwarden | `#000000` |
| `vauxhall` | Vauxhall | `#EB001E` |
| `vbulletin` | vBulletin | `#184D66` |
| `vectary` | Vectary | `#6100FF` |
| `vector-logo-zone` | Vector Logo Zone | `#184D66` |
| `vectorworks` | Vectorworks | `#000000` |
| `veeam` | Veeam | `#00B336` |
| `veed` | VEED | `#B6FF60` |
| `veepee` | Veepee | `#EC008C` |
| `vega` | Vega | `#2450B2` |
| `vegas` | VEGAS | `#1A1A1A` |
| `velocity` | Velocity | `#1BBAE0` |
| `velog` | Velog | `#20C997` |
| `vencord` | Vencord | `#EB7396` |
| `venmo` | Venmo | `#008CFF` |
| `vercel` | Vercel | `#000000` |
| `verdaccio` | Verdaccio | `#4B5E40` |
| `veritas` | Veritas | `#B1181E` |
| `verizon` | Verizon | `#CD040B` |
| `vespa` | Vespa | `#85B09A` |
| `vestel` | Vestel | `#DD052B` |
| `vexxhost` | VEXXHOST | `#2A1659` |
| `vfairs` | vFairs | `#EF4678` |
| `viadeo` | Viadeo | `#F07355` |
| `viaplay` | Viaplay | `#FE365F` |
| `viber` | Viber | `#7360F2` |
| `viblo` | Viblo | `#5387C6` |
| `victoriametrics` | VictoriaMetrics | `#621773` |
| `victron-energy` | Victron Energy | `#0066B2` |
| `vikunja` | Vikunja | `#196AFF` |
| `vim` | Vim | `#019733` |
| `vimeo` | Vimeo | `#1AB7EA` |
| `vimeo-livestream` | Vimeo Livestream | `#0A0A20` |
| `vinted` | Vinted | `#007782` |
| `virgin` | Virgin | `#E10A0A` |
| `virgin-atlantic` | Virgin Atlantic | `#DA0530` |
| `virgin-media` | Virgin Media | `#ED1A37` |
| `virtualbox` | VirtualBox | `#2F61B4` |
| `virustotal` | VirusTotal | `#394EFF` |
| `visa` | Visa | `#1A1F71` |
| `visual-paradigm` | Visual Paradigm | `#CC3333` |
| `visual-studio` | Visual Studio | none |
| `visual-studio-code` | Visual Studio Code | none |
| `visx` | visx | `#FF1231` |
| `vite` | Vite | `#9135FF` |
| `vitepress` | VitePress | `#5C73E7` |
| `vitess` | Vitess | `#F16728` |
| `vitest` | Vitest | `#00FF74` |
| `viva-wallet` | Viva Wallet | `#1F263A` |
| `vivaldi` | Vivaldi | `#EF3939` |
| `vivino` | Vivino | `#A61A30` |
| `vivint` | Vivint | `#212721` |
| `vivo` | vivo | `#415FFF` |
| `vk` | VK | `#0077FF` |
| `vlc-media-player` | VLC media player | `#FF8800` |
| `vllm` | vLLM | `#30A2FF` |
| `vmware` | VMware | `#607078` |
| `vodafone` | Vodafone | `#E60000` |
| `voelkner` | voelkner | `#94C125` |
| `void-linux` | Void Linux | `#478061` |
| `voip-ms` | VoIP.ms | `#E1382D` |
| `volkswagen` | Volkswagen | `#151F5D` |
| `volvo` | Volvo | `#003057` |
| `vonage` | Vonage | `#000000` |
| `voron-design` | Voron Design | `#ED3023` |
| `vowpal-wabbit` | Vowpal Wabbit | `#FF81F9` |
| `vox` | VOX | `#DA074A` |
| `vrchat` | VRChat | `#000000` |
| `vsco` | VSCO | `#000000` |
| `vscodium` | VSCodium | `#2F80ED` |
| `vtex` | VTEX | `#ED125F` |
| `vue-js` | Vue.js | `#4FC08D` |
| `vuetify` | Vuetify | `#1867C0` |
| `vueuse` | VueUse | `#41B883` |
| `vulkan` | Vulkan | `#A41E22` |
| `vultr` | Vultr | `#007BFC` |
| `vyond` | Vyond | `#D95E26` |
| `w3schools` | W3Schools | `#04AA6D` |
| `wacom` | Wacom | `#000000` |
| `wagmi` | Wagmi | `#000000` |
| `wagtail` | Wagtail | `#43B1B0` |
| `wails` | Wails | `#DF0000` |
| `wakatime` | WakaTime | `#000000` |
| `walkman` | WALKMAN | `#000000` |
| `wallabag` | Wallabag | `#3F6184` |
| `walletconnect` | WalletConnect | `#3B99FC` |
| `wantedly` | Wantedly | `#21BDDB` |
| `wappalyzer` | Wappalyzer | `#4608AD` |
| `warp` | Warp | `#01A4FF` |
| `wasabi` | Wasabi | `#01CD3E` |
| `wasmcloud` | wasmCloud | `#00BC8E` |
| `wasmer` | Wasmer | `#4946DD` |
| `watchtower` | Watchtower | `#416271` |
| `wattpad` | Wattpad | `#FF500A` |
| `wayland` | Wayland | `#FFBC00` |
| `waze` | Waze | `#33CCFF` |
| `wazirx` | WazirX | `#3067F0` |
| `wear-os` | Wear OS | `#4285F4` |
| `weasyl` | Weasyl | `#990000` |
| `web-awesome` | Web Awesome | `#F36944` |
| `web-de` | WEB.DE | `#FFD800` |
| `web3-js` | Web3.js | `#F16822` |
| `webassembly` | WebAssembly | `#654FF0` |
| `webauthn` | WebAuthn | `#3423A6` |
| `webcomponents-org` | webcomponents.org | `#29ABE2` |
| `webdriverio` | WebdriverIO | `#EA5906` |
| `webex` | Webex | `#000000` |
| `webflow` | Webflow | `#146EF5` |
| `webgl` | WebGL | `#990000` |
| `webgpu` | WebGPU | `#005A9C` |
| `weblate` | Weblate | `#2ECCAA` |
| `webmin` | Webmin | `#7DA0D0` |
| `webmoney` | WebMoney | `#036CB5` |
| `webpack` | Webpack | `#8DD6F9` |
| `webrtc` | WebRTC | `#333333` |
| `webstorm` | WebStorm | `#000000` |
| `webtoon` | WEBTOON | `#00D564` |
| `webtrees` | webtrees | `#2694E8` |
| `wechat` | WeChat | `#07C160` |
| `wegame` | WeGame | `#FAAB00` |
| `weights-and-biases` | Weights & Biases | `#FFBE00` |
| `welcome-to-the-jungle` | Welcome to the Jungle | `#FFCD00` |
| `wellfound` | Wellfound | `#000000` |
| `wells-fargo` | Wells Fargo | `#D71E28` |
| `wemo` | WEMO | `#72D44C` |
| `weread` | WeRead | `#37A7FF` |
| `western-union` | Western Union | `#FFDD00` |
| `wetransfer` | WeTransfer | `#409FFF` |
| `wezterm` | WezTerm | `#4E49EE` |
| `wgpu` | wgpu | `#40E0D0` |
| `what3words` | what3words | `#E11F26` |
| `whatsapp` | WhatsApp | `#25D366` |
| `when-i-work` | When I Work | `#51A33D` |
| `wiki-gg` | wiki.gg | `#FF1985` |
| `wiki-js` | Wiki.js | `#1976D2` |
| `wikibooks` | Wikibooks | `#006699` |
| `wikidata` | Wikidata | `#006699` |
| `wikimedia-commons` | Wikimedia Commons | `#006699` |
| `wikimedia-foundation` | Wikimedia Foundation | `#000000` |
| `wikipedia` | Wikipedia | `#000000` |
| `wikiquote` | Wikiquote | `#006699` |
| `wikisource` | Wikisource | `#006699` |
| `wikiversity` | Wikiversity | `#00649A` |
| `wikivoyage` | Wikivoyage | `#006699` |
| `winamp` | Winamp | `#F93821` |
| `windows` | Windows | none |
| `windsurf` | Windsurf | `#0B100F` |
| `wine` | Wine | `#800000` |
| `wipro` | Wipro | `#341C53` |
| `wire` | Wire | `#000000` |
| `wireguard` | WireGuard | `#88171A` |
| `wireshark` | Wireshark | `#1679A7` |
| `wise` | Wise | `#9FE870` |
| `wish` | Wish | `#32E476` |
| `wistia` | Wistia | `#58B7FE` |
| `wix` | Wix | `#0C6EFC` |
| `wizz-air` | Wizz Air | `#C6007E` |
| `wolfram` | Wolfram | `#DD1100` |
| `wolfram-language` | Wolfram Language | `#DD1100` |
| `wolfram-mathematica` | Wolfram Mathematica | `#DD1100` |
| `wondershare` | Wondershare | `#000000` |
| `wondershare-filmora` | Wondershare Filmora | `#07273D` |
| `woo` | Woo | `#873EFF` |
| `woocommerce` | WooCommerce | `#96588A` |
| `wordpress` | WordPress | `#21759B` |
| `workplace` | Workplace | `#4526CE` |
| `world-health-organization` | World Health Organization | `#0093D5` |
| `wp-engine` | WP Engine | `#0ECAD4` |
| `wp-rocket` | WP Rocket | `#F56640` |
| `wpexplorer` | WPExplorer | `#2563EB` |
| `write-as` | Write.as | `#5AC4EE` |
| `wwe` | WWE | `#000000` |
| `wwise` | Wwise | `#00549F` |
| `wxt` | WXT | `#67D55E` |
| `wykop` | Wykop | `#367DA9` |
| `wyze` | Wyze | `#1DF0BB` |
| `x` | X | `#000000` |
| `x-org` | X.Org | `#F28834` |
| `xampp` | XAMPP | `#FB7A24` |
| `xcode` | Xcode | `#147EFB` |
| `xda-developers` | XDA Developers | `#EA7100` |
| `xendit` | Xendit | `#4573FF` |
| `xero` | Xero | `#13B5EA` |
| `xfce` | XFCE | `#2284F2` |
| `xiaohongshu` | Xiaohongshu | `#FF2442` |
| `xiaomi` | Xiaomi | `#FF6900` |
| `xing` | Xing | `#006567` |
| `xml` | XML | `#005FAD` |
| `xmpp` | XMPP | `#002B5C` |
| `xo` | XO | `#5ED9C7` |
| `xrp` | XRP | `#25A768` |
| `xsplit` | XSplit | `#0095DE` |
| `xstate` | XState | `#2C3E50` |
| `xubuntu` | Xubuntu | `#0044AA` |
| `xyflow` | xyflow | `#1A192B` |
| `y-combinator` | Y Combinator | `#F0652F` |
| `yaak` | Yaak | `#814EDF` |
| `yabai` | yabai | `#00364B` |
| `yale` | Yale | `#FFD900` |
| `yamaha-corporation` | Yamaha Corporation | `#4B1E78` |
| `yamaha-motor-corporation` | Yamaha Motor Corporation | `#E60012` |
| `yaml` | YAML | `#CB171E` |
| `yandex-cloud` | Yandex Cloud | `#5282FF` |
| `yarn` | Yarn | `#2C8EBB` |
| `yelp` | Yelp | `#FF1A1A` |
| `yeti` | Yeti | `#00263C` |
| `yew` | Yew | `#009A5B` |
| `yii` | Yii | `#40B3D8` |
| `yoast` | Yoast | `#A61E69` |
| `yolo` | YOLO | `#111F68` |
| `youhodler` | YouHodler | `#546DF9` |
| `youtube` | YouTube | `#FF0000` |
| `youtube-gaming` | YouTube Gaming | `#FF0000` |
| `youtube-kids` | YouTube Kids | `#FF0000` |
| `youtube-music` | YouTube Music | `#FF0000` |
| `youtube-shorts` | YouTube Shorts | `#FF0000` |
| `youtube-studio` | YouTube Studio | `#FF0000` |
| `youtube-tv` | YouTube TV | `#FF0000` |
| `yr` | Yr | `#00B9F1` |
| `yubico` | Yubico | `#84BD00` |
| `yunohost` | YunoHost | `#000000` |
| `z-ai` | Z.ai | `#2D2D2D` |
| `zabka` | Żabka | `#006420` |
| `zaim` | Zaim | `#50A135` |
| `zalando` | Zalando | `#FF6900` |
| `zalo` | Zalo | `#0068FF` |
| `zap` | ZAP | `#00549E` |
| `zapier` | Zapier | `#FF4F00` |
| `zara` | Zara | `#000000` |
| `zazzle` | Zazzle | `#212121` |
| `zcash` | Zcash | `#F3B724` |
| `zcool` | ZCOOL | `#FFF200` |
| `zdf` | ZDF | `#FA7D19` |
| `zebpay` | ZebPay | `#2072EF` |
| `zebra-technologies` | Zebra Technologies | `#000000` |
| `zectrix` | ZecTrix | `#000000` |
| `zed-industries` | Zed Industries | `#084CCF` |
| `zelle` | Zelle | `#6D1ED4` |
| `zen-browser` | Zen Browser | `#F76F53` |
| `zend` | Zend | `#0679EA` |
| `zendesk` | Zendesk | `#03363D` |
| `zenn` | Zenn | `#3EA8FF` |
| `zenodo` | Zenodo | `#1682D4` |
| `zensar` | Zensar | `#000000` |
| `zensical` | Zensical | `#FFA656` |
| `zerodha` | Zerodha | `#387ED1` |
| `zerotier` | ZeroTier | `#FFB441` |
| `zettlr` | Zettlr | `#1CB27E` |
| `zhihu` | Zhihu | `#0084FF` |
| `zig` | Zig | `#F7A41D` |
| `zigbee` | Zigbee | `#EB0443` |
| `zigbee2mqtt` | Zigbee2MQTT | `#FFC135` |
| `ziggo` | Ziggo | `#F48C00` |
| `zilch` | Zilch | `#00D287` |
| `zilliz` | Zilliz | `#2858FF` |
| `zillow` | Zillow | `#006AFF` |
| `zincsearch` | ZincSearch | `#5BA37F` |
| `zingat` | Zingat | `#009CFB` |
| `zod` | Zod | `#408AFF` |
| `zoho` | Zoho | `#E42527` |
| `zoiper` | Zoiper | `#F47920` |
| `zola` | Zola | `#EAE7D6` |
| `zomato` | Zomato | `#E23744` |
| `zoom` | Zoom | `#0B5CFF` |
| `zorin` | Zorin | `#15A6F0` |
| `zotero` | Zotero | `#CC2936` |
| `zsh` | Zsh | `#F15A24` |
| `zulip` | Zulip | `#6492FE` |
| `zx` | zx | `#F11A7B` |
| `zyte` | Zyte | `#B02CCE` |

<!-- The end of the rows of lonely-chart/badges. -->

## History

| Date | What changed |
|---|---|
| 2026-12-12 | First written, with `lonely-chart/badges` 0.1.0, from the data of Simple Icons 16.40.0. |
