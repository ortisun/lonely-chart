---
title: "The catalog of the clouds' icons and the logos in color"
type: reference
area: reference
date: 2026-12-13
summary: "Every drawing of lonely-chart/aws, azure, gcp and brands, which keep their owners' colors and are trademarks outside the project's licenses: its identifier, its title and its tags."
---

# The catalog of the clouds' icons and the logos in color

This page lists every drawing of four asset sets whose drawings keep the colors their owners
draw them in:

| Set | What it holds | Drawings | Source |
|---|---|---|---|
| `lonely-chart/aws` | The AWS Architecture Icons: the icon of each service at 64, of each category, of each group and of each resource | 763 | [AWS](https://aws.amazon.com/architecture/icons/), release of 2026-07-31 |
| `lonely-chart/azure` | The Azure Architecture Icons: the icon of each service | 644 | [Microsoft](https://learn.microsoft.com/en-us/azure/architecture/icons/), V25 |
| `lonely-chart/gcp` | The Google Cloud icons: the icon of each product | 216 | [Google](https://cloud.google.com/icons), the package of 2021-10-15 |
| `lonely-chart/brands` | The logos of products in all their colors, and the icon alone where a logo has one | 2,085 | [gilbarbara/logos](https://github.com/gilbarbara/logos), of 2026-12-13 |

**These drawings are trademarks or product icons of their owners, and they are outside the
project's licenses**: the code of lonely-chart is under MIT and its content under CC0 1.0, and
these sets are under neither. The owner of the project chose to hold them in the repository and
took the risk of their owners' terms
([decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)).
The list is complete: `make assets` compares its rows with each set's manifest, in the same
order. How a document places a drawing, and the rules every set follows, are in
[the asset sets](assets.md#the-sets-that-keep-their-owners-colors).

## How to read an entry

Each row gives the identifier a document writes after the alias of the set, as
`asset: aws.aws-lambda`; the drawing's title, which is also what a screen reader says; and the
words the drawer finds it by. The first tags of each set name the cloud, and for AWS the kind
of icon: `service`, `resource`, `group` or `category`.

```yaml
imports:
  - {assets: lonely-chart/aws, version: 0.1.0}
  - {assets: lonely-chart/azure, version: 0.1.0}
views:
  - id: clouds
    kind: canvas
    appearances:
      - {id: handler, asset: aws.aws-lambda, at: [100, 100], size: [110, 110], text: AWS Lambda}
      - {id: hub, asset: azure.event-hubs, at: [400, 100], size: [110, 110], text: Azure Event Hubs}
```

A drawing of these sets is drawn in the colors of its file, never in the theme's, so it takes
no `color` and no `stroke-width` (`LCL-R061`). It stands on a plate only where none of its
colors has 1.5:1 against the canvas, as a black logo on the dark canvas: an icon carries its
own contrasts inside, so the orange of AWS stands on the light canvas as AWS draws it.

## What the import changed in the drawings

`tools/import_cloud.py` brings each file to the shapes the compiler reads, and leaves the
drawing as its owner draws it where it can:

*   **Each shape keeps its color**, its opacity and its rule of filling, written on the shape.
*   **A gradient is drawn in one color**, the mean of its stops. Azure draws most of its icons
    with gradients, so an icon of Azure is flatter here than in Azure's own pages.
*   **Clipping, masks and filters are left out.** They cut a shape or blur it; the import
    keeps the shapes whole. A shadow drawn by a filter is gone.
*   **The numbers of the paths are rounded** to a hundredth of a unit in a frame of 64 or
    more, a thousandth in a smaller one: far below a pixel at any size a story draws.
*   **Twelve files of gilbarbara/logos are left out**: ten that are larger than 100 KiB once
    their shapes are written out, and the two of Microsoft Copilot, which hold an image. The
    README of `libraries/assets/brands` names them.

## Before you publish a story with these drawings

*   **Read the owner's terms.** AWS publishes its icons for architecture diagrams and grants
    no other license; Microsoft permits its icons in architecture diagrams, training
    materials and documentation and reserves all other rights; Google states no terms on the
    page of its icons. Each set's `LICENSE` says what its source says.
*   **Show a drawing as it is drawn.** Each owner asks that its icons be shown in their
    colors, not cropped, flipped or rotated. lonely-chart never recolors them.
*   **Do not suggest an endorsement.** A drawing names a service or a product; a story that
    shows one does not speak for its owner.

## The drawings

### lonely-chart/aws 0.1.0

<!-- The rows of lonely-chart/aws, written by tools/import_cloud.py. -->

| Identifier | Drawing | Tags |
|---|---|---|
| `group-aws-account` | AWS Account (group) | aws, amazon, group, account |
| `group-aws-cloud-logo` | AWS Cloud Logo (group) | aws, amazon, group, cloud, logo |
| `group-aws-cloud` | AWS Cloud (group) | aws, amazon, group, cloud |
| `group-aws-iot-greengrass-deployment` | AWS IoT Greengrass Deployment (group) | aws, amazon, group, iot, greengrass, deployment |
| `group-auto-scaling-group` | Auto Scaling Group (group) | aws, amazon, group, auto, scaling |
| `group-corporate-data-center` | Corporate Data Center (group) | aws, amazon, group, corporate, data, center |
| `group-ec2-instance-contents` | EC2 Instance Contents (group) | aws, amazon, group, ec2, instance, contents |
| `group-private-subnet` | Private Subnet (group) | aws, amazon, group, private, subnet |
| `group-public-subnet` | Public Subnet (group) | aws, amazon, group, public, subnet |
| `group-region` | Region (group) | aws, amazon, group, region |
| `group-server-contents` | Server Contents (group) | aws, amazon, group, server, contents |
| `group-spot-fleet` | Spot Fleet (group) | aws, amazon, group, spot, fleet |
| `group-virtual-private-cloud-vpc` | Virtual Private Cloud VPC (group) | aws, amazon, group, virtual, private, cloud, vpc |
| `aws-clean-rooms` | AWS Clean Rooms | aws, amazon, service, analytics, clean, rooms |
| `aws-data-exchange` | AWS Data Exchange | aws, amazon, service, analytics, data, exchange |
| `aws-entity-resolution` | AWS Entity Resolution | aws, amazon, service, analytics, entity, resolution |
| `aws-glue-databrew` | AWS Glue DataBrew | aws, amazon, service, analytics, glue, databrew |
| `aws-glue` | AWS Glue | aws, amazon, service, analytics, glue |
| `aws-lake-formation` | AWS Lake Formation | aws, amazon, service, analytics, lake, formation |
| `amazon-athena` | Amazon Athena | aws, amazon, service, analytics, athena |
| `amazon-cloudsearch` | Amazon CloudSearch | aws, amazon, service, analytics, cloudsearch |
| `amazon-data-firehose` | Amazon Data Firehose | aws, amazon, service, analytics, data, firehose |
| `amazon-datazone` | Amazon DataZone | aws, amazon, service, analytics, datazone |
| `amazon-emr` | Amazon EMR | aws, amazon, service, analytics, emr |
| `amazon-finspace` | Amazon FinSpace | aws, amazon, service, analytics, finspace |
| `amazon-kinesis-data-streams` | Amazon Kinesis Data Streams | aws, amazon, service, analytics, kinesis, data, streams |
| `amazon-kinesis-video-streams` | Amazon Kinesis Video Streams | aws, amazon, service, analytics, kinesis, video, streams |
| `amazon-kinesis` | Amazon Kinesis | aws, amazon, service, analytics, kinesis |
| `amazon-managed-service-for-apache-flink` | Amazon Managed Service For Apache Flink | aws, amazon, service, analytics, managed, for, apache, flink |
| `amazon-managed-streaming-for-apache-kafka` | Amazon Managed Streaming For Apache Kafka | aws, amazon, service, analytics, managed, streaming, for, apache, kafka |
| `amazon-opensearch-service` | Amazon OpenSearch Service | aws, amazon, service, analytics, opensearch |
| `amazon-redshift` | Amazon Redshift | aws, amazon, service, analytics, redshift |
| `amazon-sagemaker` | Amazon SageMaker | aws, amazon, service, analytics, sagemaker |
| `aws-appsync` | AWS AppSync | aws, amazon, service, application, integration, appsync |
| `aws-b2b-data-interchange` | AWS B2B Data Interchange | aws, amazon, service, application, integration, b2b, data, interchange |
| `aws-express-workflows` | AWS Express Workflows | aws, amazon, service, application, integration, express, workflows |
| `aws-step-functions` | AWS Step Functions | aws, amazon, service, application, integration, step, functions |
| `amazon-appflow` | Amazon AppFlow | aws, amazon, service, application, integration, appflow |
| `amazon-eventbridge` | Amazon EventBridge | aws, amazon, service, application, integration, eventbridge |
| `amazon-mq` | Amazon MQ | aws, amazon, service, application, integration, mq |
| `amazon-managed-workflows-for-apache-airflow` | Amazon Managed Workflows For Apache Airflow | aws, amazon, service, application, integration, managed, workflows, for, apache, airflow |
| `amazon-simple-notification-service` | Amazon Simple Notification Service | aws, amazon, service, application, integration, simple, notification |
| `amazon-simple-queue-service` | Amazon Simple Queue Service | aws, amazon, service, application, integration, simple, queue |
| `aws-app-studio` | AWS App Studio | aws, amazon, service, artificial, intelligence, app, studio |
| `aws-deep-learning-amis` | AWS Deep Learning AMIs | aws, amazon, service, artificial, intelligence, deep, learning, amis |
| `aws-deep-learning-containers` | AWS Deep Learning Containers | aws, amazon, service, artificial, intelligence, deep, learning, containers |
| `aws-deepracer` | AWS DeepRacer | aws, amazon, service, artificial, intelligence, deepracer |
| `aws-elemental-inference` | AWS Elemental Inference | aws, amazon, service, artificial, intelligence, elemental, inference |
| `aws-healthimaging` | AWS HealthImaging | aws, amazon, service, artificial, intelligence, healthimaging |
| `aws-healthlake` | AWS HealthLake | aws, amazon, service, artificial, intelligence, healthlake |
| `aws-healthomics` | AWS HealthOmics | aws, amazon, service, artificial, intelligence, healthomics |
| `aws-healthscribe` | AWS HealthScribe | aws, amazon, service, artificial, intelligence, healthscribe |
| `aws-neuron` | AWS Neuron | aws, amazon, service, artificial, intelligence, neuron |
| `aws-panorama` | AWS Panorama | aws, amazon, service, artificial, intelligence, panorama |
| `amazon-augmented-ai-a2i` | Amazon Augmented AI A2I | aws, amazon, service, artificial, intelligence, augmented, ai, a2i |
| `amazon-bedrock-agentcore` | Amazon Bedrock AgentCore | aws, amazon, service, artificial, intelligence, bedrock, agentcore |
| `amazon-bedrock` | Amazon Bedrock | aws, amazon, service, artificial, intelligence, bedrock |
| `amazon-codeguru` | Amazon CodeGuru | aws, amazon, service, artificial, intelligence, codeguru |
| `amazon-codewhisperer` | Amazon CodeWhisperer | aws, amazon, service, artificial, intelligence, codewhisperer |
| `amazon-comprehend-medical` | Amazon Comprehend Medical | aws, amazon, service, artificial, intelligence, comprehend, medical |
| `amazon-comprehend` | Amazon Comprehend | aws, amazon, service, artificial, intelligence, comprehend |
| `amazon-devops-guru` | Amazon DevOps Guru | aws, amazon, service, artificial, intelligence, devops, guru |
| `amazon-elastic-inference` | Amazon Elastic Inference | aws, amazon, service, artificial, intelligence, elastic, inference |
| `amazon-forecast` | Amazon Forecast | aws, amazon, service, artificial, intelligence, forecast |
| `amazon-fraud-detector` | Amazon Fraud Detector | aws, amazon, service, artificial, intelligence, fraud, detector |
| `amazon-kendra` | Amazon Kendra | aws, amazon, service, artificial, intelligence, kendra |
| `amazon-lex` | Amazon Lex | aws, amazon, service, artificial, intelligence, lex |
| `amazon-lookout-for-equipment` | Amazon Lookout For Equipment | aws, amazon, service, artificial, intelligence, lookout, for, equipment |
| `amazon-lookout-for-vision` | Amazon Lookout For Vision | aws, amazon, service, artificial, intelligence, lookout, for, vision |
| `amazon-monitron` | Amazon Monitron | aws, amazon, service, artificial, intelligence, monitron |
| `amazon-nova` | Amazon Nova | aws, amazon, service, artificial, intelligence, nova |
| `amazon-personalize` | Amazon Personalize | aws, amazon, service, artificial, intelligence, personalize |
| `amazon-polly` | Amazon Polly | aws, amazon, service, artificial, intelligence, polly |
| `amazon-q` | Amazon Q | aws, amazon, service, artificial, intelligence, q |
| `amazon-rekognition` | Amazon Rekognition | aws, amazon, service, artificial, intelligence, rekognition |
| `amazon-sagemaker-ai` | Amazon SageMaker AI | aws, amazon, service, artificial, intelligence, sagemaker, ai |
| `amazon-sagemaker-ground-truth` | Amazon SageMaker Ground Truth | aws, amazon, service, artificial, intelligence, sagemaker, ground, truth |
| `amazon-sagemaker-studio-lab` | Amazon SageMaker Studio Lab | aws, amazon, service, artificial, intelligence, sagemaker, studio, lab |
| `amazon-textract` | Amazon Textract | aws, amazon, service, artificial, intelligence, textract |
| `amazon-transcribe` | Amazon Transcribe | aws, amazon, service, artificial, intelligence, transcribe |
| `amazon-translate` | Amazon Translate | aws, amazon, service, artificial, intelligence, translate |
| `apache-mxnet-on-aws` | Apache MXNet On AWS | aws, amazon, service, artificial, intelligence, apache, mxnet, on |
| `pytorch-on-aws` | PyTorch On AWS | aws, amazon, service, artificial, intelligence, pytorch, on |
| `tensorflow-on-aws` | TensorFlow On AWS | aws, amazon, service, artificial, intelligence, tensorflow, on |
| `amazon-managed-blockchain` | Amazon Managed Blockchain | aws, amazon, service, blockchain, managed |
| `aws-appfabric` | AWS AppFabric | aws, amazon, service, business, applications, appfabric |
| `aws-end-user-messaging` | AWS End User Messaging | aws, amazon, service, business, applications, end, user, messaging |
| `aws-supply-chain` | AWS Supply Chain | aws, amazon, service, business, applications, supply, chain |
| `aws-wickr` | AWS Wickr | aws, amazon, service, business, applications, wickr |
| `amazon-chime-sdk` | Amazon Chime SDK | aws, amazon, service, business, applications, chime, sdk |
| `amazon-chime` | Amazon Chime | aws, amazon, service, business, applications, chime |
| `amazon-connect` | Amazon Connect | aws, amazon, service, business, applications, connect |
| `amazon-pinpoint-apis` | Amazon Pinpoint APIs | aws, amazon, service, business, applications, pinpoint, apis |
| `amazon-pinpoint` | Amazon Pinpoint | aws, amazon, service, business, applications, pinpoint |
| `amazon-quick` | Amazon Quick | aws, amazon, service, business, applications, quick |
| `amazon-simple-email-service` | Amazon Simple Email Service | aws, amazon, service, business, applications, simple, email |
| `amazon-workdocs-sdk` | Amazon WorkDocs SDK | aws, amazon, service, business, applications, workdocs, sdk |
| `amazon-workdocs` | Amazon WorkDocs | aws, amazon, service, business, applications, workdocs |
| `amazon-workmail` | Amazon WorkMail | aws, amazon, service, business, applications, workmail |
| `aws-billing-conductor` | AWS Billing Conductor | aws, amazon, service, cloud, financial, management, billing, conductor |
| `aws-budgets` | AWS Budgets | aws, amazon, service, cloud, financial, management, budgets |
| `aws-cost-explorer` | AWS Cost Explorer | aws, amazon, service, cloud, financial, management, cost, explorer |
| `aws-cost-and-usage-report` | AWS Cost And Usage Report | aws, amazon, service, cloud, financial, management, cost, and, usage, report |
| `aws-finops-agent` | AWS FinOps Agent | aws, amazon, service, cloud, financial, management, finops, agent |
| `reserved-instance-reporting` | Reserved Instance Reporting | aws, amazon, service, cloud, financial, management, reserved, instance, reporting |
| `savings-plans` | Savings Plans | aws, amazon, service, cloud, financial, management, savings, plans |
| `aws-app-runner` | AWS App Runner | aws, amazon, service, compute, app, runner |
| `aws-batch` | AWS Batch | aws, amazon, service, compute, batch |
| `aws-compute-optimizer` | AWS Compute Optimizer | aws, amazon, service, compute, optimizer |
| `aws-elastic-beanstalk` | AWS Elastic Beanstalk | aws, amazon, service, compute, elastic, beanstalk |
| `aws-lambda` | AWS Lambda | aws, amazon, service, compute, lambda |
| `aws-local-zones` | AWS Local Zones | aws, amazon, service, compute, local, zones |
| `aws-nitro-enclaves` | AWS Nitro Enclaves | aws, amazon, service, compute, nitro, enclaves |
| `aws-outposts-family` | AWS Outposts Family | aws, amazon, service, compute, outposts, family |
| `aws-outposts-rack` | AWS Outposts Rack | aws, amazon, service, compute, outposts, rack |
| `aws-outposts-servers` | AWS Outposts Servers | aws, amazon, service, compute, outposts, servers |
| `aws-parallel-cluster` | AWS Parallel Cluster | aws, amazon, service, compute, parallel, cluster |
| `aws-parallel-computing-service` | AWS Parallel Computing Service | aws, amazon, service, compute, parallel, computing |
| `aws-serverless-application-repository` | AWS Serverless Application Repository | aws, amazon, service, compute, serverless, application, repository |
| `aws-simspace-weaver` | AWS SimSpace Weaver | aws, amazon, service, compute, simspace, weaver |
| `aws-wavelength` | AWS Wavelength | aws, amazon, service, compute, wavelength |
| `amazon-dcv` | Amazon DCV | aws, amazon, service, compute, dcv |
| `amazon-ec2-auto-scaling` | Amazon EC2 Auto Scaling | aws, amazon, service, compute, ec2, auto, scaling |
| `amazon-ec2-image-builder` | Amazon EC2 Image Builder | aws, amazon, service, compute, ec2, image, builder |
| `amazon-ec2` | Amazon EC2 | aws, amazon, service, compute, ec2 |
| `amazon-elastic-vmware-service` | Amazon Elastic VMware Service | aws, amazon, service, compute, elastic, vmware |
| `amazon-lightsail-for-research` | Amazon Lightsail For Research | aws, amazon, service, compute, lightsail, for, research |
| `amazon-lightsail` | Amazon Lightsail | aws, amazon, service, compute, lightsail |
| `bottlerocket` | Bottlerocket | aws, amazon, service, compute, bottlerocket |
| `elastic-fabric-adapter` | Elastic Fabric Adapter | aws, amazon, service, compute, elastic, fabric, adapter |
| `aws-fargate` | AWS Fargate | aws, amazon, service, containers, fargate |
| `amazon-ecs-anywhere` | Amazon ECS Anywhere | aws, amazon, service, containers, ecs, anywhere |
| `amazon-eks-anywhere` | Amazon EKS Anywhere | aws, amazon, service, containers, eks, anywhere |
| `amazon-eks-distro` | Amazon EKS Distro | aws, amazon, service, containers, eks, distro |
| `amazon-elastic-container-registry` | Amazon Elastic Container Registry | aws, amazon, service, containers, elastic, container, registry |
| `amazon-elastic-container-service` | Amazon Elastic Container Service | aws, amazon, service, containers, elastic, container |
| `amazon-elastic-kubernetes-service` | Amazon Elastic Kubernetes Service | aws, amazon, service, containers, elastic, kubernetes |
| `red-hat-openshift-service-on-aws` | Red Hat OpenShift Service On AWS | aws, amazon, service, containers, red, hat, openshift, on |
| `aws-activate` | AWS Activate | aws, amazon, service, customer, enablement, activate |
| `aws-iq` | AWS IQ | aws, amazon, service, customer, enablement, iq |
| `aws-managed-services` | AWS Managed Services | aws, amazon, service, customer, enablement, managed, services |
| `aws-professional-services` | AWS Professional Services | aws, amazon, service, customer, enablement, professional, services |
| `aws-support` | AWS Support | aws, amazon, service, customer, enablement, support |
| `aws-training-certification` | AWS Training Certification | aws, amazon, service, customer, enablement, training, certification |
| `aws-repost-private` | AWS rePost Private | aws, amazon, service, customer, enablement, repost, private |
| `aws-repost` | AWS rePost | aws, amazon, service, customer, enablement, repost |
| `aws-database-migration-service` | AWS Database Migration Service | aws, amazon, service, databases, database, migration |
| `amazon-aurora` | Amazon Aurora | aws, amazon, service, databases, aurora |
| `amazon-documentdb` | Amazon DocumentDB | aws, amazon, service, databases, documentdb |
| `amazon-dynamodb` | Amazon DynamoDB | aws, amazon, service, databases, dynamodb |
| `amazon-elasticache` | Amazon ElastiCache | aws, amazon, service, databases, elasticache |
| `amazon-keyspaces` | Amazon Keyspaces | aws, amazon, service, databases, keyspaces |
| `amazon-memorydb` | Amazon MemoryDB | aws, amazon, service, databases, memorydb |
| `amazon-neptune` | Amazon Neptune | aws, amazon, service, databases, neptune |
| `amazon-rds` | Amazon RDS | aws, amazon, service, databases, rds |
| `amazon-timestream` | Amazon Timestream | aws, amazon, service, databases, timestream |
| `oracle-database-at-aws` | Oracle Database At AWS | aws, amazon, service, databases, oracle, database, at |
| `aws-cloud-control-api` | AWS Cloud Control API | aws, amazon, service, developer, tools, cloud, control, api |
| `aws-cloud-development-kit` | AWS Cloud Development Kit | aws, amazon, service, developer, tools, cloud, development, kit |
| `aws-cloud9` | AWS Cloud9 | aws, amazon, service, developer, tools, cloud9 |
| `aws-cloudshell` | AWS CloudShell | aws, amazon, service, developer, tools, cloudshell |
| `aws-codeartifact` | AWS CodeArtifact | aws, amazon, service, developer, tools, codeartifact |
| `aws-codebuild` | AWS CodeBuild | aws, amazon, service, developer, tools, codebuild |
| `aws-codecommit` | AWS CodeCommit | aws, amazon, service, developer, tools, codecommit |
| `aws-codedeploy` | AWS CodeDeploy | aws, amazon, service, developer, tools, codedeploy |
| `aws-codepipeline` | AWS CodePipeline | aws, amazon, service, developer, tools, codepipeline |
| `aws-command-line-interface` | AWS Command Line Interface | aws, amazon, service, developer, tools, command, line, interface |
| `aws-fault-injection-service` | AWS Fault Injection Service | aws, amazon, service, developer, tools, fault, injection |
| `aws-infrastructure-composer` | AWS Infrastructure Composer | aws, amazon, service, developer, tools, infrastructure, composer |
| `aws-tools-and-sdks` | AWS Tools And SDKs | aws, amazon, service, developer, tools, and, sdks |
| `aws-x-ray` | AWS X Ray | aws, amazon, service, developer, tools, x, ray |
| `amazon-codecatalyst` | Amazon CodeCatalyst | aws, amazon, service, developer, tools, codecatalyst |
| `amazon-corretto` | Amazon Corretto | aws, amazon, service, developer, tools, corretto |
| `amazon-workspaces` | Amazon WorkSpaces | aws, amazon, service, end, user, computing, workspaces |
| `aws-amplify` | AWS Amplify | aws, amazon, service, front, end, web, mobile, amplify |
| `aws-device-farm` | AWS Device Farm | aws, amazon, service, front, end, web, mobile, device, farm |
| `amazon-location-service` | Amazon Location Service | aws, amazon, service, front, end, web, mobile, location |
| `amazon-gamelift-servers` | Amazon GameLift Servers | aws, amazon, service, games, gamelift, servers |
| `amazon-gamelift-streams` | Amazon GameLift Streams | aws, amazon, service, games, gamelift, streams |
| `open-3d-engine` | Open 3D Engine | aws, amazon, service, games, open, 3d, engine |
| `aws-marketplace-dark` | AWS Marketplace Dark | aws, amazon, service, general, icons, marketplace, dark |
| `aws-marketplace-light` | AWS Marketplace Light | aws, amazon, service, general, icons, marketplace, light |
| `aws-iot-core` | AWS IoT Core | aws, amazon, service, internet, of, things, iot, core |
| `aws-iot-device-defender` | AWS IoT Device Defender | aws, amazon, service, internet, of, things, iot, device, defender |
| `aws-iot-device-management` | AWS IoT Device Management | aws, amazon, service, internet, of, things, iot, device, management |
| `aws-iot-events` | AWS IoT Events | aws, amazon, service, internet, of, things, iot, events |
| `aws-iot-expresslink` | AWS IoT ExpressLink | aws, amazon, service, internet, of, things, iot, expresslink |
| `aws-iot-fleetwise` | AWS IoT FleetWise | aws, amazon, service, internet, of, things, iot, fleetwise |
| `aws-iot-greengrass` | AWS IoT Greengrass | aws, amazon, service, internet, of, things, iot, greengrass |
| `aws-iot-sitewise` | AWS IoT SiteWise | aws, amazon, service, internet, of, things, iot, sitewise |
| `aws-iot-twinmaker` | AWS IoT TwinMaker | aws, amazon, service, internet, of, things, iot, twinmaker |
| `freertos` | FreeRTOS | aws, amazon, service, internet, of, things, freertos |
| `aws-appconfig` | AWS AppConfig | aws, amazon, service, management, tools, appconfig |
| `aws-application-auto-scaling` | AWS Application Auto Scaling | aws, amazon, service, management, tools, application, auto, scaling |
| `aws-auto-scaling` | AWS Auto Scaling | aws, amazon, service, management, tools, auto, scaling |
| `aws-backint-agent` | AWS Backint Agent | aws, amazon, service, management, tools, backint, agent |
| `aws-chatbot` | AWS Chatbot | aws, amazon, service, management, tools, chatbot |
| `aws-cloudformation` | AWS CloudFormation | aws, amazon, service, management, tools, cloudformation |
| `aws-cloudtrail` | AWS CloudTrail | aws, amazon, service, management, tools, cloudtrail |
| `aws-compute-optimizer-2` | AWS Compute Optimizer | aws, amazon, service, management, tools, compute, optimizer |
| `aws-config` | AWS Config | aws, amazon, service, management, tools, config |
| `aws-console-mobile-application` | AWS Console Mobile Application | aws, amazon, service, management, tools, console, mobile, application |
| `aws-control-tower` | AWS Control Tower | aws, amazon, service, management, tools, control, tower |
| `aws-devops-agent` | AWS DevOps Agent | aws, amazon, service, management, tools, devops, agent |
| `aws-distro-for-opentelemetry` | AWS Distro For OpenTelemetry | aws, amazon, service, management, tools, distro, for, opentelemetry |
| `aws-health-dashboard` | AWS Health Dashboard | aws, amazon, service, management, tools, health, dashboard |
| `aws-launch-wizard` | AWS Launch Wizard | aws, amazon, service, management, tools, launch, wizard |
| `aws-license-manager` | AWS License Manager | aws, amazon, service, management, tools, license, manager |
| `aws-management-console` | AWS Management Console | aws, amazon, service, management, tools, console |
| `aws-organizations` | AWS Organizations | aws, amazon, service, management, tools, organizations |
| `aws-partner-central` | AWS Partner Central | aws, amazon, service, management, tools, partner, central |
| `aws-proton` | AWS Proton | aws, amazon, service, management, tools, proton |
| `aws-resilience-hub` | AWS Resilience Hub | aws, amazon, service, management, tools, resilience, hub |
| `aws-resource-explorer` | AWS Resource Explorer | aws, amazon, service, management, tools, resource, explorer |
| `aws-service-catalog` | AWS Service Catalog | aws, amazon, service, management, tools, catalog |
| `aws-service-management-connector` | AWS Service Management Connector | aws, amazon, service, management, tools, connector |
| `aws-sustainability` | AWS Sustainability | aws, amazon, service, management, tools, sustainability |
| `aws-systems-manager` | AWS Systems Manager | aws, amazon, service, management, tools, systems, manager |
| `aws-telco-network-builder` | AWS Telco Network Builder | aws, amazon, service, management, tools, telco, network, builder |
| `aws-trusted-advisor` | AWS Trusted Advisor | aws, amazon, service, management, tools, trusted, advisor |
| `aws-user-notifications` | AWS User Notifications | aws, amazon, service, management, tools, user, notifications |
| `aws-well-architected-tool` | AWS Well Architected Tool | aws, amazon, service, management, tools, well, architected, tool |
| `amazon-cloudwatch` | Amazon CloudWatch | aws, amazon, service, management, tools, cloudwatch |
| `amazon-managed-grafana` | Amazon Managed Grafana | aws, amazon, service, management, tools, managed, grafana |
| `amazon-managed-service-for-prometheus` | Amazon Managed Service For Prometheus | aws, amazon, service, management, tools, managed, for, prometheus |
| `aws-deadline-cloud` | AWS Deadline Cloud | aws, amazon, service, media, services, deadline, cloud |
| `aws-elemental-appliances-and-software` | AWS Elemental Appliances & Software | aws, amazon, service, media, services, elemental, appliances, software |
| `aws-elemental-conductor` | AWS Elemental Conductor | aws, amazon, service, media, services, elemental, conductor |
| `aws-elemental-delta` | AWS Elemental Delta | aws, amazon, service, media, services, elemental, delta |
| `aws-elemental-link` | AWS Elemental Link | aws, amazon, service, media, services, elemental, link |
| `aws-elemental-live` | AWS Elemental Live | aws, amazon, service, media, services, elemental, live |
| `aws-elemental-mediaconnect` | AWS Elemental MediaConnect | aws, amazon, service, media, services, elemental, mediaconnect |
| `aws-elemental-mediaconvert` | AWS Elemental MediaConvert | aws, amazon, service, media, services, elemental, mediaconvert |
| `aws-elemental-medialive` | AWS Elemental MediaLive | aws, amazon, service, media, services, elemental, medialive |
| `aws-elemental-mediapackage` | AWS Elemental MediaPackage | aws, amazon, service, media, services, elemental, mediapackage |
| `aws-elemental-mediastore` | AWS Elemental MediaStore | aws, amazon, service, media, services, elemental, mediastore |
| `aws-elemental-mediatailor` | AWS Elemental MediaTailor | aws, amazon, service, media, services, elemental, mediatailor |
| `aws-elemental-server` | AWS Elemental Server | aws, amazon, service, media, services, elemental, server |
| `aws-thinkbox-deadline` | AWS Thinkbox Deadline | aws, amazon, service, media, services, thinkbox, deadline |
| `aws-thinkbox-frost` | AWS Thinkbox Frost | aws, amazon, service, media, services, thinkbox, frost |
| `aws-thinkbox-krakatoa` | AWS Thinkbox Krakatoa | aws, amazon, service, media, services, thinkbox, krakatoa |
| `aws-thinkbox-stoke` | AWS Thinkbox Stoke | aws, amazon, service, media, services, thinkbox, stoke |
| `aws-thinkbox-xmesh` | AWS Thinkbox XMesh | aws, amazon, service, media, services, thinkbox, xmesh |
| `amazon-interactive-video-service` | Amazon Interactive Video Service | aws, amazon, service, media, services, interactive, video |
| `amazon-kinesis-video-streams-2` | Amazon Kinesis Video Streams | aws, amazon, service, media, services, kinesis, video, streams |
| `aws-application-discovery-service` | AWS Application Discovery Service | aws, amazon, service, migration, modernization, application, discovery |
| `aws-application-migration-service` | AWS Application Migration Service | aws, amazon, service, migration, modernization, application |
| `aws-data-transfer-terminal` | AWS Data Transfer Terminal | aws, amazon, service, migration, modernization, data, transfer, terminal |
| `aws-datasync` | AWS DataSync | aws, amazon, service, migration, modernization, datasync |
| `aws-mainframe-modernization` | AWS Mainframe Modernization | aws, amazon, service, migration, modernization, mainframe |
| `aws-migration-evaluator` | AWS Migration Evaluator | aws, amazon, service, migration, modernization, evaluator |
| `aws-transfer-family` | AWS Transfer Family | aws, amazon, service, migration, modernization, transfer, family |
| `aws-transform` | AWS Transform | aws, amazon, service, migration, modernization, transform |
| `aws-app-mesh` | AWS App Mesh | aws, amazon, service, networking, content, delivery, app, mesh |
| `aws-client-vpn` | AWS Client VPN | aws, amazon, service, networking, content, delivery, client, vpn |
| `aws-cloud-map` | AWS Cloud Map | aws, amazon, service, networking, content, delivery, cloud, map |
| `aws-cloud-wan` | AWS Cloud WAN | aws, amazon, service, networking, content, delivery, cloud, wan |
| `aws-direct-connect` | AWS Direct Connect | aws, amazon, service, networking, content, delivery, direct, connect |
| `aws-global-accelerator` | AWS Global Accelerator | aws, amazon, service, networking, content, delivery, global, accelerator |
| `aws-interconnect` | AWS Interconnect | aws, amazon, service, networking, content, delivery, interconnect |
| `aws-privatelink` | AWS PrivateLink | aws, amazon, service, networking, content, delivery, privatelink |
| `aws-rtb-fabric` | AWS RTB Fabric | aws, amazon, service, networking, content, delivery, rtb, fabric |
| `aws-site-to-site-vpn` | AWS Site To Site VPN | aws, amazon, service, networking, content, delivery, site, to, vpn |
| `aws-transit-gateway` | AWS Transit Gateway | aws, amazon, service, networking, content, delivery, transit, gateway |
| `aws-verified-access` | AWS Verified Access | aws, amazon, service, networking, content, delivery, verified, access |
| `amazon-api-gateway` | Amazon API Gateway | aws, amazon, service, networking, content, delivery, api, gateway |
| `amazon-application-recovery-controller` | Amazon Application Recovery Controller | aws, amazon, service, networking, content, delivery, application, recovery, controller |
| `amazon-cloudfront` | Amazon CloudFront | aws, amazon, service, networking, content, delivery, cloudfront |
| `amazon-route-53` | Amazon Route 53 | aws, amazon, service, networking, content, delivery, route |
| `amazon-vpc-lattice` | Amazon VPC Lattice | aws, amazon, service, networking, content, delivery, vpc, lattice |
| `amazon-virtual-private-cloud` | Amazon Virtual Private Cloud | aws, amazon, service, networking, content, delivery, virtual, private, cloud |
| `elastic-load-balancing` | Elastic Load Balancing | aws, amazon, service, networking, content, delivery, elastic, load, balancing |
| `amazon-braket` | Amazon Braket | aws, amazon, service, quantum, technologies, braket |
| `aws-ground-station` | AWS Ground Station | aws, amazon, service, satellite, ground, station |
| `aws-artifact` | AWS Artifact | aws, amazon, service, security, identity, artifact |
| `aws-audit-manager` | AWS Audit Manager | aws, amazon, service, security, identity, audit, manager |
| `aws-certificate-manager` | AWS Certificate Manager | aws, amazon, service, security, identity, certificate, manager |
| `aws-cloudhsm` | AWS CloudHSM | aws, amazon, service, security, identity, cloudhsm |
| `aws-directory-service` | AWS Directory Service | aws, amazon, service, security, identity, directory |
| `aws-firewall-manager` | AWS Firewall Manager | aws, amazon, service, security, identity, firewall, manager |
| `aws-iam-identity-center` | AWS IAM Identity Center | aws, amazon, service, security, identity, iam, center |
| `aws-identity-and-access-management` | AWS Identity And Access Management | aws, amazon, service, security, identity, and, access, management |
| `aws-key-management-service` | AWS Key Management Service | aws, amazon, service, security, identity, key, management |
| `aws-network-firewall` | AWS Network Firewall | aws, amazon, service, security, identity, network, firewall |
| `aws-payment-cryptography` | AWS Payment Cryptography | aws, amazon, service, security, identity, payment, cryptography |
| `aws-private-certificate-authority` | AWS Private Certificate Authority | aws, amazon, service, security, identity, private, certificate, authority |
| `aws-resource-access-manager` | AWS Resource Access Manager | aws, amazon, service, security, identity, resource, access, manager |
| `aws-secrets-manager` | AWS Secrets Manager | aws, amazon, service, security, identity, secrets, manager |
| `aws-security-agent` | AWS Security Agent | aws, amazon, service, security, identity, agent |
| `aws-security-hub` | AWS Security Hub | aws, amazon, service, security, identity, hub |
| `aws-security-incident-response` | AWS Security Incident Response | aws, amazon, service, security, identity, incident, response |
| `aws-shield` | AWS Shield | aws, amazon, service, security, identity, shield |
| `aws-signer` | AWS Signer | aws, amazon, service, security, identity, signer |
| `aws-waf` | AWS WAF | aws, amazon, service, security, identity, waf |
| `amazon-cloud-directory` | Amazon Cloud Directory | aws, amazon, service, security, identity, cloud, directory |
| `amazon-cognito` | Amazon Cognito | aws, amazon, service, security, identity, cognito |
| `amazon-detective` | Amazon Detective | aws, amazon, service, security, identity, detective |
| `amazon-guardduty` | Amazon GuardDuty | aws, amazon, service, security, identity, guardduty |
| `amazon-inspector` | Amazon Inspector | aws, amazon, service, security, identity, inspector |
| `amazon-macie` | Amazon Macie | aws, amazon, service, security, identity, macie |
| `amazon-security-lake` | Amazon Security Lake | aws, amazon, service, security, identity, lake |
| `amazon-verified-permissions` | Amazon Verified Permissions | aws, amazon, service, security, identity, verified, permissions |
| `aws-backup` | AWS Backup | aws, amazon, service, storage, backup |
| `aws-elastic-disaster-recovery` | AWS Elastic Disaster Recovery | aws, amazon, service, storage, elastic, disaster, recovery |
| `aws-snowball-edge` | AWS Snowball Edge | aws, amazon, service, storage, snowball, edge |
| `aws-snowball` | AWS Snowball | aws, amazon, service, storage, snowball |
| `aws-storage-gateway` | AWS Storage Gateway | aws, amazon, service, storage, gateway |
| `amazon-efs` | Amazon EFS | aws, amazon, service, storage, efs |
| `amazon-elastic-block-store` | Amazon Elastic Block Store | aws, amazon, service, storage, elastic, block, store |
| `amazon-fsx-for-lustre` | Amazon FSx For Lustre | aws, amazon, service, storage, fsx, for, lustre |
| `amazon-fsx-for-netapp-ontap` | Amazon FSx For NetApp ONTAP | aws, amazon, service, storage, fsx, for, netapp, ontap |
| `amazon-fsx-for-openzfs` | Amazon FSx For OpenZFS | aws, amazon, service, storage, fsx, for, openzfs |
| `amazon-fsx-for-wfs` | Amazon FSx For WFS | aws, amazon, service, storage, fsx, for, wfs |
| `amazon-fsx` | Amazon FSx | aws, amazon, service, storage, fsx |
| `amazon-file-cache` | Amazon File Cache | aws, amazon, service, storage, file, cache |
| `amazon-s3-on-outposts` | Amazon S3 On Outposts | aws, amazon, service, storage, s3, on, outposts |
| `amazon-simple-storage-service-glacier` | Amazon Simple Storage Service Glacier | aws, amazon, service, storage, simple, glacier |
| `amazon-simple-storage-service` | Amazon Simple Storage Service | aws, amazon, service, storage, simple |
| `category-analytics` | Analytics (category) | aws, amazon, category, analytics |
| `category-application-integration` | Application Integration (category) | aws, amazon, category, application, integration |
| `category-artificial-intelligence` | Artificial Intelligence (category) | aws, amazon, category, artificial, intelligence |
| `category-blockchain` | Blockchain (category) | aws, amazon, category, blockchain |
| `category-business-applications` | Business Applications (category) | aws, amazon, category, business, applications |
| `category-cloud-financial-management` | Cloud Financial Management (category) | aws, amazon, category, cloud, financial, management |
| `category-compute` | Compute (category) | aws, amazon, category, compute |
| `category-containers` | Containers (category) | aws, amazon, category, containers |
| `category-customer-enablement` | Customer Enablement (category) | aws, amazon, category, customer, enablement |
| `category-customer-experience` | Customer Experience (category) | aws, amazon, category, customer, experience |
| `category-databases` | Databases (category) | aws, amazon, category, databases |
| `category-developer-tools` | Developer Tools (category) | aws, amazon, category, developer, tools |
| `category-end-user-computing` | End User Computing (category) | aws, amazon, category, end, user, computing |
| `category-front-end-web-mobile` | Front End Web Mobile (category) | aws, amazon, category, front, end, web, mobile |
| `category-games` | Games (category) | aws, amazon, category, games |
| `category-internet-of-things` | Internet Of Things (category) | aws, amazon, category, internet, of, things |
| `category-management-tools` | Management Tools (category) | aws, amazon, category, management, tools |
| `category-media-services` | Media Services (category) | aws, amazon, category, media, services |
| `category-migration-modernization` | Migration Modernization (category) | aws, amazon, category, migration, modernization |
| `category-multicloud-and-hybrid` | Multicloud And Hybrid (category) | aws, amazon, category, multicloud, and, hybrid |
| `category-networking-content-delivery` | Networking Content Delivery (category) | aws, amazon, category, networking, content, delivery |
| `category-quantum-technologies` | Quantum Technologies (category) | aws, amazon, category, quantum, technologies |
| `category-satellite` | Satellite (category) | aws, amazon, category, satellite |
| `category-security-identity` | Security Identity (category) | aws, amazon, category, security, identity |
| `category-serverless` | Serverless (category) | aws, amazon, category, serverless |
| `category-storage` | Storage (category) | aws, amazon, category, storage |
| `aws-data-exchange-for-apis` | AWS Data Exchange For APIs | aws, amazon, resource, analytics, data, exchange, for, apis |
| `aws-glue-aws-glue-for-ray` | AWS Glue AWS Glue For Ray | aws, amazon, resource, analytics, glue, for, ray |
| `aws-glue-crawler` | AWS Glue Crawler | aws, amazon, resource, analytics, glue, crawler |
| `aws-glue-data-catalog` | AWS Glue Data Catalog | aws, amazon, resource, analytics, glue, data, catalog |
| `aws-glue-data-quality` | AWS Glue Data Quality | aws, amazon, resource, analytics, glue, data, quality |
| `aws-lake-formation-data-lake` | AWS Lake Formation Data Lake | aws, amazon, resource, analytics, lake, formation, data |
| `amazon-athena-data-source-connectors` | Amazon Athena Data Source Connectors | aws, amazon, resource, analytics, athena, data, source, connectors |
| `amazon-cloudsearch-search-documents` | Amazon CloudSearch Search Documents | aws, amazon, resource, analytics, cloudsearch, search, documents |
| `amazon-datazone-business-data-catalog` | Amazon DataZone Business Data Catalog | aws, amazon, resource, analytics, datazone, business, data, catalog |
| `amazon-datazone-data-portal` | Amazon DataZone Data Portal | aws, amazon, resource, analytics, datazone, data, portal |
| `amazon-datazone-data-projects` | Amazon DataZone Data Projects | aws, amazon, resource, analytics, datazone, data, projects |
| `amazon-emr-cluster` | Amazon EMR Cluster | aws, amazon, resource, analytics, emr, cluster |
| `amazon-emr-emr-engine` | Amazon EMR EMR Engine | aws, amazon, resource, analytics, emr, engine |
| `amazon-emr-hdfs-cluster` | Amazon EMR HDFS Cluster | aws, amazon, resource, analytics, emr, hdfs, cluster |
| `amazon-msk-amazon-msk-connect` | Amazon MSK Amazon MSK Connect | aws, amazon, resource, analytics, msk, connect |
| `amazon-opensearch-service-cluster-administrator-node` | Amazon OpenSearch Service Cluster Administrator Node | aws, amazon, resource, analytics, opensearch, service, cluster, administrator, node |
| `amazon-opensearch-service-data-node` | Amazon OpenSearch Service Data Node | aws, amazon, resource, analytics, opensearch, service, data, node |
| `amazon-opensearch-service-index` | Amazon OpenSearch Service Index | aws, amazon, resource, analytics, opensearch, service, index |
| `amazon-opensearch-service-observability` | Amazon OpenSearch Service Observability | aws, amazon, resource, analytics, opensearch, service, observability |
| `amazon-opensearch-service-opensearch-dashboards` | Amazon OpenSearch Service OpenSearch Dashboards | aws, amazon, resource, analytics, opensearch, service, dashboards |
| `amazon-opensearch-service-opensearch-ingestion` | Amazon OpenSearch Service OpenSearch Ingestion | aws, amazon, resource, analytics, opensearch, service, ingestion |
| `amazon-opensearch-service-traces` | Amazon OpenSearch Service Traces | aws, amazon, resource, analytics, opensearch, service, traces |
| `amazon-opensearch-service-ultrawarm-node` | Amazon OpenSearch Service UltraWarm Node | aws, amazon, resource, analytics, opensearch, service, ultrawarm, node |
| `amazon-redshift-auto-copy` | Amazon Redshift Auto Copy | aws, amazon, resource, analytics, redshift, auto, copy |
| `amazon-redshift-data-sharing-governance` | Amazon Redshift Data Sharing Governance | aws, amazon, resource, analytics, redshift, data, sharing, governance |
| `amazon-redshift-dense-compute-node` | Amazon Redshift Dense Compute Node | aws, amazon, resource, analytics, redshift, dense, compute, node |
| `amazon-redshift-dense-storage-node` | Amazon Redshift Dense Storage Node | aws, amazon, resource, analytics, redshift, dense, storage, node |
| `amazon-redshift-ml` | Amazon Redshift ML | aws, amazon, resource, analytics, redshift, ml |
| `amazon-redshift-query-editor-v2-0` | Amazon Redshift Query Editor V2.0 | aws, amazon, resource, analytics, redshift, query, editor, v2 |
| `amazon-redshift-ra3` | Amazon Redshift RA3 | aws, amazon, resource, analytics, redshift, ra3 |
| `amazon-redshift-streaming-ingestion` | Amazon Redshift Streaming Ingestion | aws, amazon, resource, analytics, redshift, streaming, ingestion |
| `amazon-eventbridge-event` | Amazon EventBridge Event | aws, amazon, resource, application, integration, eventbridge, event |
| `amazon-eventbridge-custom-event-bus` | Amazon EventBridge Custom Event Bus | aws, amazon, resource, application, integration, eventbridge, custom, event, bus |
| `amazon-eventbridge-default-event-bus` | Amazon EventBridge Default Event Bus | aws, amazon, resource, application, integration, eventbridge, default, event, bus |
| `amazon-eventbridge-pipes` | Amazon EventBridge Pipes | aws, amazon, resource, application, integration, eventbridge, pipes |
| `amazon-eventbridge-rule` | Amazon EventBridge Rule | aws, amazon, resource, application, integration, eventbridge, rule |
| `amazon-eventbridge-saas-partner-event` | Amazon EventBridge Saas Partner Event | aws, amazon, resource, application, integration, eventbridge, saas, partner, event |
| `amazon-eventbridge-scheduler` | Amazon EventBridge Scheduler | aws, amazon, resource, application, integration, eventbridge, scheduler |
| `amazon-eventbridge-schema-registry` | Amazon EventBridge Schema Registry | aws, amazon, resource, application, integration, eventbridge, schema, registry |
| `amazon-eventbridge-schema` | Amazon EventBridge Schema | aws, amazon, resource, application, integration, eventbridge, schema |
| `amazon-mq-broker` | Amazon MQ Broker | aws, amazon, resource, application, integration, mq, broker |
| `amazon-simple-notification-service-email-notification` | Amazon Simple Notification Service Email Notification | aws, amazon, resource, application, integration, simple, notification, service, email |
| `amazon-simple-notification-service-http-notification` | Amazon Simple Notification Service HTTP Notification | aws, amazon, resource, application, integration, simple, notification, service, http |
| `amazon-simple-notification-service-topic` | Amazon Simple Notification Service Topic | aws, amazon, resource, application, integration, simple, notification, service, topic |
| `amazon-simple-queue-service-message` | Amazon Simple Queue Service Message | aws, amazon, resource, application, integration, simple, queue, service, message |
| `amazon-simple-queue-service-queue` | Amazon Simple Queue Service Queue | aws, amazon, resource, application, integration, simple, queue, service |
| `amazon-devops-guru-insights` | Amazon DevOps Guru Insights | aws, amazon, resource, artificial, intelligence, devops, guru, insights |
| `amazon-rekognition-image` | Amazon Rekognition Image | aws, amazon, resource, artificial, intelligence, rekognition, image |
| `amazon-rekognition-video` | Amazon Rekognition Video | aws, amazon, resource, artificial, intelligence, rekognition, video |
| `amazon-sagemaker-ai-canvas` | Amazon SageMaker AI Canvas | aws, amazon, resource, artificial, intelligence, sagemaker, ai, canvas |
| `amazon-sagemaker-ai-geospatial-ml` | Amazon SageMaker AI Geospatial ML | aws, amazon, resource, artificial, intelligence, sagemaker, ai, geospatial, ml |
| `amazon-sagemaker-ai-model` | Amazon SageMaker AI Model | aws, amazon, resource, artificial, intelligence, sagemaker, ai, model |
| `amazon-sagemaker-ai-notebook` | Amazon SageMaker AI Notebook | aws, amazon, resource, artificial, intelligence, sagemaker, ai, notebook |
| `amazon-sagemaker-ai-shadow-testing` | Amazon SageMaker AI Shadow Testing | aws, amazon, resource, artificial, intelligence, sagemaker, ai, shadow, testing |
| `amazon-sagemaker-ai-train` | Amazon SageMaker AI Train | aws, amazon, resource, artificial, intelligence, sagemaker, ai, train |
| `amazon-textract-analyze-lending` | Amazon Textract Analyze Lending | aws, amazon, resource, artificial, intelligence, textract, analyze, lending |
| `amazon-managed-blockchain-blockchain` | Amazon Managed Blockchain Blockchain | aws, amazon, resource, blockchain, managed |
| `amazon-pinpoint-journey` | Amazon Pinpoint Journey | aws, amazon, resource, business, applications, pinpoint, journey |
| `amazon-simple-email-service-email` | Amazon Simple Email Service Email | aws, amazon, resource, business, applications, simple, email, service |
| `aws-elastic-beanstalk-application` | AWS Elastic Beanstalk Application | aws, amazon, resource, compute, elastic, beanstalk, application |
| `aws-elastic-beanstalk-deployment` | AWS Elastic Beanstalk Deployment | aws, amazon, resource, compute, elastic, beanstalk, deployment |
| `aws-lambda-lambda-function` | AWS Lambda Lambda Function | aws, amazon, resource, compute, lambda, function |
| `amazon-ec2-ami` | Amazon EC2 AMI | aws, amazon, resource, compute, ec2, ami |
| `amazon-ec2-aws-microservice-extractor-for-net` | Amazon EC2 AWS Microservice Extractor For .NET | aws, amazon, resource, compute, ec2, microservice, extractor, for, net |
| `amazon-ec2-auto-scaling-2` | Amazon EC2 Auto Scaling | aws, amazon, resource, compute, ec2, auto, scaling |
| `amazon-ec2-db-instance` | Amazon EC2 DB Instance | aws, amazon, resource, compute, ec2, db, instance |
| `amazon-ec2-elastic-ip-address` | Amazon EC2 Elastic IP Address | aws, amazon, resource, compute, ec2, elastic, ip, address |
| `amazon-ec2-instance-with-cloudwatch` | Amazon EC2 Instance With CloudWatch | aws, amazon, resource, compute, ec2, instance, with, cloudwatch |
| `amazon-ec2-instance` | Amazon EC2 Instance | aws, amazon, resource, compute, ec2, instance |
| `amazon-ec2-instances` | Amazon EC2 Instances | aws, amazon, resource, compute, ec2, instances |
| `amazon-ec2-rescue` | Amazon EC2 Rescue | aws, amazon, resource, compute, ec2, rescue |
| `amazon-ec2-spot-instance` | Amazon EC2 Spot Instance | aws, amazon, resource, compute, ec2, spot, instance |
| `amazon-elastic-container-registry-image` | Amazon Elastic Container Registry Image | aws, amazon, resource, containers, elastic, container, registry, image |
| `amazon-elastic-container-registry-registry` | Amazon Elastic Container Registry Registry | aws, amazon, resource, containers, elastic, container, registry |
| `amazon-elastic-container-service-container-1` | Amazon Elastic Container Service Container 1 | aws, amazon, resource, containers, elastic, container, service |
| `amazon-elastic-container-service-container-2` | Amazon Elastic Container Service Container 2 | aws, amazon, resource, containers, elastic, container, service |
| `amazon-elastic-container-service-container-3` | Amazon Elastic Container Service Container 3 | aws, amazon, resource, containers, elastic, container, service |
| `amazon-elastic-container-service-copiiot-cli` | Amazon Elastic Container Service CopiIoT CLI | aws, amazon, resource, containers, elastic, container, service, copiiot, cli |
| `amazon-elastic-container-service-ecs-service-connect` | Amazon Elastic Container Service ECS Service Connect | aws, amazon, resource, containers, elastic, container, service, ecs, connect |
| `amazon-elastic-container-service-service` | Amazon Elastic Container Service Service | aws, amazon, resource, containers, elastic, container, service |
| `amazon-elastic-container-service-task` | Amazon Elastic Container Service Task | aws, amazon, resource, containers, elastic, container, service, task |
| `amazon-elastic-kubernetes-service-eks-on-outposts` | Amazon Elastic Kubernetes Service EKS On Outposts | aws, amazon, resource, containers, elastic, kubernetes, service, eks, on, outposts |
| `aws-database-migration-service-database-migration-workflow-or-job` | AWS Database Migration Service Database Migration Workflow Or Job | aws, amazon, resource, databases, database, migration, service, workflow, or, job |
| `amazon-aurora-instance` | Amazon Aurora Instance | aws, amazon, resource, databases, aurora, instance |
| `amazon-aurora-mariadb-instance-alternate` | Amazon Aurora MariaDB Instance Alternate | aws, amazon, resource, databases, aurora, mariadb, instance, alternate |
| `amazon-aurora-mariadb-instance` | Amazon Aurora MariaDB Instance | aws, amazon, resource, databases, aurora, mariadb, instance |
| `amazon-aurora-mysql-instance-alternate` | Amazon Aurora MySQL Instance Alternate | aws, amazon, resource, databases, aurora, mysql, instance, alternate |
| `amazon-aurora-mysql-instance` | Amazon Aurora MySQL Instance | aws, amazon, resource, databases, aurora, mysql, instance |
| `amazon-aurora-oracle-instance-alternate` | Amazon Aurora Oracle Instance Alternate | aws, amazon, resource, databases, aurora, oracle, instance, alternate |
| `amazon-aurora-oracle-instance` | Amazon Aurora Oracle Instance | aws, amazon, resource, databases, aurora, oracle, instance |
| `amazon-aurora-piops-instance` | Amazon Aurora PIOPS Instance | aws, amazon, resource, databases, aurora, piops, instance |
| `amazon-aurora-postgresql-instance-alternate` | Amazon Aurora PostgreSQL Instance Alternate | aws, amazon, resource, databases, aurora, postgresql, instance, alternate |
| `amazon-aurora-postgresql-instance` | Amazon Aurora PostgreSQL Instance | aws, amazon, resource, databases, aurora, postgresql, instance |
| `amazon-aurora-sql-server-instance-alternate` | Amazon Aurora SQL Server Instance Alternate | aws, amazon, resource, databases, aurora, sql, server, instance, alternate |
| `amazon-aurora-sql-server-instance` | Amazon Aurora SQL Server Instance | aws, amazon, resource, databases, aurora, sql, server, instance |
| `amazon-aurora-amazon-aurora-instance-alternate` | Amazon Aurora Amazon Aurora Instance Alternate | aws, amazon, resource, databases, aurora, instance, alternate |
| `amazon-aurora-amazon-rds-instance-aternate` | Amazon Aurora Amazon RDS Instance Aternate | aws, amazon, resource, databases, aurora, rds, instance, aternate |
| `amazon-aurora-amazon-rds-instance` | Amazon Aurora Amazon RDS Instance | aws, amazon, resource, databases, aurora, rds, instance |
| `amazon-aurora-trusted-language-extensions-for-postgresql` | Amazon Aurora Trusted Language Extensions For PostgreSQL | aws, amazon, resource, databases, aurora, trusted, language, extensions, for, postgresql |
| `amazon-documentdb-elastic-clusters` | Amazon DocumentDB Elastic Clusters | aws, amazon, resource, databases, documentdb, elastic, clusters |
| `amazon-dynamodb-amazon-dynamodb-accelerator` | Amazon DynamoDB Amazon DynamoDB Accelerator | aws, amazon, resource, databases, dynamodb, accelerator |
| `amazon-dynamodb-attribute` | Amazon DynamoDB Attribute | aws, amazon, resource, databases, dynamodb, attribute |
| `amazon-dynamodb-attributes` | Amazon DynamoDB Attributes | aws, amazon, resource, databases, dynamodb, attributes |
| `amazon-dynamodb-global-secondary-index` | Amazon DynamoDB Global Secondary Index | aws, amazon, resource, databases, dynamodb, global, secondary, index |
| `amazon-dynamodb-item` | Amazon DynamoDB Item | aws, amazon, resource, databases, dynamodb, item |
| `amazon-dynamodb-items` | Amazon DynamoDB Items | aws, amazon, resource, databases, dynamodb, items |
| `amazon-dynamodb-standard-access-table-class` | Amazon DynamoDB Standard Access Table Class | aws, amazon, resource, databases, dynamodb, standard, access, table, class |
| `amazon-dynamodb-standard-infrequent-access-table-class` | Amazon DynamoDB Standard Infrequent Access Table Class | aws, amazon, resource, databases, dynamodb, standard, infrequent, access, table, class |
| `amazon-dynamodb-stream` | Amazon DynamoDB Stream | aws, amazon, resource, databases, dynamodb, stream |
| `amazon-dynamodb-table` | Amazon DynamoDB Table | aws, amazon, resource, databases, dynamodb, table |
| `amazon-elasticache-cache-node` | Amazon ElastiCache Cache Node | aws, amazon, resource, databases, elasticache, cache, node |
| `amazon-elasticache-elasticache-for-memcached` | Amazon ElastiCache ElastiCache For Memcached | aws, amazon, resource, databases, elasticache, for, memcached |
| `amazon-elasticache-elasticache-for-redis` | Amazon ElastiCache ElastiCache For Redis | aws, amazon, resource, databases, elasticache, for, redis |
| `amazon-elasticache-elasticache-for-valkey` | Amazon ElastiCache ElastiCache For Valkey | aws, amazon, resource, databases, elasticache, for, valkey |
| `amazon-rds-proxy-instance-alternate` | Amazon RDS Proxy Instance Alternate | aws, amazon, resource, databases, rds, proxy, instance, alternate |
| `amazon-rds-proxy-instance` | Amazon RDS Proxy Instance | aws, amazon, resource, databases, rds, proxy, instance |
| `amazon-rds-blue-green-deployments` | Amazon RDS Blue Green Deployments | aws, amazon, resource, databases, rds, blue, green, deployments |
| `amazon-rds-multi-az-db-cluster` | Amazon RDS Multi AZ DB Cluster | aws, amazon, resource, databases, rds, multi, az, db, cluster |
| `amazon-rds-multi-az` | Amazon RDS Multi AZ | aws, amazon, resource, databases, rds, multi, az |
| `amazon-rds-optimized-writes` | Amazon RDS Optimized Writes | aws, amazon, resource, databases, rds, optimized, writes |
| `amazon-rds-trusted-language-extensions-for-postgresql` | Amazon RDS Trusted Language Extensions For PostgreSQL | aws, amazon, resource, databases, rds, trusted, language, extensions, for, postgresql |
| `aws-cloud9-cloud9` | AWS Cloud9 Cloud9 | aws, amazon, resource, developer, tools, cloud9 |
| `aws-amplify-aws-amplify-studio` | AWS Amplify AWS Amplify Studio | aws, amazon, resource, front, end, web, mobile, amplify, studio |
| `amazon-location-service-geofence` | Amazon Location Service Geofence | aws, amazon, resource, front, end, web, mobile, location, service, geofence |
| `amazon-location-service-map` | Amazon Location Service Map | aws, amazon, resource, front, end, web, mobile, location, service, map |
| `amazon-location-service-place` | Amazon Location Service Place | aws, amazon, resource, front, end, web, mobile, location, service, place |
| `amazon-location-service-routes` | Amazon Location Service Routes | aws, amazon, resource, front, end, web, mobile, location, service, routes |
| `amazon-location-service-track` | Amazon Location Service Track | aws, amazon, resource, front, end, web, mobile, location, service, track |
| `aws-iot-core-device-advisor` | AWS IoT Core Device Advisor | aws, amazon, resource, iot, core, device, advisor |
| `aws-iot-core-device-location` | AWS IoT Core Device Location | aws, amazon, resource, iot, core, device, location |
| `aws-iot-device-defender-iot-device-jobs` | AWS IoT Device Defender IoT Device Jobs | aws, amazon, resource, iot, device, defender, jobs |
| `aws-iot-device-management-fleet-hub` | AWS IoT Device Management Fleet Hub | aws, amazon, resource, iot, device, management, fleet, hub |
| `aws-iot-device-tester` | AWS IoT Device Tester | aws, amazon, resource, iot, device, tester |
| `aws-iot-greengrass-artifact` | AWS IoT Greengrass Artifact | aws, amazon, resource, iot, greengrass, artifact |
| `aws-iot-greengrass-component-machine-learning` | AWS IoT Greengrass Component Machine Learning | aws, amazon, resource, iot, greengrass, component, machine, learning |
| `aws-iot-greengrass-component-nucleus` | AWS IoT Greengrass Component Nucleus | aws, amazon, resource, iot, greengrass, component, nucleus |
| `aws-iot-greengrass-component-private` | AWS IoT Greengrass Component Private | aws, amazon, resource, iot, greengrass, component, private |
| `aws-iot-greengrass-component-public` | AWS IoT Greengrass Component Public | aws, amazon, resource, iot, greengrass, component, public |
| `aws-iot-greengrass-component` | AWS IoT Greengrass Component | aws, amazon, resource, iot, greengrass, component |
| `aws-iot-greengrass-connector` | AWS IoT Greengrass Connector | aws, amazon, resource, iot, greengrass, connector |
| `aws-iot-greengrass-interprocess-communication` | AWS IoT Greengrass Interprocess Communication | aws, amazon, resource, iot, greengrass, interprocess, communication |
| `aws-iot-greengrass-protocol` | AWS IoT Greengrass Protocol | aws, amazon, resource, iot, greengrass, protocol |
| `aws-iot-greengrass-recipe` | AWS IoT Greengrass Recipe | aws, amazon, resource, iot, greengrass, recipe |
| `aws-iot-greengrass-stream-manager` | AWS IoT Greengrass Stream Manager | aws, amazon, resource, iot, greengrass, stream, manager |
| `aws-iot-hardware-board` | AWS IoT Hardware Board | aws, amazon, resource, iot, hardware, board |
| `aws-iot-rule` | AWS IoT Rule | aws, amazon, resource, iot, rule |
| `aws-iot-sitewise-asset-hierarchy` | AWS IoT SiteWise Asset Hierarchy | aws, amazon, resource, iot, sitewise, asset, hierarchy |
| `aws-iot-sitewise-asset-model` | AWS IoT SiteWise Asset Model | aws, amazon, resource, iot, sitewise, asset, model |
| `aws-iot-sitewise-asset-properties` | AWS IoT SiteWise Asset Properties | aws, amazon, resource, iot, sitewise, asset, properties |
| `aws-iot-sitewise-asset` | AWS IoT SiteWise Asset | aws, amazon, resource, iot, sitewise, asset |
| `aws-iot-sitewise-data-streams` | AWS IoT SiteWise Data Streams | aws, amazon, resource, iot, sitewise, data, streams |
| `aws-iot-action` | AWS IoT Action | aws, amazon, resource, iot, action |
| `aws-iot-actuator` | AWS IoT Actuator | aws, amazon, resource, iot, actuator |
| `aws-iot-alexa-enabled-device` | AWS IoT Alexa Enabled Device | aws, amazon, resource, iot, alexa, enabled, device |
| `aws-iot-alexa-skill` | AWS IoT Alexa Skill | aws, amazon, resource, iot, alexa, skill |
| `aws-iot-alexa-voice-service` | AWS IoT Alexa Voice Service | aws, amazon, resource, iot, alexa, voice, service |
| `aws-iot-certificate` | AWS IoT Certificate | aws, amazon, resource, iot, certificate |
| `aws-iot-desired-state` | AWS IoT Desired State | aws, amazon, resource, iot, desired, state |
| `aws-iot-device-gateway` | AWS IoT Device Gateway | aws, amazon, resource, iot, device, gateway |
| `aws-iot-echo` | AWS IoT Echo | aws, amazon, resource, iot, echo |
| `aws-iot-fire-tv-stick` | AWS IoT Fire TV Stick | aws, amazon, resource, iot, fire, tv, stick |
| `aws-iot-fire-tv` | AWS IoT Fire TV | aws, amazon, resource, iot, fire, tv |
| `aws-iot-http2-protocol` | AWS IoT HTTP2 Protocol | aws, amazon, resource, iot, http2, protocol |
| `aws-iot-http-protocol` | AWS IoT HTTP Protocol | aws, amazon, resource, iot, http, protocol |
| `aws-iot-lambda-function` | AWS IoT Lambda Function | aws, amazon, resource, iot, lambda, function |
| `aws-iot-lorawan-protocol` | AWS IoT LoRaWAN Protocol | aws, amazon, resource, iot, lorawan, protocol |
| `aws-iot-mqtt-protocol` | AWS IoT MQTT Protocol | aws, amazon, resource, iot, mqtt, protocol |
| `aws-iot-over-air-update` | AWS IoT Over Air Update | aws, amazon, resource, iot, over, air, update |
| `aws-iot-policy` | AWS IoT Policy | aws, amazon, resource, iot, policy |
| `aws-iot-reported-state` | AWS IoT Reported State | aws, amazon, resource, iot, reported, state |
| `aws-iot-sailboat` | AWS IoT Sailboat | aws, amazon, resource, iot, sailboat |
| `aws-iot-sensor` | AWS IoT Sensor | aws, amazon, resource, iot, sensor |
| `aws-iot-servo` | AWS IoT Servo | aws, amazon, resource, iot, servo |
| `aws-iot-shadow` | AWS IoT Shadow | aws, amazon, resource, iot, shadow |
| `aws-iot-simulator` | AWS IoT Simulator | aws, amazon, resource, iot, simulator |
| `aws-iot-thing-bank` | AWS IoT Thing Bank | aws, amazon, resource, iot, thing, bank |
| `aws-iot-thing-bicycle` | AWS IoT Thing Bicycle | aws, amazon, resource, iot, thing, bicycle |
| `aws-iot-thing-camera` | AWS IoT Thing Camera | aws, amazon, resource, iot, thing, camera |
| `aws-iot-thing-car` | AWS IoT Thing Car | aws, amazon, resource, iot, thing, car |
| `aws-iot-thing-cart` | AWS IoT Thing Cart | aws, amazon, resource, iot, thing, cart |
| `aws-iot-thing-coffee-pot` | AWS IoT Thing Coffee Pot | aws, amazon, resource, iot, thing, coffee, pot |
| `aws-iot-thing-door-lock` | AWS IoT Thing Door Lock | aws, amazon, resource, iot, thing, door, lock |
| `aws-iot-thing-factory` | AWS IoT Thing Factory | aws, amazon, resource, iot, thing, factory |
| `aws-iot-thing-freertos-device` | AWS IoT Thing FreeRTOS Device | aws, amazon, resource, iot, thing, freertos, device |
| `aws-iot-thing-generic` | AWS IoT Thing Generic | aws, amazon, resource, iot, thing, generic |
| `aws-iot-thing-house` | AWS IoT Thing House | aws, amazon, resource, iot, thing, house |
| `aws-iot-thing-humidity-sensor` | AWS IoT Thing Humidity Sensor | aws, amazon, resource, iot, thing, humidity, sensor |
| `aws-iot-thing-industrial-pc` | AWS IoT Thing Industrial PC | aws, amazon, resource, iot, thing, industrial, pc |
| `aws-iot-thing-lightbulb` | AWS IoT Thing Lightbulb | aws, amazon, resource, iot, thing, lightbulb |
| `aws-iot-thing-medical-emergency` | AWS IoT Thing Medical Emergency | aws, amazon, resource, iot, thing, medical, emergency |
| `aws-iot-thing-plc` | AWS IoT Thing PLC | aws, amazon, resource, iot, thing, plc |
| `aws-iot-thing-police-emergency` | AWS IoT Thing Police Emergency | aws, amazon, resource, iot, thing, police, emergency |
| `aws-iot-thing-relay` | AWS IoT Thing Relay | aws, amazon, resource, iot, thing, relay |
| `aws-iot-thing-stacklight` | AWS IoT Thing Stacklight | aws, amazon, resource, iot, thing, stacklight |
| `aws-iot-thing-temperature-humidity-sensor` | AWS IoT Thing Temperature Humidity Sensor | aws, amazon, resource, iot, thing, temperature, humidity, sensor |
| `aws-iot-thing-temperature-sensor` | AWS IoT Thing Temperature Sensor | aws, amazon, resource, iot, thing, temperature, sensor |
| `aws-iot-thing-temperature-vibration-sensor` | AWS IoT Thing Temperature Vibration Sensor | aws, amazon, resource, iot, thing, temperature, vibration, sensor |
| `aws-iot-thing-thermostat` | AWS IoT Thing Thermostat | aws, amazon, resource, iot, thing, thermostat |
| `aws-iot-thing-travel` | AWS IoT Thing Travel | aws, amazon, resource, iot, thing, travel |
| `aws-iot-thing-utility` | AWS IoT Thing Utility | aws, amazon, resource, iot, thing, utility |
| `aws-iot-thing-vibration-sensor` | AWS IoT Thing Vibration Sensor | aws, amazon, resource, iot, thing, vibration, sensor |
| `aws-iot-thing-windfarm` | AWS IoT Thing Windfarm | aws, amazon, resource, iot, thing, windfarm |
| `aws-iot-topic` | AWS IoT Topic | aws, amazon, resource, iot, topic |
| `aws-cloudformation-change-set` | AWS CloudFormation Change Set | aws, amazon, resource, management, governance, cloudformation, change, set |
| `aws-cloudformation-stack` | AWS CloudFormation Stack | aws, amazon, resource, management, governance, cloudformation, stack |
| `aws-cloudformation-template` | AWS CloudFormation Template | aws, amazon, resource, management, governance, cloudformation, template |
| `aws-cloudtrail-cloudtrail-lake` | AWS CloudTrail CloudTrail Lake | aws, amazon, resource, management, governance, cloudtrail, lake |
| `aws-license-manager-application-discovery` | AWS License Manager Application Discovery | aws, amazon, resource, management, governance, license, manager, application, discovery |
| `aws-license-manager-license-blending` | AWS License Manager License Blending | aws, amazon, resource, management, governance, license, manager, blending |
| `aws-organizations-account` | AWS Organizations Account | aws, amazon, resource, management, governance, organizations, account |
| `aws-organizations-management-account` | AWS Organizations Management Account | aws, amazon, resource, management, governance, organizations, account |
| `aws-organizations-organizational-unit` | AWS Organizations Organizational Unit | aws, amazon, resource, management, governance, organizations, organizational, unit |
| `aws-systems-manager-application-manager` | AWS Systems Manager Application Manager | aws, amazon, resource, management, governance, systems, manager, application |
| `aws-systems-manager-automation` | AWS Systems Manager Automation | aws, amazon, resource, management, governance, systems, manager, automation |
| `aws-systems-manager-change-calendar` | AWS Systems Manager Change Calendar | aws, amazon, resource, management, governance, systems, manager, change, calendar |
| `aws-systems-manager-change-manager` | AWS Systems Manager Change Manager | aws, amazon, resource, management, governance, systems, manager, change |
| `aws-systems-manager-compliance` | AWS Systems Manager Compliance | aws, amazon, resource, management, governance, systems, manager, compliance |
| `aws-systems-manager-distributor` | AWS Systems Manager Distributor | aws, amazon, resource, management, governance, systems, manager, distributor |
| `aws-systems-manager-documents` | AWS Systems Manager Documents | aws, amazon, resource, management, governance, systems, manager, documents |
| `aws-systems-manager-incident-manager` | AWS Systems Manager Incident Manager | aws, amazon, resource, management, governance, systems, manager, incident |
| `aws-systems-manager-inventory` | AWS Systems Manager Inventory | aws, amazon, resource, management, governance, systems, manager, inventory |
| `aws-systems-manager-maintenance-windows` | AWS Systems Manager Maintenance Windows | aws, amazon, resource, management, governance, systems, manager, maintenance, windows |
| `aws-systems-manager-opscenter` | AWS Systems Manager OpsCenter | aws, amazon, resource, management, governance, systems, manager, opscenter |
| `aws-systems-manager-parameter-store` | AWS Systems Manager Parameter Store | aws, amazon, resource, management, governance, systems, manager, parameter, store |
| `aws-systems-manager-patch-manager` | AWS Systems Manager Patch Manager | aws, amazon, resource, management, governance, systems, manager, patch |
| `aws-systems-manager-run-command` | AWS Systems Manager Run Command | aws, amazon, resource, management, governance, systems, manager, run, command |
| `aws-systems-manager-session-manager` | AWS Systems Manager Session Manager | aws, amazon, resource, management, governance, systems, manager, session |
| `aws-systems-manager-state-manager` | AWS Systems Manager State Manager | aws, amazon, resource, management, governance, systems, manager, state |
| `aws-trusted-advisor-checklist-cost` | AWS Trusted Advisor Checklist Cost | aws, amazon, resource, management, governance, trusted, advisor, checklist, cost |
| `aws-trusted-advisor-checklist-fault-tolerant` | AWS Trusted Advisor Checklist Fault Tolerant | aws, amazon, resource, management, governance, trusted, advisor, checklist, fault, tolerant |
| `aws-trusted-advisor-checklist-performance` | AWS Trusted Advisor Checklist Performance | aws, amazon, resource, management, governance, trusted, advisor, checklist, performance |
| `aws-trusted-advisor-checklist-security` | AWS Trusted Advisor Checklist Security | aws, amazon, resource, management, governance, trusted, advisor, checklist, security |
| `aws-trusted-advisor-checklist` | AWS Trusted Advisor Checklist | aws, amazon, resource, management, governance, trusted, advisor, checklist |
| `amazon-cloudwatch-alarm` | Amazon CloudWatch Alarm | aws, amazon, resource, management, governance, cloudwatch, alarm |
| `amazon-cloudwatch-cross-account-observability` | Amazon CloudWatch Cross Account Observability | aws, amazon, resource, management, governance, cloudwatch, cross, account, observability |
| `amazon-cloudwatch-data-protection` | Amazon CloudWatch Data Protection | aws, amazon, resource, management, governance, cloudwatch, data, protection |
| `amazon-cloudwatch-event-event-based` | Amazon CloudWatch Event Event Based | aws, amazon, resource, management, governance, cloudwatch, event, based |
| `amazon-cloudwatch-event-time-based` | Amazon CloudWatch Event Time Based | aws, amazon, resource, management, governance, cloudwatch, event, time, based |
| `amazon-cloudwatch-evidently` | Amazon CloudWatch Evidently | aws, amazon, resource, management, governance, cloudwatch, evidently |
| `amazon-cloudwatch-logs` | Amazon CloudWatch Logs | aws, amazon, resource, management, governance, cloudwatch, logs |
| `amazon-cloudwatch-metrics-insights` | Amazon CloudWatch Metrics Insights | aws, amazon, resource, management, governance, cloudwatch, metrics, insights |
| `amazon-cloudwatch-rum` | Amazon CloudWatch RUM | aws, amazon, resource, management, governance, cloudwatch, rum |
| `amazon-cloudwatch-rule` | Amazon CloudWatch Rule | aws, amazon, resource, management, governance, cloudwatch, rule |
| `amazon-cloudwatch-synthetics` | Amazon CloudWatch Synthetics | aws, amazon, resource, management, governance, cloudwatch, synthetics |
| `aws-cloud-digital-interface` | AWS Cloud Digital Interface | aws, amazon, resource, media, services, cloud, digital, interface |
| `aws-elemental-mediaconnect-mediaconnect-gateway` | AWS Elemental MediaConnect MediaConnect Gateway | aws, amazon, resource, media, services, elemental, mediaconnect, gateway |
| `aws-application-discovery-service-aws-agentless-collector` | AWS Application Discovery Service AWS Agentless Collector | aws, amazon, resource, migration, modernization, application, discovery, service, agentless, collector |
| `aws-application-discovery-service-aws-discovery-agent` | AWS Application Discovery Service AWS Discovery Agent | aws, amazon, resource, migration, modernization, application, discovery, service, agent |
| `aws-application-discovery-service-migration-evaluator-collector` | AWS Application Discovery Service Migration Evaluator Collector | aws, amazon, resource, migration, modernization, application, discovery, service, evaluator, collector |
| `aws-datasync-discovery` | AWS DataSync Discovery | aws, amazon, resource, migration, modernization, datasync, discovery |
| `aws-datasync-agent` | AWS Datasync Agent | aws, amazon, resource, migration, modernization, datasync, agent |
| `aws-mainframe-modernization-analyzer` | AWS Mainframe Modernization Analyzer | aws, amazon, resource, migration, modernization, mainframe, analyzer |
| `aws-mainframe-modernization-compiler` | AWS Mainframe Modernization Compiler | aws, amazon, resource, migration, modernization, mainframe, compiler |
| `aws-mainframe-modernization-converter` | AWS Mainframe Modernization Converter | aws, amazon, resource, migration, modernization, mainframe, converter |
| `aws-mainframe-modernization-developer` | AWS Mainframe Modernization Developer | aws, amazon, resource, migration, modernization, mainframe, developer |
| `aws-mainframe-modernization-runtime` | AWS Mainframe Modernization Runtime | aws, amazon, resource, migration, modernization, mainframe, runtime |
| `aws-transfer-family-aws-as2` | AWS Transfer Family AWS AS2 | aws, amazon, resource, migration, modernization, transfer, family, as2 |
| `aws-transfer-family-aws-ftps` | AWS Transfer Family AWS FTPS | aws, amazon, resource, migration, modernization, transfer, family, ftps |
| `aws-transfer-family-aws-ftp` | AWS Transfer Family AWS FTP | aws, amazon, resource, migration, modernization, transfer, family, ftp |
| `aws-transfer-family-aws-sftp` | AWS Transfer Family AWS SFTP | aws, amazon, resource, migration, modernization, transfer, family, sftp |
| `aws-app-mesh-mesh` | AWS App Mesh Mesh | aws, amazon, resource, networking, content, delivery, app, mesh |
| `aws-app-mesh-virtual-gateway` | AWS App Mesh Virtual Gateway | aws, amazon, resource, networking, content, delivery, app, mesh, virtual, gateway |
| `aws-app-mesh-virtual-node` | AWS App Mesh Virtual Node | aws, amazon, resource, networking, content, delivery, app, mesh, virtual, node |
| `aws-app-mesh-virtual-router` | AWS App Mesh Virtual Router | aws, amazon, resource, networking, content, delivery, app, mesh, virtual, router |
| `aws-app-mesh-virtual-service` | AWS App Mesh Virtual Service | aws, amazon, resource, networking, content, delivery, app, mesh, virtual, service |
| `aws-cloud-map-namespace` | AWS Cloud Map Namespace | aws, amazon, resource, networking, content, delivery, cloud, map, namespace |
| `aws-cloud-map-resource` | AWS Cloud Map Resource | aws, amazon, resource, networking, content, delivery, cloud, map |
| `aws-cloud-map-service` | AWS Cloud Map Service | aws, amazon, resource, networking, content, delivery, cloud, map, service |
| `aws-cloud-wan-core-network-edge` | AWS Cloud WAN Core Network Edge | aws, amazon, resource, networking, content, delivery, cloud, wan, core, network, edge |
| `aws-cloud-wan-segment-network` | AWS Cloud WAN Segment Network | aws, amazon, resource, networking, content, delivery, cloud, wan, segment, network |
| `aws-cloud-wan-transit-gateway-route-table-attachment` | AWS Cloud WAN Transit Gateway Route Table Attachment | aws, amazon, resource, networking, content, delivery, cloud, wan, transit, gateway, route, table, attachment |
| `aws-direct-connect-gateway` | AWS Direct Connect Gateway | aws, amazon, resource, networking, content, delivery, direct, connect, gateway |
| `aws-transit-gateway-attachment` | AWS Transit Gateway Attachment | aws, amazon, resource, networking, content, delivery, transit, gateway, attachment |
| `amazon-api-gateway-endpoint` | Amazon API Gateway Endpoint | aws, amazon, resource, networking, content, delivery, api, gateway, endpoint |
| `amazon-cloudfront-download-distribution` | Amazon CloudFront Download Distribution | aws, amazon, resource, networking, content, delivery, cloudfront, download, distribution |
| `amazon-cloudfront-edge-location` | Amazon CloudFront Edge Location | aws, amazon, resource, networking, content, delivery, cloudfront, edge, location |
| `amazon-cloudfront-functions` | Amazon CloudFront Functions | aws, amazon, resource, networking, content, delivery, cloudfront, functions |
| `amazon-cloudfront-streaming-distribution` | Amazon CloudFront Streaming Distribution | aws, amazon, resource, networking, content, delivery, cloudfront, streaming, distribution |
| `amazon-route-53-hosted-zone` | Amazon Route 53 Hosted Zone | aws, amazon, resource, networking, content, delivery, route, hosted, zone |
| `amazon-route-53-readiness-checks` | Amazon Route 53 Readiness Checks | aws, amazon, resource, networking, content, delivery, route, readiness, checks |
| `amazon-route-53-resolver-dns-firewall` | Amazon Route 53 Resolver DNS Firewall | aws, amazon, resource, networking, content, delivery, route, resolver, dns, firewall |
| `amazon-route-53-resolver-query-logging` | Amazon Route 53 Resolver Query Logging | aws, amazon, resource, networking, content, delivery, route, resolver, query, logging |
| `amazon-route-53-resolver` | Amazon Route 53 Resolver | aws, amazon, resource, networking, content, delivery, route, resolver |
| `amazon-route-53-route-table` | Amazon Route 53 Route Table | aws, amazon, resource, networking, content, delivery, route, table |
| `amazon-route-53-routing-controls` | Amazon Route 53 Routing Controls | aws, amazon, resource, networking, content, delivery, route, routing, controls |
| `amazon-vpc-carrier-gateway` | Amazon VPC Carrier Gateway | aws, amazon, resource, networking, content, delivery, vpc, carrier, gateway |
| `amazon-vpc-customer-gateway` | Amazon VPC Customer Gateway | aws, amazon, resource, networking, content, delivery, vpc, customer, gateway |
| `amazon-vpc-elastic-network-adapter` | Amazon VPC Elastic Network Adapter | aws, amazon, resource, networking, content, delivery, vpc, elastic, network, adapter |
| `amazon-vpc-elastic-network-interface` | Amazon VPC Elastic Network Interface | aws, amazon, resource, networking, content, delivery, vpc, elastic, network, interface |
| `amazon-vpc-endpoints` | Amazon VPC Endpoints | aws, amazon, resource, networking, content, delivery, vpc, endpoints |
| `amazon-vpc-flow-logs` | Amazon VPC Flow Logs | aws, amazon, resource, networking, content, delivery, vpc, flow, logs |
| `amazon-vpc-internet-gateway` | Amazon VPC Internet Gateway | aws, amazon, resource, networking, content, delivery, vpc, internet, gateway |
| `amazon-vpc-nat-gateway` | Amazon VPC NAT Gateway | aws, amazon, resource, networking, content, delivery, vpc, nat, gateway |
| `amazon-vpc-network-access-analyzer` | Amazon VPC Network Access Analyzer | aws, amazon, resource, networking, content, delivery, vpc, network, access, analyzer |
| `amazon-vpc-network-access-control-list` | Amazon VPC Network Access Control List | aws, amazon, resource, networking, content, delivery, vpc, network, access, control, list |
| `amazon-vpc-peering-connection` | Amazon VPC Peering Connection | aws, amazon, resource, networking, content, delivery, vpc, peering, connection |
| `amazon-vpc-reachability-analyzer` | Amazon VPC Reachability Analyzer | aws, amazon, resource, networking, content, delivery, vpc, reachability, analyzer |
| `amazon-vpc-router` | Amazon VPC Router | aws, amazon, resource, networking, content, delivery, vpc, router |
| `amazon-vpc-traffic-mirroring` | Amazon VPC Traffic Mirroring | aws, amazon, resource, networking, content, delivery, vpc, traffic, mirroring |
| `amazon-vpc-vpn-connection` | Amazon VPC VPN Connection | aws, amazon, resource, networking, content, delivery, vpc, vpn, connection |
| `amazon-vpc-vpn-gateway` | Amazon VPC VPN Gateway | aws, amazon, resource, networking, content, delivery, vpc, vpn, gateway |
| `amazon-vpc-virtual-private-cloud-vpc` | Amazon VPC Virtual Private Cloud VPC | aws, amazon, resource, networking, content, delivery, vpc, virtual, private, cloud |
| `elastic-load-balancing-application-load-balancer` | Elastic Load Balancing Application Load Balancer | aws, amazon, resource, networking, content, delivery, elastic, load, balancing, application, balancer |
| `elastic-load-balancing-classic-load-balancer` | Elastic Load Balancing Classic Load Balancer | aws, amazon, resource, networking, content, delivery, elastic, load, balancing, classic, balancer |
| `elastic-load-balancing-gateway-load-balancer` | Elastic Load Balancing Gateway Load Balancer | aws, amazon, resource, networking, content, delivery, elastic, load, balancing, gateway, balancer |
| `elastic-load-balancing-network-load-balancer` | Elastic Load Balancing Network Load Balancer | aws, amazon, resource, networking, content, delivery, elastic, load, balancing, network, balancer |
| `amazon-braket-chandelier` | Amazon Braket Chandelier | aws, amazon, resource, quantum, technologies, braket, chandelier |
| `amazon-braket-chip` | Amazon Braket Chip | aws, amazon, resource, quantum, technologies, braket, chip |
| `amazon-braket-embedded-simulator` | Amazon Braket Embedded Simulator | aws, amazon, resource, quantum, technologies, braket, embedded, simulator |
| `amazon-braket-managed-simulator` | Amazon Braket Managed Simulator | aws, amazon, resource, quantum, technologies, braket, managed, simulator |
| `amazon-braket-noise-simulator` | Amazon Braket Noise Simulator | aws, amazon, resource, quantum, technologies, braket, noise, simulator |
| `amazon-braket-qpu` | Amazon Braket QPU | aws, amazon, resource, quantum, technologies, braket, qpu |
| `amazon-braket-simulator-1` | Amazon Braket Simulator 1 | aws, amazon, resource, quantum, technologies, braket, simulator |
| `amazon-braket-simulator-2` | Amazon Braket Simulator 2 | aws, amazon, resource, quantum, technologies, braket, simulator |
| `amazon-braket-simulator-3` | Amazon Braket Simulator 3 | aws, amazon, resource, quantum, technologies, braket, simulator |
| `amazon-braket-simulator-4` | Amazon Braket Simulator 4 | aws, amazon, resource, quantum, technologies, braket, simulator |
| `amazon-braket-simulator` | Amazon Braket Simulator | aws, amazon, resource, quantum, technologies, braket, simulator |
| `amazon-braket-state-vector` | Amazon Braket State Vector | aws, amazon, resource, quantum, technologies, braket, state, vector |
| `amazon-braket-tensor-network` | Amazon Braket Tensor Network | aws, amazon, resource, quantum, technologies, braket, tensor, network |
| `aws-certificate-manager-certificate-authority` | AWS Certificate Manager Certificate Authority | aws, amazon, resource, security, identity, certificate, manager, authority |
| `aws-directory-service-ad-connector` | AWS Directory Service AD Connector | aws, amazon, resource, security, identity, directory, service, ad, connector |
| `aws-directory-service-aws-managed-microsoft-ad` | AWS Directory Service AWS Managed Microsoft AD | aws, amazon, resource, security, identity, directory, service, managed, microsoft, ad |
| `aws-directory-service-simple-ad` | AWS Directory Service Simple AD | aws, amazon, resource, security, identity, directory, service, simple, ad |
| `aws-identity-access-management-aws-sts-alternate` | AWS Identity Access Management AWS STS Alternate | aws, amazon, resource, security, identity, access, management, sts, alternate |
| `aws-identity-access-management-aws-sts` | AWS Identity Access Management AWS STS | aws, amazon, resource, security, identity, access, management, sts |
| `aws-identity-access-management-add-on` | AWS Identity Access Management Add On | aws, amazon, resource, security, identity, access, management, add, on |
| `aws-identity-access-management-data-encryption-key` | AWS Identity Access Management Data Encryption Key | aws, amazon, resource, security, identity, access, management, data, encryption, key |
| `aws-identity-access-management-encrypted-data` | AWS Identity Access Management Encrypted Data | aws, amazon, resource, security, identity, access, management, encrypted, data |
| `aws-identity-access-management-iam-access-analyzer` | AWS Identity Access Management IAM Access Analyzer | aws, amazon, resource, security, identity, access, management, iam, analyzer |
| `aws-identity-access-management-iam-roles-anywhere` | AWS Identity Access Management IAM Roles Anywhere | aws, amazon, resource, security, identity, access, management, iam, roles, anywhere |
| `aws-identity-access-management-long-term-security-credential` | AWS Identity Access Management Long Term Security Credential | aws, amazon, resource, security, identity, access, management, long, term, credential |
| `aws-identity-access-management-mfa-token` | AWS Identity Access Management MFA Token | aws, amazon, resource, security, identity, access, management, mfa, token |
| `aws-identity-access-management-permissions` | AWS Identity Access Management Permissions | aws, amazon, resource, security, identity, access, management, permissions |
| `aws-identity-access-management-role` | AWS Identity Access Management Role | aws, amazon, resource, security, identity, access, management, role |
| `aws-identity-access-management-temporary-security-credential` | AWS Identity Access Management Temporary Security Credential | aws, amazon, resource, security, identity, access, management, temporary, credential |
| `aws-key-management-service-external-key-store` | AWS Key Management Service External Key Store | aws, amazon, resource, security, identity, key, management, service, external, store |
| `aws-network-firewall-endpoints` | AWS Network Firewall Endpoints | aws, amazon, resource, security, identity, network, firewall, endpoints |
| `aws-security-hub-finding` | AWS Security Hub Finding | aws, amazon, resource, security, identity, hub, finding |
| `aws-shield-aws-shield-advanced` | AWS Shield AWS Shield Advanced | aws, amazon, resource, security, identity, shield, advanced |
| `aws-waf-bad-bot` | AWS WAF Bad Bot | aws, amazon, resource, security, identity, waf, bad, bot |
| `aws-waf-bot-control` | AWS WAF Bot Control | aws, amazon, resource, security, identity, waf, bot, control |
| `aws-waf-bot` | AWS WAF Bot | aws, amazon, resource, security, identity, waf, bot |
| `aws-waf-filtering-rule` | AWS WAF Filtering Rule | aws, amazon, resource, security, identity, waf, filtering, rule |
| `aws-waf-labels` | AWS WAF Labels | aws, amazon, resource, security, identity, waf, labels |
| `aws-waf-managed-rule` | AWS WAF Managed Rule | aws, amazon, resource, security, identity, waf, managed, rule |
| `aws-waf-rule` | AWS WAF Rule | aws, amazon, resource, security, identity, waf, rule |
| `amazon-inspector-agent` | Amazon Inspector Agent | aws, amazon, resource, security, identity, inspector, agent |
| `aws-backup-aws-backup-support-for-vmware-workloads` | AWS Backup AWS Backup Support For VMware Workloads | aws, amazon, resource, storage, backup, support, for, vmware, workloads |
| `aws-backup-aws-backup-for-aws-cloudformation` | AWS Backup AWS Backup For AWS CloudFormation | aws, amazon, resource, storage, backup, for, cloudformation |
| `aws-backup-aws-backup-support-for-amazon-fsx-for-netapp-ontap` | AWS Backup AWS Backup Support For Amazon FSx For NetApp ONTAP | aws, amazon, resource, storage, backup, support, for, fsx, netapp, ontap |
| `aws-backup-aws-backup-support-for-amazon-s3` | AWS Backup AWS Backup Support For Amazon S3 | aws, amazon, resource, storage, backup, support, for, s3 |
| `aws-backup-audit-manager` | AWS Backup Audit Manager | aws, amazon, resource, storage, backup, audit, manager |
| `aws-backup-backup-plan` | AWS Backup Backup Plan | aws, amazon, resource, storage, backup, plan |
| `aws-backup-backup-restore` | AWS Backup Backup Restore | aws, amazon, resource, storage, backup, restore |
| `aws-backup-backup-vault` | AWS Backup Backup Vault | aws, amazon, resource, storage, backup, vault |
| `aws-backup-compliance-reporting` | AWS Backup Compliance Reporting | aws, amazon, resource, storage, backup, compliance, reporting |
| `aws-backup-compute` | AWS Backup Compute | aws, amazon, resource, storage, backup, compute |
| `aws-backup-database` | AWS Backup Database | aws, amazon, resource, storage, backup, database |
| `aws-backup-gateway` | AWS Backup Gateway | aws, amazon, resource, storage, backup, gateway |
| `aws-backup-legal-hold` | AWS Backup Legal Hold | aws, amazon, resource, storage, backup, legal, hold |
| `aws-backup-recovery-point-objective` | AWS Backup Recovery Point Objective | aws, amazon, resource, storage, backup, recovery, point, objective |
| `aws-backup-recovery-time-objective` | AWS Backup Recovery Time Objective | aws, amazon, resource, storage, backup, recovery, time, objective |
| `aws-backup-storage` | AWS Backup Storage | aws, amazon, resource, storage, backup |
| `aws-backup-vault-lock` | AWS Backup Vault Lock | aws, amazon, resource, storage, backup, vault, lock |
| `aws-backup-virtual-machine-monitor` | AWS Backup Virtual Machine Monitor | aws, amazon, resource, storage, backup, virtual, machine, monitor |
| `aws-backup-virtual-machine` | AWS Backup Virtual Machine | aws, amazon, resource, storage, backup, virtual, machine |
| `aws-snowball-snowball-import-export` | AWS Snowball Snowball Import Export | aws, amazon, resource, storage, snowball, import, export |
| `aws-storage-gateway-amazon-fsx-file-gateway` | AWS Storage Gateway Amazon FSx File Gateway | aws, amazon, resource, storage, gateway, fsx, file |
| `aws-storage-gateway-amazon-s3-file-gateway` | AWS Storage Gateway Amazon S3 File Gateway | aws, amazon, resource, storage, gateway, s3, file |
| `aws-storage-gateway-cached-volume` | AWS Storage Gateway Cached Volume | aws, amazon, resource, storage, gateway, cached, volume |
| `aws-storage-gateway-file-gateway` | AWS Storage Gateway File Gateway | aws, amazon, resource, storage, gateway, file |
| `aws-storage-gateway-noncached-volume` | AWS Storage Gateway Noncached Volume | aws, amazon, resource, storage, gateway, noncached, volume |
| `aws-storage-gateway-tape-gateway` | AWS Storage Gateway Tape Gateway | aws, amazon, resource, storage, gateway, tape |
| `aws-storage-gateway-virtual-tape-library` | AWS Storage Gateway Virtual Tape Library | aws, amazon, resource, storage, gateway, virtual, tape, library |
| `aws-storage-gateway-volume-gateway` | AWS Storage Gateway Volume Gateway | aws, amazon, resource, storage, gateway, volume |
| `amazon-elastic-block-store-amazon-data-lifecycle-manager` | Amazon Elastic Block Store Amazon Data Lifecycle Manager | aws, amazon, resource, storage, elastic, block, store, data, lifecycle, manager |
| `amazon-elastic-block-store-multiple-volumes` | Amazon Elastic Block Store Multiple Volumes | aws, amazon, resource, storage, elastic, block, store, multiple, volumes |
| `amazon-elastic-block-store-snapshot` | Amazon Elastic Block Store Snapshot | aws, amazon, resource, storage, elastic, block, store, snapshot |
| `amazon-elastic-block-store-volume-gp3` | Amazon Elastic Block Store Volume Gp3 | aws, amazon, resource, storage, elastic, block, store, volume, gp3 |
| `amazon-elastic-block-store-volume` | Amazon Elastic Block Store Volume | aws, amazon, resource, storage, elastic, block, store, volume |
| `amazon-elastic-file-system-efs-intelligent-tiering` | Amazon Elastic File System EFS Intelligent Tiering | aws, amazon, resource, storage, elastic, file, system, efs, intelligent, tiering |
| `amazon-elastic-file-system-efs-one-zone-infrequent-access` | Amazon Elastic File System EFS One Zone Infrequent Access | aws, amazon, resource, storage, elastic, file, system, efs, one, zone, infrequent, access |
| `amazon-elastic-file-system-efs-one-zone` | Amazon Elastic File System EFS One Zone | aws, amazon, resource, storage, elastic, file, system, efs, one, zone |
| `amazon-elastic-file-system-efs-standard-infrequent-access` | Amazon Elastic File System EFS Standard Infrequent Access | aws, amazon, resource, storage, elastic, file, system, efs, standard, infrequent, access |
| `amazon-elastic-file-system-efs-standard` | Amazon Elastic File System EFS Standard | aws, amazon, resource, storage, elastic, file, system, efs, standard |
| `amazon-elastic-file-system-elastic-throughput` | Amazon Elastic File System Elastic Throughput | aws, amazon, resource, storage, elastic, file, system, throughput |
| `amazon-elastic-file-system-file-system` | Amazon Elastic File System File System | aws, amazon, resource, storage, elastic, file, system |
| `amazon-file-cache-hybrid-nfs-linked-datasets` | Amazon File Cache Hybrid NFS Linked Datasets | aws, amazon, resource, storage, file, cache, hybrid, nfs, linked, datasets |
| `amazon-file-cache-on-premises-nfs-linked-datasets` | Amazon File Cache On Premises NFS Linked Datasets | aws, amazon, resource, storage, file, cache, on, premises, nfs, linked, datasets |
| `amazon-file-cache-s3-linked-datasets` | Amazon File Cache S3 Linked Datasets | aws, amazon, resource, storage, file, cache, s3, linked, datasets |
| `amazon-simple-storage-service-glacier-archive` | Amazon Simple Storage Service Glacier Archive | aws, amazon, resource, storage, simple, service, glacier, archive |
| `amazon-simple-storage-service-glacier-vault` | Amazon Simple Storage Service Glacier Vault | aws, amazon, resource, storage, simple, service, glacier, vault |
| `amazon-simple-storage-service-bucket-with-objects` | Amazon Simple Storage Service Bucket With Objects | aws, amazon, resource, storage, simple, service, bucket, with, objects |
| `amazon-simple-storage-service-bucket` | Amazon Simple Storage Service Bucket | aws, amazon, resource, storage, simple, service, bucket |
| `amazon-simple-storage-service-directory-bucket` | Amazon Simple Storage Service Directory Bucket | aws, amazon, resource, storage, simple, service, directory, bucket |
| `amazon-simple-storage-service-general-access-points` | Amazon Simple Storage Service General Access Points | aws, amazon, resource, storage, simple, service, general, access, points |
| `amazon-simple-storage-service-object` | Amazon Simple Storage Service Object | aws, amazon, resource, storage, simple, service, object |
| `amazon-simple-storage-service-s3-batch-operations` | Amazon Simple Storage Service S3 Batch Operations | aws, amazon, resource, storage, simple, service, s3, batch, operations |
| `amazon-simple-storage-service-s3-express-one-zone` | Amazon Simple Storage Service S3 Express One Zone | aws, amazon, resource, storage, simple, service, s3, express, one, zone |
| `amazon-simple-storage-service-s3-files` | Amazon Simple Storage Service S3 Files | aws, amazon, resource, storage, simple, service, s3, files |
| `amazon-simple-storage-service-s3-glacier-deep-archive` | Amazon Simple Storage Service S3 Glacier Deep Archive | aws, amazon, resource, storage, simple, service, s3, glacier, deep, archive |
| `amazon-simple-storage-service-s3-glacier-flexible-retrieval` | Amazon Simple Storage Service S3 Glacier Flexible Retrieval | aws, amazon, resource, storage, simple, service, s3, glacier, flexible, retrieval |
| `amazon-simple-storage-service-s3-glacier-instant-retrieval` | Amazon Simple Storage Service S3 Glacier Instant Retrieval | aws, amazon, resource, storage, simple, service, s3, glacier, instant, retrieval |
| `amazon-simple-storage-service-s3-intelligent-tiering` | Amazon Simple Storage Service S3 Intelligent Tiering | aws, amazon, resource, storage, simple, service, s3, intelligent, tiering |
| `amazon-simple-storage-service-s3-multi-region-access-points` | Amazon Simple Storage Service S3 Multi Region Access Points | aws, amazon, resource, storage, simple, service, s3, multi, region, access, points |
| `amazon-simple-storage-service-s3-object-lambda-access-points` | Amazon Simple Storage Service S3 Object Lambda Access Points | aws, amazon, resource, storage, simple, service, s3, object, lambda, access, points |
| `amazon-simple-storage-service-s3-object-lambda` | Amazon Simple Storage Service S3 Object Lambda | aws, amazon, resource, storage, simple, service, s3, object, lambda |
| `amazon-simple-storage-service-s3-object-lock` | Amazon Simple Storage Service S3 Object Lock | aws, amazon, resource, storage, simple, service, s3, object, lock |
| `amazon-simple-storage-service-s3-on-outposts` | Amazon Simple Storage Service S3 On Outposts | aws, amazon, resource, storage, simple, service, s3, on, outposts |
| `amazon-simple-storage-service-s3-one-zone-ia` | Amazon Simple Storage Service S3 One Zone IA | aws, amazon, resource, storage, simple, service, s3, one, zone, ia |
| `amazon-simple-storage-service-s3-replication-time-control` | Amazon Simple Storage Service S3 Replication Time Control | aws, amazon, resource, storage, simple, service, s3, replication, time, control |
| `amazon-simple-storage-service-s3-replication` | Amazon Simple Storage Service S3 Replication | aws, amazon, resource, storage, simple, service, s3, replication |
| `amazon-simple-storage-service-s3-select` | Amazon Simple Storage Service S3 Select | aws, amazon, resource, storage, simple, service, s3, select |
| `amazon-simple-storage-service-s3-standard-ia` | Amazon Simple Storage Service S3 Standard IA | aws, amazon, resource, storage, simple, service, s3, standard, ia |
| `amazon-simple-storage-service-s3-standard` | Amazon Simple Storage Service S3 Standard | aws, amazon, resource, storage, simple, service, s3, standard |
| `amazon-simple-storage-service-s3-storage-lens` | Amazon Simple Storage Service S3 Storage Lens | aws, amazon, resource, storage, simple, service, s3, lens |
| `amazon-simple-storage-service-s3-tables` | Amazon Simple Storage Service S3 Tables | aws, amazon, resource, storage, simple, service, s3, tables |
| `amazon-simple-storage-service-s3-vectors` | Amazon Simple Storage Service S3 Vectors | aws, amazon, resource, storage, simple, service, s3, vectors |
| `amazon-simple-storage-service-vpc-access-points` | Amazon Simple Storage Service VPC Access Points | aws, amazon, resource, storage, simple, service, vpc, access, points |

<!-- The end of the rows of lonely-chart/aws. -->

### lonely-chart/azure 0.1.0

<!-- The rows of lonely-chart/azure, written by tools/import_cloud.py. -->

| Identifier | Drawing | Tags |
|---|---|---|
| `batch-ai` | Batch AI | azure, microsoft, ai, machine, learning, batch |
| `machine-learning-studio-classic-web-services` | Machine Learning Studio (Classic) Web Services | azure, microsoft, ai, machine, learning, studio, classic, web, services |
| `genomics` | Genomics | azure, microsoft, ai, machine, learning, genomics |
| `computer-vision` | Computer Vision | azure, microsoft, ai, machine, learning, computer, vision |
| `custom-vision` | Custom Vision | azure, microsoft, ai, machine, learning, custom, vision |
| `face-apis` | Face APIs | azure, microsoft, ai, machine, learning, face, apis |
| `content-moderators` | Content Moderators | azure, microsoft, ai, machine, learning, content, moderators |
| `personalizers` | Personalizers | azure, microsoft, ai, machine, learning, personalizers |
| `speech-services` | Speech Services | azure, microsoft, ai, machine, learning, speech, services |
| `qna-makers` | QnA Makers | azure, microsoft, ai, machine, learning, qna, makers |
| `translator-text` | Translator Text | azure, microsoft, ai, machine, learning, translator, text |
| `language-understanding` | Language Understanding | azure, microsoft, ai, machine, learning, language, understanding |
| `immersive-readers` | Immersive Readers | azure, microsoft, ai, machine, learning, immersive, readers |
| `anomaly-detector` | Anomaly Detector | azure, microsoft, ai, machine, learning, anomaly, detector |
| `form-recognizers` | Form Recognizers | azure, microsoft, ai, machine, learning, form, recognizers |
| `azure-experimentation-studio` | Azure Experimentation Studio | azure, microsoft, ai, machine, learning, experimentation, studio |
| `azure-object-understanding` | Azure Object Understanding | azure, microsoft, ai, machine, learning, object, understanding |
| `metrics-advisor` | Metrics Advisor | azure, microsoft, ai, machine, learning, metrics, advisor |
| `azure-applied-ai-services` | Azure Applied AI Services | azure, microsoft, ai, machine, learning, applied, services |
| `language` | Language | azure, microsoft, ai, machine, learning, language |
| `frd-qa` | FRD QA | azure, microsoft, ai, machine, learning, frd, qa |
| `cognitive-services-decisions` | Cognitive Services Decisions | azure, microsoft, ai, machine, learning, cognitive, services, decisions |
| `serverless-search` | Serverless Search | azure, microsoft, ai, machine, learning, serverless, search |
| `bonsai` | Bonsai | azure, microsoft, ai, machine, learning, bonsai |
| `content-safety` | Content Safety | azure, microsoft, ai, machine, learning, content, safety |
| `azure-openai` | Azure OpenAI | azure, microsoft, ai, machine, learning, openai |
| `ai-studio` | AI Studio | azure, microsoft, ai, machine, learning, studio |
| `ai-foundry` | AI Foundry | azure, microsoft, ai, machine, learning, foundry |
| `foundry-application` | Foundry Application | azure, microsoft, ai, machine, learning, foundry, application |
| `foundry-project` | Foundry Project | azure, microsoft, ai, machine, learning, foundry, project |
| `planetary-computer-pro` | Planetary Computer Pro | azure, microsoft, ai, machine, learning, planetary, computer, pro |
| `azure-ai-foundry-iq` | Azure AI Foundry IQ | azure, microsoft, ai, machine, learning, foundry, iq |
| `azure-machine-learning` | Azure Machine Learning | azure, microsoft, ai, machine, learning |
| `foundry-agent-service` | Foundry Agent Service | azure, microsoft, ai, machine, learning, foundry, agent, service |
| `foundry-control-plane` | Foundry Control Plane | azure, microsoft, ai, machine, learning, foundry, control, plane |
| `foundry-labs` | Foundry Labs | azure, microsoft, ai, machine, learning, foundry, labs |
| `foundry-local` | Foundry Local | azure, microsoft, ai, machine, learning, foundry, local |
| `foundry-models` | Foundry Models | azure, microsoft, ai, machine, learning, foundry, models |
| `cognitive-search` | Cognitive Search | azure, microsoft, ai, machine, learning, cognitive, search |
| `cognitive-services` | Cognitive Services | azure, microsoft, ai, machine, learning, cognitive, services |
| `genomics-accounts` | Genomics Accounts | azure, microsoft, ai, machine, learning, genomics, accounts |
| `bot-services` | Bot Services | azure, microsoft, ai, machine, learning, bot, services |
| `machine-learning` | Machine Learning | azure, microsoft, ai, machine, learning |
| `machine-learning-studio-workspaces` | Machine Learning Studio Workspaces | azure, microsoft, ai, machine, learning, studio, workspaces |
| `machine-learning-studio-web-service-plans` | Machine Learning Studio Web Service Plans | azure, microsoft, ai, machine, learning, studio, web, service, plans |
| `log-analytics-workspaces` | Log Analytics Workspaces | azure, microsoft, analytics, log, workspaces |
| `event-hubs` | Event Hubs | azure, microsoft, analytics, event, hubs |
| `stream-analytics-jobs` | Stream Analytics Jobs | azure, microsoft, analytics, stream, jobs |
| `endpoint-analytics` | Endpoint Analytics | azure, microsoft, analytics, endpoint |
| `azure-synapse-analytics` | Azure Synapse Analytics | azure, microsoft, analytics, synapse |
| `azure-workbooks` | Azure Workbooks | azure, microsoft, analytics, workbooks |
| `private-link-services` | Private Link Services | azure, microsoft, analytics, private, link, services |
| `power-bi-embedded` | Power BI Embedded | azure, microsoft, analytics, power, bi, embedded |
| `power-platform` | Power Platform | azure, microsoft, analytics, power, platform |
| `data-factories` | Data Factories | azure, microsoft, analytics, data, factories |
| `hd-insight-clusters` | HD Insight Clusters | azure, microsoft, analytics, hd, insight, clusters |
| `data-lake-analytics` | Data Lake Analytics | azure, microsoft, analytics, data, lake |
| `azure-data-explorer-clusters` | Azure Data Explorer Clusters | azure, microsoft, analytics, data, explorer, clusters |
| `analysis-services` | Analysis Services | azure, microsoft, analytics, analysis, services |
| `event-hub-clusters` | Event Hub Clusters | azure, microsoft, analytics, event, hub, clusters |
| `data-lake-store-gen1` | Data Lake Store Gen1 | azure, microsoft, analytics, data, lake, store, gen1 |
| `azure-databricks` | Azure Databricks | azure, microsoft, analytics, databricks |
| `app-service-plans` | App Service Plans | azure, microsoft, app, services, service, plans |
| `app-service-certificates` | App Service Certificates | azure, microsoft, app, services, service, certificates |
| `app-service-domains` | App Service Domains | azure, microsoft, app, services, service, domains |
| `cdn-profiles` | CDN Profiles | azure, microsoft, app, services, cdn, profiles |
| `app-services` | App Services | azure, microsoft, app, services |
| `notification-hubs` | Notification Hubs | azure, microsoft, app, services, notification, hubs |
| `app-service-environments` | App Service Environments | azure, microsoft, app, services, service, environments |
| `collaborative-service` | Collaborative Service | azure, microsoft, ecosystem, collaborative, service |
| `applens` | Applens | azure, microsoft, ecosystem, applens |
| `azure-hybrid-center` | Azure Hybrid Center | azure, microsoft, ecosystem, hybrid, center |
| `blockchain-applications` | Blockchain Applications | azure, microsoft, blockchain, applications |
| `outbound-connection` | Outbound Connection | azure, microsoft, blockchain, outbound, connection |
| `azure-blockchain-service` | Azure Blockchain Service | azure, microsoft, blockchain, service |
| `azure-token-service` | Azure Token Service | azure, microsoft, blockchain, token, service |
| `abs-member` | ABS Member | azure, microsoft, blockchain, abs, member |
| `consortium` | Consortium | azure, microsoft, blockchain, consortium |
| `maintenance-configuration` | Maintenance Configuration | azure, microsoft, compute, maintenance, configuration |
| `host-pools` | Host Pools | azure, microsoft, compute, host, pools |
| `application-group` | Application Group | azure, microsoft, compute, application, group |
| `workspaces` | Workspaces | azure, microsoft, compute, workspaces |
| `disk-encryption-sets` | Disk Encryption Sets | azure, microsoft, compute, disk, encryption, sets |
| `automanaged-vm` | Automanaged VM | azure, microsoft, compute, automanaged, vm |
| `managed-service-fabric` | Managed Service Fabric | azure, microsoft, compute, managed, service, fabric |
| `image-templates` | Image Templates | azure, microsoft, compute, image, templates |
| `restore-points` | Restore Points | azure, microsoft, compute, restore, points |
| `restore-points-collections` | Restore Points Collections | azure, microsoft, compute, restore, points, collections |
| `azure-compute-galleries` | Azure Compute Galleries | azure, microsoft, compute, galleries |
| `stage-maps` | Stage Maps | azure, microsoft, compute, stage, maps |
| `scheduled-actions` | Scheduled Actions | azure, microsoft, compute, scheduled, actions |
| `compute-fleet` | Compute Fleet | azure, microsoft, compute, fleet |
| `aks-automatic` | AKS Automatic | azure, microsoft, compute, aks, automatic |
| `azure-linux` | Azure Linux | azure, microsoft, compute, linux |
| `virtual-machine` | Virtual Machine | azure, microsoft, compute, virtual, machine |
| `kubernetes-services` | Kubernetes Services | azure, microsoft, compute, kubernetes, services |
| `mesh-applications` | Mesh Applications | azure, microsoft, compute, mesh, applications |
| `availability-sets` | Availability Sets | azure, microsoft, compute, availability, sets |
| `disks-snapshots` | Disks Snapshots | azure, microsoft, compute, disks, snapshots |
| `os-images-classic` | OS Images (Classic) | azure, microsoft, compute, os, images, classic |
| `virtual-machines-classic` | Virtual Machines (Classic) | azure, microsoft, compute, virtual, machines, classic |
| `function-apps` | Function Apps | azure, microsoft, compute, function, apps |
| `cloud-services-classic` | Cloud Services (Classic) | azure, microsoft, compute, cloud, services, classic |
| `batch-accounts` | Batch Accounts | azure, microsoft, compute, batch, accounts |
| `disks` | Disks | azure, microsoft, compute, disks |
| `images` | Images | azure, microsoft, compute, images |
| `vm-scale-sets` | VM Scale Sets | azure, microsoft, compute, vm, scale, sets |
| `service-fabric-clusters` | Service Fabric Clusters | azure, microsoft, compute, service, fabric, clusters |
| `image-definitions` | Image Definitions | azure, microsoft, compute, image, definitions |
| `image-versions` | Image Versions | azure, microsoft, compute, image, versions |
| `shared-image-galleries` | Shared Image Galleries | azure, microsoft, compute, shared, image, galleries |
| `vm-images-classic` | VM Images (Classic) | azure, microsoft, compute, vm, images, classic |
| `disks-classic` | Disks (Classic) | azure, microsoft, compute, disks, classic |
| `container-services-deprecated` | Container Services (Deprecated) | azure, microsoft, compute, container, services, deprecated |
| `container-instances` | Container Instances | azure, microsoft, compute, container, instances |
| `host-groups` | Host Groups | azure, microsoft, compute, host, groups |
| `hosts` | Hosts | azure, microsoft, compute, hosts |
| `azure-spring-apps` | Azure Spring Apps | azure, microsoft, compute, spring, apps |
| `service-groups` | Service Groups | azure, microsoft, containers, service, groups |
| `aks-network-policy` | AKS Network Policy | azure, microsoft, containers, aks, network, policy |
| `azure-red-hat-openshift` | Azure Red Hat OpenShift | azure, microsoft, containers, red, hat, openshift |
| `kubernetes-hub` | Kubernetes Hub | azure, microsoft, containers, kubernetes, hub |
| `azure-container-storage` | Azure Container Storage | azure, microsoft, containers, container, storage |
| `container-registries` | Container Registries | azure, microsoft, containers, container, registries |
| `sql-data-warehouses` | SQL Data Warehouses | azure, microsoft, databases, sql, data, warehouses |
| `azure-sql` | Azure SQL | azure, microsoft, databases, sql |
| `ssis-lift-and-shift-ir` | SSIS Lift And Shift IR | azure, microsoft, databases, ssis, lift, and, shift, ir |
| `azure-sql-edge` | Azure SQL Edge | azure, microsoft, databases, sql, edge |
| `azure-database-postgresql-server-group` | Azure Database PostgreSQL Server Group | azure, microsoft, databases, database, postgresql, server, group |
| `oracle-database` | Oracle Database | azure, microsoft, databases, oracle, database |
| `sql-database-fleet-manager` | SQL Database Fleet Manager | azure, microsoft, databases, sql, database, fleet, manager |
| `azure-documentdb` | Azure DocumentDB | azure, microsoft, databases, documentdb |
| `azure-managed-redis` | Azure Managed Redis | azure, microsoft, databases, managed, redis |
| `azure-cosmos-db` | Azure Cosmos DB | azure, microsoft, databases, cosmos, db |
| `azure-database-mysql-server` | Azure Database MySQL Server | azure, microsoft, databases, database, mysql, server |
| `azure-database-mariadb-server` | Azure Database MariaDB Server | azure, microsoft, databases, database, mariadb, server |
| `azure-sql-vm` | Azure SQL VM | azure, microsoft, databases, sql, vm |
| `virtual-clusters` | Virtual Clusters | azure, microsoft, databases, virtual, clusters |
| `elastic-job-agents` | Elastic Job Agents | azure, microsoft, databases, elastic, job, agents |
| `sql-database` | SQL Database | azure, microsoft, databases, sql, database |
| `azure-database-postgresql-server` | Azure Database PostgreSQL Server | azure, microsoft, databases, database, postgresql, server |
| `sql-server` | SQL Server | azure, microsoft, databases, sql, server |
| `azure-database-migration-services` | Azure Database Migration Services | azure, microsoft, databases, database, migration, services |
| `sql-elastic-pools` | SQL Elastic Pools | azure, microsoft, databases, sql, elastic, pools |
| `managed-database` | Managed Database | azure, microsoft, databases, managed, database |
| `sql-managed-instance` | SQL Managed Instance | azure, microsoft, databases, sql, managed, instance |
| `azure-sql-server-stretch-databases` | Azure SQL Server Stretch Databases | azure, microsoft, databases, sql, server, stretch |
| `cache-redis` | Cache Redis | azure, microsoft, databases, cache, redis |
| `instance-pools` | Instance Pools | azure, microsoft, databases, instance, pools |
| `sql-server-registries` | SQL Server Registries | azure, microsoft, databases, sql, server, registries |
| `azure-app-testing` | Azure App Testing | azure, microsoft, developer, tools, app, testing |
| `application-insights` | Application Insights | azure, microsoft, devops, application, insights |
| `change-analysis` | Change Analysis | azure, microsoft, devops, change, analysis |
| `cloudtest` | CloudTest | azure, microsoft, devops, cloudtest |
| `load-testing` | Load Testing | azure, microsoft, devops, load, testing |
| `lab-accounts` | Lab Accounts | azure, microsoft, devops, lab, accounts |
| `devops-starter` | DevOps Starter | azure, microsoft, devops, starter |
| `managed-devops-pools` | Managed DevOps Pools | azure, microsoft, devops, managed, pools |
| `code-optimization` | Code Optimization | azure, microsoft, devops, code, optimization |
| `workspace-gateway` | Workspace Gateway | azure, microsoft, devops, workspace, gateway |
| `api-management-services` | API Management Services | azure, microsoft, devops, api, management, services |
| `api-connections` | API Connections | azure, microsoft, devops, api, connections |
| `azure-devops` | Azure DevOps | azure, microsoft, devops |
| `devtest-labs` | DevTest Labs | azure, microsoft, devops, devtest, labs |
| `lab-services` | Lab Services | azure, microsoft, devops, lab, services |
| `cost-management-and-billing` | Cost Management And Billing | azure, microsoft, general, cost, management, and, billing |
| `preview-features` | Preview Features | azure, microsoft, general, preview, features |
| `all-resources` | All Resources | azure, microsoft, general, all, resources |
| `subscriptions` | Subscriptions | azure, microsoft, general, subscriptions |
| `reservations` | Reservations | azure, microsoft, general, reservations |
| `service-health` | Service Health | azure, microsoft, general, service, health |
| `information` | Information | azure, microsoft, general, information |
| `recent` | Recent | azure, microsoft, general, recent |
| `resource-groups` | Resource Groups | azure, microsoft, general, resource, groups |
| `marketplace` | Marketplace | azure, microsoft, general, marketplace |
| `templates` | Templates | azure, microsoft, general, templates |
| `quickstart-center` | Quickstart Center | azure, microsoft, general, quickstart, center |
| `management-groups` | Management Groups | azure, microsoft, general, management, groups |
| `help-and-support` | Help And Support | azure, microsoft, general, help, and, support |
| `tag` | Tag | azure, microsoft, general, tag |
| `dashboard` | Dashboard | azure, microsoft, general, dashboard |
| `free-services` | Free Services | azure, microsoft, general, free, services |
| `cost-management` | Cost Management | azure, microsoft, general, cost, management |
| `marketplace-management` | Marketplace Management | azure, microsoft, general, marketplace, management |
| `region-management` | Region Management | azure, microsoft, general, region, management |
| `troubleshoot` | Troubleshoot | azure, microsoft, general, troubleshoot |
| `resource-explorer` | Resource Explorer | azure, microsoft, general, resource, explorer |
| `biz-talk` | Biz Talk | azure, microsoft, general, biz, talk |
| `blob-block` | Blob Block | azure, microsoft, general, blob, block |
| `blob-page` | Blob Page | azure, microsoft, general, blob, page |
| `branch` | Branch | azure, microsoft, general, branch |
| `browser` | Browser | azure, microsoft, general, browser |
| `bug` | Bug | azure, microsoft, general, bug |
| `builds` | Builds | azure, microsoft, general, builds |
| `cache` | Cache | azure, microsoft, general, cache |
| `code` | Code | azure, microsoft, general, code |
| `commit` | Commit | azure, microsoft, general, commit |
| `controls` | Controls | azure, microsoft, general, controls |
| `controls-horizontal` | Controls Horizontal | azure, microsoft, general, controls, horizontal |
| `cost-alerts` | Cost Alerts | azure, microsoft, general, cost, alerts |
| `cost-analysis` | Cost Analysis | azure, microsoft, general, cost, analysis |
| `cost-budgets` | Cost Budgets | azure, microsoft, general, cost, budgets |
| `counter` | Counter | azure, microsoft, general, counter |
| `cubes` | Cubes | azure, microsoft, general, cubes |
| `dev-console` | Dev Console | azure, microsoft, general, dev, console |
| `download` | Download | azure, microsoft, general, download |
| `error` | Error | azure, microsoft, general, error |
| `extensions` | Extensions | azure, microsoft, general, extensions |
| `file` | File | azure, microsoft, general, file |
| `files` | Files | azure, microsoft, general, files |
| `folder-blank` | Folder Blank | azure, microsoft, general, folder, blank |
| `folder-website` | Folder Website | azure, microsoft, general, folder, website |
| `ftp` | FTP | azure, microsoft, general, ftp |
| `gear` | Gear | azure, microsoft, general, gear |
| `globe-error` | Globe Error | azure, microsoft, general, globe, error |
| `globe-success` | Globe Success | azure, microsoft, general, globe, success |
| `globe-warning` | Globe Warning | azure, microsoft, general, globe, warning |
| `guide` | Guide | azure, microsoft, general, guide |
| `heart` | Heart | azure, microsoft, general, heart |
| `image` | Image | azure, microsoft, general, image |
| `input-output` | Input Output | azure, microsoft, general, input, output |
| `journey-hub` | Journey Hub | azure, microsoft, general, journey, hub |
| `launch-portal` | Launch Portal | azure, microsoft, general, launch, portal |
| `learn` | Learn | azure, microsoft, general, learn |
| `load-test` | Load Test | azure, microsoft, general, load, test |
| `location` | Location | azure, microsoft, general, location |
| `log-streaming` | Log Streaming | azure, microsoft, general, log, streaming |
| `management-portal` | Management Portal | azure, microsoft, general, management, portal |
| `media-file` | Media File | azure, microsoft, general, media, file |
| `mobile` | Mobile | azure, microsoft, general, mobile |
| `mobile-engagement` | Mobile Engagement | azure, microsoft, general, mobile, engagement |
| `power` | Power | azure, microsoft, general, power |
| `powershell` | Powershell | azure, microsoft, general, powershell |
| `power-up` | Power Up | azure, microsoft, general, power, up |
| `feature-previews` | Feature Previews | azure, microsoft, general, feature, previews |
| `process-explorer` | Process Explorer | azure, microsoft, general, process, explorer |
| `production-ready-database` | Production Ready Database | azure, microsoft, general, production, ready, database |
| `resource-group-list` | Resource Group List | azure, microsoft, general, resource, group, list |
| `resource-linked` | Resource Linked | azure, microsoft, general, resource, linked |
| `scheduler` | Scheduler | azure, microsoft, general, scheduler |
| `search` | Search | azure, microsoft, general, search |
| `server-farm` | Server Farm | azure, microsoft, general, server, farm |
| `ssd` | SSD | azure, microsoft, general, ssd |
| `storage-azure-files` | Storage Azure Files | azure, microsoft, general, storage, files |
| `storage-container` | Storage Container | azure, microsoft, general, storage, container |
| `storage-queue` | Storage Queue | azure, microsoft, general, storage, queue |
| `table` | Table | azure, microsoft, general, table |
| `tags` | Tags | azure, microsoft, general, tags |
| `tfs-vc-repository` | TFS VC Repository | azure, microsoft, general, tfs, vc, repository |
| `toolbox` | Toolbox | azure, microsoft, general, toolbox |
| `versions` | Versions | azure, microsoft, general, versions |
| `website-power` | Website Power | azure, microsoft, general, website, power |
| `website-staging` | Website Staging | azure, microsoft, general, website, staging |
| `web-slots` | Web Slots | azure, microsoft, general, web, slots |
| `web-test` | Web Test | azure, microsoft, general, web, test |
| `workbooks` | Workbooks | azure, microsoft, general, workbooks |
| `workflow` | Workflow | azure, microsoft, general, workflow |
| `backlog` | Backlog | azure, microsoft, general, backlog |
| `media` | Media | azure, microsoft, general, media |
| `module` | Module | azure, microsoft, general, module |
| `search-grid` | Search Grid | azure, microsoft, general, search, grid |
| `arc-kubernetes` | Arc Kubernetes | azure, microsoft, hybrid, multicloud, arc, kubernetes |
| `workload-orchestration` | Workload Orchestration | azure, microsoft, hybrid, multicloud, workload, orchestration |
| `azure-operator-5g-core` | Azure Operator 5G Core | azure, microsoft, hybrid, multicloud, operator, 5g, core |
| `azure-operator-nexus` | Azure Operator Nexus | azure, microsoft, hybrid, multicloud, operator, nexus |
| `azure-operator-insights` | Azure Operator Insights | azure, microsoft, hybrid, multicloud, operator, insights |
| `azure-operator-service-manager` | Azure Operator Service Manager | azure, microsoft, hybrid, multicloud, operator, service, manager |
| `azure-programmable-connectivity` | Azure Programmable Connectivity | azure, microsoft, hybrid, multicloud, programmable, connectivity |
| `azure-local` | Azure Local | azure, microsoft, hybrid, multicloud, local |
| `edge-storage-accelerator` | Edge Storage Accelerator | azure, microsoft, hybrid, multicloud, edge, storage, accelerator |
| `azure-monitor-pipeline` | Azure Monitor Pipeline | azure, microsoft, hybrid, multicloud, monitor, pipeline |
| `ai-at-edge` | AI At Edge | azure, microsoft, hybrid, multicloud, ai, at, edge |
| `security` | Security | azure, microsoft, identity, security |
| `administrative-units` | Administrative Units | azure, microsoft, identity, administrative, units |
| `multi-tenancy` | Multi Tenancy | azure, microsoft, identity, multi, tenancy |
| `verifiable-credentials` | Verifiable Credentials | azure, microsoft, identity, verifiable, credentials |
| `entra-privleged-identity-management` | Entra Privleged Identity Management | azure, microsoft, identity, entra, privleged, management |
| `api-proxy` | API Proxy | azure, microsoft, identity, api, proxy |
| `tenant-properties` | Tenant Properties | azure, microsoft, identity, tenant, properties |
| `entra-identity-custom-roles` | Entra Identity Custom Roles | azure, microsoft, identity, entra, custom, roles |
| `entra-identity-licenses` | Entra Identity Licenses | azure, microsoft, identity, entra, licenses |
| `entra-connect` | Entra Connect | azure, microsoft, identity, entra, connect |
| `entra-verified-id` | Entra Verified ID | azure, microsoft, identity, entra, verified, id |
| `verification-as-a-service` | Verification As A Service | azure, microsoft, identity, verification, as, a, service |
| `multi-factor-authentication` | Multi Factor Authentication | azure, microsoft, identity, multi, factor, authentication |
| `entra-global-secure-access` | Entra Global Secure Access | azure, microsoft, identity, entra, global, secure, access |
| `external-identities` | External Identities | azure, microsoft, identity, external, identities |
| `entra-private-access` | Entra Private Access | azure, microsoft, identity, entra, private, access |
| `entra-internet-access` | Entra Internet Access | azure, microsoft, identity, entra, internet, access |
| `external-id` | External ID | azure, microsoft, identity, external, id |
| `external-id-modified` | External ID Modified | azure, microsoft, identity, external, id, modified |
| `entra-connect-sync` | Entra Connect Sync | azure, microsoft, identity, entra, connect, sync |
| `user-subscriptions` | User Subscriptions | azure, microsoft, identity, user, subscriptions |
| `entra-domain-services` | Entra Domain Services | azure, microsoft, identity, entra, domain, services |
| `groups` | Groups | azure, microsoft, identity, groups |
| `active-directory-connect-health` | Active Directory Connect Health | azure, microsoft, identity, active, directory, connect, health |
| `entra-connect-health` | Entra Connect Health | azure, microsoft, identity, entra, connect, health |
| `enterprise-applications` | Enterprise Applications | azure, microsoft, identity, enterprise, applications |
| `entra-managed-identities` | Entra Managed Identities | azure, microsoft, identity, entra, managed, identities |
| `managed-identities` | Managed Identities | azure, microsoft, identity, managed, identities |
| `azure-ad-b2c` | Azure AD B2C | azure, microsoft, identity, ad, b2c |
| `azure-information-protection` | Azure Information Protection | azure, microsoft, identity, information, protection |
| `users` | Users | azure, microsoft, identity, users |
| `entra-id-protection` | Entra ID Protection | azure, microsoft, identity, entra, id, protection |
| `app-registrations` | App Registrations | azure, microsoft, identity, app, registrations |
| `identity-governance` | Identity Governance | azure, microsoft, identity, governance |
| `entra-identity-roles-and-administrators` | Entra Identity Roles And Administrators | azure, microsoft, identity, entra, roles, and, administrators |
| `user-settings` | User Settings | azure, microsoft, identity, user, settings |
| `integration-service-environments` | Integration Service Environments | azure, microsoft, integration, service, environments |
| `azure-databox-gateway` | Azure Databox Gateway | azure, microsoft, integration, databox, gateway |
| `partner-topic` | Partner Topic | azure, microsoft, integration, partner, topic |
| `system-topic` | System Topic | azure, microsoft, integration, system, topic |
| `partner-registration` | Partner Registration | azure, microsoft, integration, partner, registration |
| `partner-namespace` | Partner Namespace | azure, microsoft, integration, partner, namespace |
| `logic-apps` | Logic Apps | azure, microsoft, integration, logic, apps |
| `pubsub` | Pubsub | azure, microsoft, integration, pubsub |
| `logic-apps-template` | Logic Apps Template | azure, microsoft, integration, logic, apps, template |
| `integration-environments` | Integration Environments | azure, microsoft, integration, environments |
| `business-process-tracking` | Business Process Tracking | azure, microsoft, integration, business, process, tracking |
| `storsimple-device-managers` | StorSimple Device Managers | azure, microsoft, integration, storsimple, device, managers |
| `event-grid-topics` | Event Grid Topics | azure, microsoft, integration, event, grid, topics |
| `relays` | Relays | azure, microsoft, integration, relays |
| `azure-api-for-fhir` | Azure API For FHIR | azure, microsoft, integration, api, for, fhir |
| `software-as-a-service` | Software As A Service | azure, microsoft, integration, software, as, a, service |
| `event-grid-domains` | Event Grid Domains | azure, microsoft, integration, event, grid, domains |
| `azure-data-catalog` | Azure Data Catalog | azure, microsoft, integration, data, catalog |
| `integration-accounts` | Integration Accounts | azure, microsoft, integration, accounts |
| `app-configuration` | App Configuration | azure, microsoft, integration, app, configuration |
| `sendgrid-accounts` | SendGrid Accounts | azure, microsoft, integration, sendgrid, accounts |
| `event-grid-subscriptions` | Event Grid Subscriptions | azure, microsoft, integration, event, grid, subscriptions |
| `logic-apps-custom-connector` | Logic Apps Custom Connector | azure, microsoft, integration, logic, apps, custom, connector |
| `azure-service-bus` | Azure Service Bus | azure, microsoft, integration, service, bus |
| `device-security-apple` | Device Security Apple | azure, microsoft, intune, device, security, apple |
| `device-security-google` | Device Security Google | azure, microsoft, intune, device, security, google |
| `device-security-windows` | Device Security Windows | azure, microsoft, intune, device, security, windows |
| `engage-center-connect` | Engage Center Connect | azure, microsoft, intune, engage, center, connect |
| `intune` | Intune | azure, microsoft, intune |
| `ebooks` | eBooks | azure, microsoft, intune, ebooks |
| `client-apps` | Client Apps | azure, microsoft, intune, client, apps |
| `devices` | Devices | azure, microsoft, intune, devices |
| `device-compliance` | Device Compliance | azure, microsoft, intune, device, compliance |
| `software-updates` | Software Updates | azure, microsoft, intune, software, updates |
| `security-baselines` | Security Baselines | azure, microsoft, intune, security, baselines |
| `device-enrollment` | Device Enrollment | azure, microsoft, intune, device, enrollment |
| `device-configuration` | Device Configuration | azure, microsoft, intune, device, configuration |
| `exchange-access` | Exchange Access | azure, microsoft, intune, exchange, access |
| `tenant-status` | Tenant Status | azure, microsoft, intune, tenant, status |
| `intune-for-education` | Intune For Education | azure, microsoft, intune, for, education |
| `intune-app-protection` | Intune App Protection | azure, microsoft, intune, app, protection |
| `mindaro` | Mindaro | azure, microsoft, intune, mindaro |
| `digital-twins` | Digital Twins | azure, microsoft, iot, digital, twins |
| `industrial-iot` | Industrial IoT | azure, microsoft, iot, industrial |
| `azure-stack-hci-sizer` | Azure Stack HCI Sizer | azure, microsoft, iot, stack, hci, sizer |
| `stack-hci-premium` | Stack HCI Premium | azure, microsoft, iot, stack, hci, premium |
| `azure-iot-operations` | Azure IoT Operations | azure, microsoft, iot, operations |
| `hybrid-connectivity-hub` | Hybrid Connectivity Hub | azure, microsoft, iot, hybrid, connectivity, hub |
| `notification-hub-namespaces` | Notification Hub Namespaces | azure, microsoft, iot, notification, hub, namespaces |
| `time-series-insights-environments` | Time Series Insights Environments | azure, microsoft, iot, time, series, insights, environments |
| `iot-hub` | IoT Hub | azure, microsoft, iot, hub |
| `iot-central-applications` | IoT Central Applications | azure, microsoft, iot, central, applications |
| `azure-maps-accounts` | Azure Maps Accounts | azure, microsoft, iot, maps, accounts |
| `iot-edge` | IoT Edge | azure, microsoft, iot, edge |
| `time-series-insights-event-sources` | Time Series Insights Event Sources | azure, microsoft, iot, time, series, insights, event, sources |
| `time-series-insights-access-policies` | Time Series Insights Access Policies | azure, microsoft, iot, time, series, insights, access, policies |
| `time-series-data-sets` | Time Series Data Sets | azure, microsoft, iot, time, series, data, sets |
| `windows10-core-services` | Windows10 Core Services | azure, microsoft, iot, windows10, core, services |
| `device-provisioning-services` | Device Provisioning Services | azure, microsoft, iot, device, provisioning, services |
| `monitor` | Monitor | azure, microsoft, management, governance, monitor |
| `alerts` | Alerts | azure, microsoft, management, governance, alerts |
| `advisor` | Advisor | azure, microsoft, management, governance, advisor |
| `blueprints` | Blueprints | azure, microsoft, management, governance, blueprints |
| `activity-log` | Activity Log | azure, microsoft, management, governance, activity, log |
| `diagnostics-settings` | Diagnostics Settings | azure, microsoft, management, governance, diagnostics, settings |
| `scheduler-job-collections` | Scheduler Job Collections | azure, microsoft, management, governance, scheduler, job, collections |
| `compliance` | Compliance | azure, microsoft, management, governance, compliance |
| `my-customers` | My Customers | azure, microsoft, management, governance, my, customers |
| `recovery-services-vaults` | Recovery Services Vaults | azure, microsoft, management, governance, recovery, services, vaults |
| `metrics` | Metrics | azure, microsoft, management, governance, metrics |
| `solutions` | Solutions | azure, microsoft, management, governance, solutions |
| `automation-accounts` | Automation Accounts | azure, microsoft, management, governance, automation, accounts |
| `operation-log-classic` | Operation Log (Classic) | azure, microsoft, management, governance, operation, log, classic |
| `service-providers` | Service Providers | azure, microsoft, management, governance, service, providers |
| `education` | Education | azure, microsoft, management, governance, education |
| `service-catalog-mad` | Service Catalog MAD | azure, microsoft, management, governance, service, catalog, mad |
| `intune-trends` | Intune Trends | azure, microsoft, management, governance, intune, trends |
| `azure-lighthouse` | Azure Lighthouse | azure, microsoft, management, governance, lighthouse |
| `universal-print` | Universal Print | azure, microsoft, management, governance, universal, print |
| `azure-arc` | Azure Arc | azure, microsoft, management, governance, arc |
| `arc-machines` | Arc Machines | azure, microsoft, management, governance, arc, machines |
| `service-group-relationships` | Service Group Relationships | azure, microsoft, management, governance, service, group, relationships |
| `resources-provider` | Resources Provider | azure, microsoft, management, governance, resources, provider |
| `user-privacy` | User Privacy | azure, microsoft, management, governance, user, privacy |
| `managed-desktop` | Managed Desktop | azure, microsoft, management, governance, managed, desktop |
| `managed-applications-center` | Managed Applications Center | azure, microsoft, management, governance, managed, applications, center |
| `customer-lockbox-for-microsoft-azure` | Customer Lockbox For Microsoft Azure | azure, microsoft, management, governance, customer, lockbox, for |
| `policy` | Policy | azure, microsoft, management, governance, policy |
| `resource-graph-explorer` | Resource Graph Explorer | azure, microsoft, management, governance, resource, graph, explorer |
| `machinesazurearc` | MachinesAzureArc | azure, microsoft, management, governance, machinesazurearc |
| `keys` | Keys | azure, microsoft, menu, keys |
| `data-box` | Data Box | azure, microsoft, migrate, data, box |
| `azure-migrate` | Azure Migrate | azure, microsoft, migrate |
| `remote-rendering` | Remote Rendering | azure, microsoft, mixed, reality, remote, rendering |
| `spatial-anchor-accounts` | Spatial Anchor Accounts | azure, microsoft, mixed, reality, spatial, anchor, accounts |
| `azure-monitors-for-sap-solutions` | Azure Monitors For SAP Solutions | azure, microsoft, monitor, monitors, for, sap, solutions |
| `network-watcher` | Network Watcher | azure, microsoft, monitor, network, watcher |
| `auto-scale` | Auto Scale | azure, microsoft, monitor, auto, scale |
| `azure-firewall-manager` | Azure Firewall Manager | azure, microsoft, networking, firewall, manager |
| `azure-firewall-policy` | Azure Firewall Policy | azure, microsoft, networking, firewall, policy |
| `private-link` | Private Link | azure, microsoft, networking, private, link |
| `ip-groups` | IP Groups | azure, microsoft, networking, ip, groups |
| `virtual-wan-hub` | Virtual WAN Hub | azure, microsoft, networking, virtual, wan, hub |
| `private-link-service` | Private Link Service | azure, microsoft, networking, private, link, service |
| `resource-management-private-link` | Resource Management Private Link | azure, microsoft, networking, resource, management, private, link |
| `load-balancer-hub` | Load Balancer Hub | azure, microsoft, networking, load, balancer, hub |
| `bastions` | Bastions | azure, microsoft, networking, bastions |
| `virtual-router` | Virtual Router | azure, microsoft, networking, virtual, router |
| `connected-cache` | Connected Cache | azure, microsoft, networking, connected, cache |
| `spot-vmss` | Spot VMSS | azure, microsoft, networking, spot, vmss |
| `spot-vm` | Spot VM | azure, microsoft, networking, spot, vm |
| `subnet` | Subnet | azure, microsoft, networking, subnet |
| `dns-private-resolver` | DNS Private Resolver | azure, microsoft, networking, dns, private, resolver |
| `edge-actions` | Edge Actions | azure, microsoft, networking, edge, actions |
| `azure-communications-gateway` | Azure Communications Gateway | azure, microsoft, networking, communications, gateway |
| `application-gateway-containers` | Application Gateway Containers | azure, microsoft, networking, application, gateway, containers |
| `dns-security-policy` | DNS Security Policy | azure, microsoft, networking, dns, security, policy |
| `vnet-appliance` | VNet Appliance | azure, microsoft, networking, vnet, appliance |
| `dns-multistack` | DNS Multistack | azure, microsoft, networking, dns, multistack |
| `atm-multistack` | ATM Multistack | azure, microsoft, networking, atm, multistack |
| `ip-address-manager` | IP Address Manager | azure, microsoft, networking, ip, address, manager |
| `network-foundation-hub` | Network Foundation Hub | azure, microsoft, networking, network, foundation, hub |
| `network-security-hub` | Network Security Hub | azure, microsoft, networking, network, security, hub |
| `vpnclientwindows` | VPNClientWindows | azure, microsoft, networking, vpnclientwindows |
| `virtual-networks` | Virtual Networks | azure, microsoft, networking, virtual, networks |
| `load-balancers` | Load Balancers | azure, microsoft, networking, load, balancers |
| `virtual-network-gateways` | Virtual Network Gateways | azure, microsoft, networking, virtual, network, gateways |
| `dns-zones` | DNS Zones | azure, microsoft, networking, dns, zones |
| `traffic-manager-profiles` | Traffic Manager Profiles | azure, microsoft, networking, traffic, manager, profiles |
| `network-security-groups` | Network Security Groups | azure, microsoft, networking, network, security, groups |
| `public-ip-addresses-classic` | Public IP Addresses (Classic) | azure, microsoft, networking, public, ip, addresses, classic |
| `public-ip-addresses` | Public IP Addresses | azure, microsoft, networking, public, ip, addresses |
| `on-premises-data-gateways` | On Premises Data Gateways | azure, microsoft, networking, on, premises, data, gateways |
| `route-filters` | Route Filters | azure, microsoft, networking, route, filters |
| `ddos-protection-plans` | DDoS Protection Plans | azure, microsoft, networking, ddos, protection, plans |
| `front-door-and-cdn-profiles` | Front Door And CDN Profiles | azure, microsoft, networking, front, door, and, cdn, profiles |
| `virtual-networks-classic` | Virtual Networks (Classic) | azure, microsoft, networking, virtual, networks, classic |
| `application-gateways` | Application Gateways | azure, microsoft, networking, application, gateways |
| `local-network-gateways` | Local Network Gateways | azure, microsoft, networking, local, network, gateways |
| `expressroute-circuits` | ExpressRoute Circuits | azure, microsoft, networking, expressroute, circuits |
| `network-interfaces` | Network Interfaces | azure, microsoft, networking, network, interfaces |
| `connections` | Connections | azure, microsoft, networking, connections |
| `route-tables` | Route Tables | azure, microsoft, networking, route, tables |
| `firewalls` | Firewalls | azure, microsoft, networking, firewalls |
| `service-endpoint-policies` | Service Endpoint Policies | azure, microsoft, networking, service, endpoint, policies |
| `nat` | NAT | azure, microsoft, networking, nat |
| `virtual-wans` | Virtual WANs | azure, microsoft, networking, virtual, wans |
| `web-application-firewall-policies-waf` | Web Application Firewall Policies(WAF) | azure, microsoft, networking, web, application, firewall, policies, waf |
| `proximity-placement-groups` | Proximity Placement Groups | azure, microsoft, networking, proximity, placement, groups |
| `reserved-ip-addresses-classic` | Reserved IP Addresses (Classic) | azure, microsoft, networking, reserved, ip, addresses, classic |
| `public-ip-prefixes` | Public IP Prefixes | azure, microsoft, networking, public, ip, prefixes |
| `toolchain-orchestrator` | Toolchain Orchestrator | azure, microsoft, new, icons, toolchain, orchestrator |
| `landing-zone` | Landing Zone | azure, microsoft, new, icons, landing, zone |
| `zero-30777508-icon-service-service-group-relationships` | 030777508 Icon Service Service Group Relationships | azure, microsoft, new, icons, icon, service, group, relationships |
| `azure-access-point` | Azure Access Point | azure, microsoft, new, icons, access, point |
| `microsoft-discovery` | Microsoft Discovery | azure, microsoft, new, icons, discovery |
| `azure-data-transfer` | Azure Data Transfer | azure, microsoft, new, icons, data, transfer |
| `agentic-web-apps` | Agentic Web Apps | azure, microsoft, new, icons, agentic, web, apps |
| `resiliency` | Resiliency | azure, microsoft, new, icons, resiliency |
| `ddos-custom-policy` | DDoS Custom Policy | azure, microsoft, new, icons, ddos, custom, policy |
| `disconnected-operations` | Disconnected Operations | azure, microsoft, new, icons, disconnected, operations |
| `azure-data-sharing` | Azure Data Sharing | azure, microsoft, new, icons, data, sharing |
| `azure-confidential-clean-rooms` | Azure Confidential Clean Rooms | azure, microsoft, new, icons, confidential, clean, rooms |
| `ai-gateway` | AI Gateway | azure, microsoft, new, icons, ai, gateway |
| `aca-sandboxes` | ACA Sandboxes | azure, microsoft, new, icons, aca, sandboxes |
| `azure-horizondb` | Azure HorizonDB | azure, microsoft, new, icons, horizondb |
| `azure-encrypted-transport` | Azure Encrypted Transport | azure, microsoft, new, icons, encrypted, transport |
| `ai-manager` | AI Manager | azure, microsoft, new, icons, ai, manager |
| `app-service-builder` | App Service Builder | azure, microsoft, new, icons, app, service, builder |
| `azure-device-registry` | Azure Device Registry | azure, microsoft, new, icons, device, registry |
| `azure-virtual-desktop` | Azure Virtual Desktop | azure, microsoft, other, virtual, desktop |
| `ssh-keys` | SSH Keys | azure, microsoft, other, ssh, keys |
| `internet-analyzer-profiles` | Internet Analyzer Profiles | azure, microsoft, other, internet, analyzer, profiles |
| `azure-cloud-shell` | Azure Cloud Shell | azure, microsoft, other, cloud, shell |
| `video-analyzers` | Video Analyzers | azure, microsoft, other, video, analyzers |
| `expressroute-direct` | ExpressRoute Direct | azure, microsoft, other, expressroute, direct |
| `cost-export` | Cost Export | azure, microsoft, other, cost, export |
| `azure-communication-services` | Azure Communication Services | azure, microsoft, other, communication, services |
| `peering-service` | Peering Service | azure, microsoft, other, peering, service |
| `azure-network-function-manager-functions` | Azure Network Function Manager Functions | azure, microsoft, other, network, function, manager, functions |
| `log-analytics-query-pack` | Log Analytics Query Pack | azure, microsoft, other, log, analytics, query, pack |
| `azure-vmware-solution` | Azure VMware Solution | azure, microsoft, other, vmware, solution |
| `peerings` | Peerings | azure, microsoft, other, peerings |
| `dashboard-hub` | Dashboard Hub | azure, microsoft, other, dashboard, hub |
| `azure-video-indexer` | Azure Video Indexer | azure, microsoft, other, video, indexer |
| `avs-vm` | AVS VM | azure, microsoft, other, avs, vm |
| `arc-postgresql` | Arc PostgreSQL | azure, microsoft, other, arc, postgresql |
| `arc-sql-managed-instance` | Arc SQL Managed Instance | azure, microsoft, other, arc, sql, managed, instance |
| `arc-sql-server` | Arc SQL Server | azure, microsoft, other, arc, sql, server |
| `data-collection-rules` | Data Collection Rules | azure, microsoft, other, data, collection, rules |
| `resource-mover` | Resource Mover | azure, microsoft, other, resource, mover |
| `azure-chaos-studio` | Azure Chaos Studio | azure, microsoft, other, chaos, studio |
| `network-managers` | Network Managers | azure, microsoft, other, network, managers |
| `dedicated-hsm` | Dedicated HSM | azure, microsoft, other, dedicated, hsm |
| `modular-data-center` | Modular Data Center | azure, microsoft, other, modular, data, center |
| `template-specs` | Template Specs | azure, microsoft, other, template, specs |
| `arc-data-services` | Arc Data Services | azure, microsoft, other, arc, data, services |
| `azure-backup-center` | Azure Backup Center | azure, microsoft, other, backup, center |
| `backup-vault` | Backup Vault | azure, microsoft, other, backup, vault |
| `device-update-iot-hub` | Device Update IoT Hub | azure, microsoft, other, device, update, iot, hub |
| `fiji` | Fiji | azure, microsoft, other, fiji |
| `azure-monitor-dashboard` | Azure Monitor Dashboard | azure, microsoft, other, monitor, dashboard |
| `scvmm-management-servers` | SCVMM Management Servers | azure, microsoft, other, scvmm, management, servers |
| `cloud-services-extended-support` | Cloud Services (extended Support) | azure, microsoft, other, cloud, services, extended, support |
| `azure-support-center-blue` | Azure Support Center Blue | azure, microsoft, other, support, center, blue |
| `web-app-plus-database` | Web App + Database | azure, microsoft, other, web, app, database |
| `azure-hpc-workbenches` | Azure HPC Workbenches | azure, microsoft, other, hpc, workbenches |
| `disk-pool` | Disk Pool | azure, microsoft, other, disk, pool |
| `bare-metal-infrastructure` | Bare Metal Infrastructure | azure, microsoft, other, bare, metal, infrastructure |
| `connected-vehicle-platform` | Connected Vehicle Platform | azure, microsoft, other, connected, vehicle, platform |
| `private-endpoints` | Private Endpoints | azure, microsoft, other, private, endpoints |
| `open-supply-chain-platform` | Open Supply Chain Platform | azure, microsoft, other, open, supply, chain, platform |
| `aquila` | Aquila | azure, microsoft, other, aquila |
| `reserved-capacity` | Reserved Capacity | azure, microsoft, other, reserved, capacity |
| `custom-ip-prefix` | Custom IP Prefix | azure, microsoft, other, custom, ip, prefix |
| `fhir-service` | FHIR Service | azure, microsoft, other, fhir, service |
| `medtech-service` | MedTech Service | azure, microsoft, other, medtech, service |
| `managed-instance-apache-cassandra` | Managed Instance Apache Cassandra | azure, microsoft, other, managed, instance, apache, cassandra |
| `confidential-ledgers` | Confidential Ledgers | azure, microsoft, other, confidential, ledgers |
| `test-base` | Test Base | azure, microsoft, other, test, base |
| `azure-orbital` | Azure Orbital | azure, microsoft, other, orbital |
| `capacity-reservation-groups` | Capacity Reservation Groups | azure, microsoft, other, capacity, reservation, groups |
| `windows-notification-services` | Windows Notification Services | azure, microsoft, other, windows, notification, services |
| `azure-network-function-manager` | Azure Network Function Manager | azure, microsoft, other, network, function, manager |
| `mission-landing-zone` | Mission Landing Zone | azure, microsoft, other, mission, landing, zone |
| `mobile-networks` | Mobile Networks | azure, microsoft, other, mobile, networks |
| `vm-app-definitions` | VM App Definitions | azure, microsoft, other, vm, app, definitions |
| `vm-app-versions` | VM App Versions | azure, microsoft, other, vm, app, versions |
| `azure-edge-hardware-center` | Azure Edge Hardware Center | azure, microsoft, other, edge, hardware, center |
| `resource-guard` | Resource Guard | azure, microsoft, other, resource, guard |
| `ceres` | Ceres | azure, microsoft, other, ceres |
| `azurite` | Azurite | azure, microsoft, other, azurite |
| `update-management-center` | Update Management Center | azure, microsoft, other, update, management, center |
| `community-images` | Community Images | azure, microsoft, other, community, images |
| `vm-image-version` | VM Image Version | azure, microsoft, other, vm, image, version |
| `savings-plans` | Savings Plans | azure, microsoft, other, savings, plans |
| `worker-container-app` | Worker Container App | azure, microsoft, other, worker, container, app |
| `azure-managed-grafana` | Azure Managed Grafana | azure, microsoft, other, managed, grafana |
| `targets-management` | Targets Management | azure, microsoft, other, targets, management |
| `storage-functions` | Storage Functions | azure, microsoft, other, storage, functions |
| `sonic-dash` | Sonic Dash | azure, microsoft, other, sonic, dash |
| `compliance-center` | Compliance Center | azure, microsoft, other, compliance, center |
| `network-security-perimeters` | Network Security Perimeters | azure, microsoft, other, network, security, perimeters |
| `azure-load-testing` | Azure Load Testing | azure, microsoft, other, load, testing |
| `virtual-visits-builder` | Virtual Visits Builder | azure, microsoft, other, virtual, visits, builder |
| `azure-quotas` | Azure Quotas | azure, microsoft, other, quotas |
| `container-apps-environments` | Container Apps Environments | azure, microsoft, other, container, apps, environments |
| `app-compliance-automation` | App Compliance Automation | azure, microsoft, other, app, compliance, automation |
| `virtual-instance-for-sap` | Virtual Instance For SAP | azure, microsoft, other, virtual, instance, for, sap |
| `azure-center-for-sap` | Azure Center For SAP | azure, microsoft, other, center, for, sap |
| `azure-storage-mover` | Azure Storage Mover | azure, microsoft, other, storage, mover |
| `central-service-instance-for-sap` | Central Service Instance For SAP | azure, microsoft, other, central, service, instance, for, sap |
| `kubernetes-fleet-manager` | Kubernetes Fleet Manager | azure, microsoft, other, kubernetes, fleet, manager |
| `express-route-traffic-collector` | Express Route Traffic Collector | azure, microsoft, other, express, route, traffic, collector |
| `database-instance-for-sap` | Database Instance For SAP | azure, microsoft, other, database, instance, for, sap |
| `elastic-san` | Elastic SAN | azure, microsoft, other, elastic, san |
| `microsoft-dev-box` | Microsoft Dev Box | azure, microsoft, other, dev, box |
| `azure-deployment-environments` | Azure Deployment Environments | azure, microsoft, other, deployment, environments |
| `azure-dev-tunnels` | Azure Dev Tunnels | azure, microsoft, other, dev, tunnels |
| `promethus` | Promethus | azure, microsoft, other, promethus |
| `azure-sustainability` | Azure Sustainability | azure, microsoft, other, sustainability |
| `icm-troubleshooting` | IcM Troubleshooting | azure, microsoft, other, icm, troubleshooting |
| `osconfig` | OSConfig | azure, microsoft, other, osconfig |
| `azure-enclaves` | Azure Enclaves | azure, microsoft, other, enclaves |
| `aks-istio` | AKS Istio | azure, microsoft, other, aks, istio |
| `defender-cm-local-manager` | Defender CM Local Manager | azure, microsoft, other, defender, cm, local, manager |
| `defender-external-management` | Defender External Management | azure, microsoft, other, defender, external, management |
| `defender-freezer-monitor` | Defender Freezer Monitor | azure, microsoft, other, defender, freezer, monitor |
| `defender-historian` | Defender Historian | azure, microsoft, other, defender, historian |
| `defender-hmi` | Defender HMI | azure, microsoft, other, defender, hmi |
| `defender-marquee` | Defender Marquee | azure, microsoft, other, defender, marquee |
| `defender-robot-controller` | Defender Robot Controller | azure, microsoft, other, defender, robot, controller |
| `defender-sensor` | Defender Sensor | azure, microsoft, other, defender, sensor |
| `defender-slot` | Defender Slot | azure, microsoft, other, defender, slot |
| `defender-web-guiding-system` | Defender Web Guiding System | azure, microsoft, other, defender, web, guiding, system |
| `defender-dcs-controller` | Defender DCS Controller | azure, microsoft, other, defender, dcs, controller |
| `defender-distributer-control-system` | Defender Distributer Control System | azure, microsoft, other, defender, distributer, control, system |
| `defender-engineering-station` | Defender Engineering Station | azure, microsoft, other, defender, engineering, station |
| `defender-industrial-packaging-system` | Defender Industrial Packaging System | azure, microsoft, other, defender, industrial, packaging, system |
| `defender-industrial-printer` | Defender Industrial Printer | azure, microsoft, other, defender, industrial, printer |
| `defender-industrial-scale-system` | Defender Industrial Scale System | azure, microsoft, other, defender, industrial, scale, system |
| `defender-industrial-robot` | Defender Industrial Robot | azure, microsoft, other, defender, industrial, robot |
| `defender-meter` | Defender Meter | azure, microsoft, other, defender, meter |
| `defender-plc` | Defender PLC | azure, microsoft, other, defender, plc |
| `defender-pneumatic-device` | Defender Pneumatic Device | azure, microsoft, other, defender, pneumatic, device |
| `defender-programable-board` | Defender Programable Board | azure, microsoft, other, defender, programable, board |
| `defender-relay` | Defender Relay | azure, microsoft, other, defender, relay |
| `defender-rtu` | Defender RTU | azure, microsoft, other, defender, rtu |
| `hdi-aks-cluster` | HDI AKS Cluster | azure, microsoft, other, hdi, aks, cluster |
| `azure-consumption-commitment` | Azure Consumption Commitment | azure, microsoft, other, consumption, commitment |
| `monitor-health-models` | Monitor Health Models | azure, microsoft, other, monitor, health, models |
| `wac-installer` | WAC Installer | azure, microsoft, other, wac, installer |
| `breeze` | Breeze | azure, microsoft, other, breeze |
| `azure-a` | Azure A | azure, microsoft, other, a |
| `edge-management` | Edge Management | azure, microsoft, other, edge, management |
| `azure-sphere` | Azure Sphere | azure, microsoft, other, sphere |
| `exchange-on-premises-access` | Exchange On Premises Access | azure, microsoft, other, exchange, on, premises, access |
| `wac` | WAC | azure, microsoft, other, wac |
| `azureattestation` | AzureAttestation | azure, microsoft, other, azureattestation |
| `rtos` | RTOS | azure, microsoft, other, rtos |
| `web-jobs` | Web Jobs | azure, microsoft, other, web, jobs |
| `detonation` | Detonation | azure, microsoft, security, detonation |
| `microsoft-defender-for-iot` | Microsoft Defender For IoT | azure, microsoft, security, defender, for, iot |
| `microsoft-defender-easm` | Microsoft Defender EASM | azure, microsoft, security, defender, easm |
| `identity-secure-score` | Identity Secure Score | azure, microsoft, security, identity, secure, score |
| `entra-identity-risky-signins` | Entra Identity Risky Signins | azure, microsoft, security, entra, identity, risky, signins |
| `entra-identity-risky-users` | Entra Identity Risky Users | azure, microsoft, security, entra, identity, risky, users |
| `multifactor-authentication` | Multifactor Authentication | azure, microsoft, security, multifactor, authentication |
| `conditional-access` | Conditional Access | azure, microsoft, security, conditional, access |
| `microsoft-defender-for-cloud` | Microsoft Defender For Cloud | azure, microsoft, security, defender, for, cloud |
| `application-security-groups` | Application Security Groups | azure, microsoft, security, application, groups |
| `key-vaults` | Key Vaults | azure, microsoft, security, key, vaults |
| `azure-sentinel` | Azure Sentinel | azure, microsoft, security, sentinel |
| `extendedsecurityupdates` | ExtendedSecurityUpdates | azure, microsoft, security, extendedsecurityupdates |
| `azure-hcp-cache` | Azure HCP Cache | azure, microsoft, storage, hcp, cache |
| `data-virtualization` | Data Virtualization | azure, microsoft, storage, data, virtualization |
| `storage-hubs` | Storage Hubs | azure, microsoft, storage, hubs |
| `storage-actions` | Storage Actions | azure, microsoft, storage, actions |
| `managed-file-shares` | Managed File Shares | azure, microsoft, storage, managed, file, shares |
| `storage-accounts` | Storage Accounts | azure, microsoft, storage, accounts |
| `storage-accounts-classic` | Storage Accounts (Classic) | azure, microsoft, storage, accounts, classic |
| `data-lake-storage-gen1` | Data Lake Storage Gen1 | azure, microsoft, storage, data, lake, gen1 |
| `storage-explorer` | Storage Explorer | azure, microsoft, storage, explorer |
| `storsimple-data-managers` | StorSimple Data Managers | azure, microsoft, storage, storsimple, data, managers |
| `storage-sync-services` | Storage Sync Services | azure, microsoft, storage, sync, services |
| `azure-netapp-files` | Azure NetApp Files | azure, microsoft, storage, netapp, files |
| `data-share-invitations` | Data Share Invitations | azure, microsoft, storage, data, share, invitations |
| `data-shares` | Data Shares | azure, microsoft, storage, data, shares |
| `import-export-jobs` | Import Export Jobs | azure, microsoft, storage, import, export, jobs |
| `azure-fileshares` | Azure Fileshares | azure, microsoft, storage, fileshares |
| `static-apps` | Static Apps | azure, microsoft, web, static, apps |
| `api-center` | API Center | azure, microsoft, web, api, center |
| `app-space` | App Space | azure, microsoft, web, app, space |
| `app-space-component` | App Space Component | azure, microsoft, web, app, space, component |
| `signalr` | SignalR | azure, microsoft, web, signalr |
| `azure-media-service` | Azure Media Service | azure, microsoft, web, media, service |

<!-- The end of the rows of lonely-chart/azure. -->

### lonely-chart/gcp 0.1.0

<!-- The rows of lonely-chart/gcp, written by tools/import_cloud.py. -->

| Identifier | Drawing | Tags |
|---|---|---|
| `access-context-manager` | Access Context Manager | gcp, google, cloud, access, context, manager |
| `administration` | Administration | gcp, google, cloud, administration |
| `advanced-agent-modeling` | Advanced Agent Modeling | gcp, google, cloud, advanced, agent, modeling |
| `advanced-solutions-lab` | Advanced Solutions Lab | gcp, google, cloud, advanced, solutions, lab |
| `agent-assist` | Agent Assist | gcp, google, cloud, agent, assist |
| `ai-hub` | AI Hub | gcp, google, cloud, ai, hub |
| `ai-platform` | AI Platform | gcp, google, cloud, ai, platform |
| `ai-platform-unified` | AI Platform Unified | gcp, google, cloud, ai, platform, unified |
| `analytics-hub` | Analytics Hub | gcp, google, cloud, analytics, hub |
| `anthos` | Anthos | gcp, google, cloud, anthos |
| `anthos-config-management` | Anthos Config Management | gcp, google, cloud, anthos, config, management |
| `anthos-service-mesh` | Anthos Service Mesh | gcp, google, cloud, anthos, service, mesh |
| `api` | API | gcp, google, cloud, api |
| `api-analytics` | API Analytics | gcp, google, cloud, api, analytics |
| `api-monetization` | API Monetization | gcp, google, cloud, api, monetization |
| `apigee-api-platform` | Apigee API Platform | gcp, google, cloud, apigee, api, platform |
| `apigee-sense` | Apigee Sense | gcp, google, cloud, apigee, sense |
| `app-engine` | App Engine | gcp, google, cloud, app, engine |
| `artifact-registry` | Artifact Registry | gcp, google, cloud, artifact, registry |
| `asset-inventory` | Asset Inventory | gcp, google, cloud, asset, inventory |
| `assured-workloads` | Assured Workloads | gcp, google, cloud, assured, workloads |
| `automl` | AutoML | gcp, google, cloud, automl |
| `automl-natural-language` | AutoML Natural Language | gcp, google, cloud, automl, natural, language |
| `automl-tables` | AutoML Tables | gcp, google, cloud, automl, tables |
| `automl-translation` | AutoML Translation | gcp, google, cloud, automl, translation |
| `automl-video-intelligence` | AutoML Video Intelligence | gcp, google, cloud, automl, video, intelligence |
| `automl-vision` | AutoML Vision | gcp, google, cloud, automl, vision |
| `bare-metal-solutions` | Bare Metal Solutions | gcp, google, cloud, bare, metal, solutions |
| `batch` | Batch | gcp, google, cloud, batch |
| `beyondcorp` | Beyondcorp | gcp, google, cloud, beyondcorp |
| `bigquery` | BigQuery | gcp, google, cloud, bigquery |
| `bigtable` | Bigtable | gcp, google, cloud, bigtable |
| `billing` | Billing | gcp, google, cloud, billing |
| `binary-authorization` | Binary Authorization | gcp, google, cloud, binary, authorization |
| `catalog` | Catalog | gcp, google, cloud, catalog |
| `certificate-authority-service` | Certificate Authority Service | gcp, google, cloud, certificate, authority, service |
| `certificate-manager` | Certificate Manager | gcp, google, cloud, certificate, manager |
| `cloud-api-gateway` | Cloud API Gateway | gcp, google, cloud, api, gateway |
| `cloud-apis` | Cloud APIS | gcp, google, cloud, apis |
| `cloud-armor` | Cloud Armor | gcp, google, cloud, armor |
| `cloud-asset-inventory` | Cloud Asset Inventory | gcp, google, cloud, asset, inventory |
| `cloud-audit-logs` | Cloud Audit Logs | gcp, google, cloud, audit, logs |
| `cloud-build` | Cloud Build | gcp, google, cloud, build |
| `cloud-cdn` | Cloud CDN | gcp, google, cloud, cdn |
| `cloud-code` | Cloud Code | gcp, google, cloud, code |
| `cloud-composer` | Cloud Composer | gcp, google, cloud, composer |
| `cloud-data-fusion` | Cloud Data Fusion | gcp, google, cloud, data, fusion |
| `cloud-deploy` | Cloud Deploy | gcp, google, cloud, deploy |
| `cloud-deployment-manager` | Cloud Deployment Manager | gcp, google, cloud, deployment, manager |
| `cloud-dns` | Cloud DNS | gcp, google, cloud, dns |
| `cloud-domains` | Cloud Domains | gcp, google, cloud, domains |
| `cloud-ekm` | Cloud Ekm | gcp, google, cloud, ekm |
| `cloud-endpoints` | Cloud Endpoints | gcp, google, cloud, endpoints |
| `cloud-external-ip-addresses` | Cloud External IP Addresses | gcp, google, cloud, external, ip, addresses |
| `cloud-firewall-rules` | Cloud Firewall Rules | gcp, google, cloud, firewall, rules |
| `cloud-for-marketing` | Cloud For Marketing | gcp, google, cloud, for, marketing |
| `cloud-functions` | Cloud Functions | gcp, google, cloud, functions |
| `cloud-generic` | Cloud Generic | gcp, google, cloud, generic |
| `cloud-gpu` | Cloud GPU | gcp, google, cloud, gpu |
| `cloud-healthcare-api` | Cloud Healthcare API | gcp, google, cloud, healthcare, api |
| `cloud-healthcare-marketplace` | Cloud Healthcare Marketplace | gcp, google, cloud, healthcare, marketplace |
| `cloud-hsm` | Cloud HSM | gcp, google, cloud, hsm |
| `cloud-ids` | Cloud IDS | gcp, google, cloud, ids |
| `cloud-inference-api` | Cloud Inference API | gcp, google, cloud, inference, api |
| `cloud-interconnect` | Cloud Interconnect | gcp, google, cloud, interconnect |
| `cloud-jobs-api` | Cloud Jobs API | gcp, google, cloud, jobs, api |
| `cloud-load-balancing` | Cloud Load Balancing | gcp, google, cloud, load, balancing |
| `cloud-logging` | Cloud Logging | gcp, google, cloud, logging |
| `cloud-media-edge` | Cloud Media Edge | gcp, google, cloud, media, edge |
| `cloud-monitoring` | Cloud Monitoring | gcp, google, cloud, monitoring |
| `cloud-nat` | Cloud NAT | gcp, google, cloud, nat |
| `cloud-natural-language-api` | Cloud Natural Language API | gcp, google, cloud, natural, language, api |
| `cloud-network` | Cloud Network | gcp, google, cloud, network |
| `cloud-ops` | Cloud Ops | gcp, google, cloud, ops |
| `cloud-optimization-ai` | Cloud Optimization AI | gcp, google, cloud, optimization, ai |
| `cloud-optimization-ai-fleet-routing-api` | Cloud Optimization AI Fleet Routing API | gcp, google, cloud, optimization, ai, fleet, routing, api |
| `cloud-router` | Cloud Router | gcp, google, cloud, router |
| `cloud-routes` | Cloud Routes | gcp, google, cloud, routes |
| `cloud-run` | Cloud Run | gcp, google, cloud, run |
| `cloud-run-for-anthos` | Cloud Run For Anthos | gcp, google, cloud, run, for, anthos |
| `cloud-scheduler` | Cloud Scheduler | gcp, google, cloud, scheduler |
| `cloud-security-scanner` | Cloud Security Scanner | gcp, google, cloud, security, scanner |
| `cloud-shell` | Cloud Shell | gcp, google, cloud, shell |
| `cloud-spanner` | Cloud Spanner | gcp, google, cloud, spanner |
| `cloud-sql` | Cloud SQL | gcp, google, cloud, sql |
| `cloud-storage` | Cloud Storage | gcp, google, cloud, storage |
| `cloud-tasks` | Cloud Tasks | gcp, google, cloud, tasks |
| `cloud-test-lab` | Cloud Test Lab | gcp, google, cloud, test, lab |
| `cloud-tpu` | Cloud TPU | gcp, google, cloud, tpu |
| `cloud-translation-api` | Cloud Translation API | gcp, google, cloud, translation, api |
| `cloud-vision-api` | Cloud Vision API | gcp, google, cloud, vision, api |
| `cloud-vpn` | Cloud VPN | gcp, google, cloud, vpn |
| `compute-engine` | Compute Engine | gcp, google, cloud, compute, engine |
| `configuration-management` | Configuration Management | gcp, google, cloud, configuration, management |
| `connectivity-test` | Connectivity Test | gcp, google, cloud, connectivity, test |
| `connectors` | Connectors | gcp, google, cloud, connectors |
| `contact-center-ai` | Contact Center AI | gcp, google, cloud, contact, center, ai |
| `container-optimized-os` | Container Optimized OS | gcp, google, cloud, container, optimized, os |
| `container-registry` | Container Registry | gcp, google, cloud, container, registry |
| `data-catalog` | Data Catalog | gcp, google, cloud, data, catalog |
| `data-labeling` | Data Labeling | gcp, google, cloud, data, labeling |
| `data-layers` | Data Layers | gcp, google, cloud, data, layers |
| `data-loss-prevention-api` | Data Loss Prevention API | gcp, google, cloud, data, loss, prevention, api |
| `data-qna` | Data Qna | gcp, google, cloud, data, qna |
| `data-studio` | Data Studio | gcp, google, cloud, data, studio |
| `data-transfer` | Data Transfer | gcp, google, cloud, data, transfer |
| `database-migration-service` | Database Migration Service | gcp, google, cloud, database, migration, service |
| `dataflow` | Dataflow | gcp, google, cloud, dataflow |
| `datalab` | Datalab | gcp, google, cloud, datalab |
| `dataplex` | Dataplex | gcp, google, cloud, dataplex |
| `datapol` | Datapol | gcp, google, cloud, datapol |
| `dataprep` | Dataprep | gcp, google, cloud, dataprep |
| `dataproc` | Dataproc | gcp, google, cloud, dataproc |
| `dataproc-metastore` | Dataproc Metastore | gcp, google, cloud, dataproc, metastore |
| `datashare` | Datashare | gcp, google, cloud, datashare |
| `datastore` | Datastore | gcp, google, cloud, datastore |
| `datastream` | Datastream | gcp, google, cloud, datastream |
| `debugger` | Debugger | gcp, google, cloud, debugger |
| `developer-portal` | Developer Portal | gcp, google, cloud, developer, portal |
| `dialogflow` | Dialogflow | gcp, google, cloud, dialogflow |
| `dialogflow-cx` | Dialogflow Cx | gcp, google, cloud, dialogflow, cx |
| `dialogflow-insights` | Dialogflow Insights | gcp, google, cloud, dialogflow, insights |
| `document-ai` | Document AI | gcp, google, cloud, document, ai |
| `early-access-center` | Early Access Center | gcp, google, cloud, early, access, center |
| `error-reporting` | Error Reporting | gcp, google, cloud, error, reporting |
| `eventarc` | Eventarc | gcp, google, cloud, eventarc |
| `filestore` | Filestore | gcp, google, cloud, filestore |
| `financial-services-marketplace` | Financial Services Marketplace | gcp, google, cloud, financial, services, marketplace |
| `firestore` | Firestore | gcp, google, cloud, firestore |
| `fleet-engine` | Fleet Engine | gcp, google, cloud, fleet, engine |
| `free-trial` | Free Trial | gcp, google, cloud, free, trial |
| `game-servers` | Game Servers | gcp, google, cloud, game, servers |
| `gce-systems-management` | Gce Systems Management | gcp, google, cloud, gce, systems, management |
| `genomics` | Genomics | gcp, google, cloud, genomics |
| `gke-on-prem` | GKE On Prem | gcp, google, cloud, gke, on, prem |
| `google-cloud-marketplace` | Google Cloud Marketplace | gcp, google, cloud, marketplace |
| `google-kubernetes-engine` | Google Kubernetes Engine | gcp, google, cloud, kubernetes, engine |
| `google-maps-platform` | Google Maps Platform | gcp, google, cloud, maps, platform |
| `healthcare-nlp-api` | Healthcare NLP API | gcp, google, cloud, healthcare, nlp, api |
| `home` | Home | gcp, google, cloud, home |
| `identity-aware-proxy` | Identity Aware Proxy | gcp, google, cloud, identity, aware, proxy |
| `identity-and-access-management` | Identity And Access Management | gcp, google, cloud, identity, and, access, management |
| `identity-platform` | Identity Platform | gcp, google, cloud, identity, platform |
| `iot-core` | IOT Core | gcp, google, cloud, iot, core |
| `iot-edge` | IOT Edge | gcp, google, cloud, iot, edge |
| `key-access-justifications` | Key Access Justifications | gcp, google, cloud, key, access, justifications |
| `key-management-service` | Key Management Service | gcp, google, cloud, key, management, service |
| `kuberun` | Kuberun | gcp, google, cloud, kuberun |
| `launcher` | Launcher | gcp, google, cloud, launcher |
| `local-ssd` | Local Ssd | gcp, google, cloud, local, ssd |
| `looker` | Looker | gcp, google, cloud, looker |
| `managed-service-for-microsoft-active-directory` | Managed Service For Microsoft Active Directory | gcp, google, cloud, managed, service, for, microsoft, active, directory |
| `media-translation-api` | Media Translation API | gcp, google, cloud, media, translation, api |
| `memorystore` | Memorystore | gcp, google, cloud, memorystore |
| `migrate-for-anthos` | Migrate For Anthos | gcp, google, cloud, migrate, for, anthos |
| `migrate-for-compute-engine` | Migrate For Compute Engine | gcp, google, cloud, migrate, for, compute, engine |
| `my-cloud` | My Cloud | gcp, google, cloud, my |
| `network-connectivity-center` | Network Connectivity Center | gcp, google, cloud, network, connectivity, center |
| `network-intelligence-center` | Network Intelligence Center | gcp, google, cloud, network, intelligence, center |
| `network-security` | Network Security | gcp, google, cloud, network, security |
| `network-tiers` | Network Tiers | gcp, google, cloud, network, tiers |
| `network-topology` | Network Topology | gcp, google, cloud, network, topology |
| `onboarding` | Onboarding | gcp, google, cloud, onboarding |
| `os-configuration-management` | OS Configuration Management | gcp, google, cloud, os, configuration, management |
| `os-inventory-management` | OS Inventory Management | gcp, google, cloud, os, inventory, management |
| `os-patch-management` | OS Patch Management | gcp, google, cloud, os, patch, management |
| `partner-interconnect` | Partner Interconnect | gcp, google, cloud, partner, interconnect |
| `partner-portal` | Partner Portal | gcp, google, cloud, partner, portal |
| `performance-dashboard` | Performance Dashboard | gcp, google, cloud, performance, dashboard |
| `permissions` | Permissions | gcp, google, cloud, permissions |
| `persistent-disk` | Persistent Disk | gcp, google, cloud, persistent, disk |
| `phishing-protection` | Phishing Protection | gcp, google, cloud, phishing, protection |
| `policy-analyzer` | Policy Analyzer | gcp, google, cloud, policy, analyzer |
| `premium-network-tier` | Premium Network Tier | gcp, google, cloud, premium, network, tier |
| `private-connectivity` | Private Connectivity | gcp, google, cloud, private, connectivity |
| `private-service-connect` | Private Service Connect | gcp, google, cloud, private, service, connect |
| `producer-portal` | Producer Portal | gcp, google, cloud, producer, portal |
| `profiler` | Profiler | gcp, google, cloud, profiler |
| `project` | Project | gcp, google, cloud, project |
| `pubsub` | Pubsub | gcp, google, cloud, pubsub |
| `quantum-engine` | Quantum Engine | gcp, google, cloud, quantum, engine |
| `quotas` | Quotas | gcp, google, cloud, quotas |
| `real-world-insights` | Real World Insights | gcp, google, cloud, real, world, insights |
| `recommendations-ai` | Recommendations AI | gcp, google, cloud, recommendations, ai |
| `release-notes` | Release Notes | gcp, google, cloud, release, notes |
| `retail-api` | Retail API | gcp, google, cloud, retail, api |
| `risk-manager` | Risk Manager | gcp, google, cloud, risk, manager |
| `runtime-config` | Runtime Config | gcp, google, cloud, runtime, config |
| `secret-manager` | Secret Manager | gcp, google, cloud, secret, manager |
| `security` | Security | gcp, google, cloud, security |
| `security-command-center` | Security Command Center | gcp, google, cloud, security, command, center |
| `security-health-advisor` | Security Health Advisor | gcp, google, cloud, security, health, advisor |
| `security-key-enforcement` | Security Key Enforcement | gcp, google, cloud, security, key, enforcement |
| `service-discovery` | Service Discovery | gcp, google, cloud, service, discovery |
| `speech-to-text` | Speech To Text | gcp, google, cloud, speech, to, text |
| `stackdriver` | Stackdriver | gcp, google, cloud, stackdriver |
| `standard-network-tier` | Standard Network Tier | gcp, google, cloud, standard, network, tier |
| `stream-suite` | Stream Suite | gcp, google, cloud, stream, suite |
| `support` | Support | gcp, google, cloud, support |
| `tensorflow-enterprise` | Tensorflow Enterprise | gcp, google, cloud, tensorflow, enterprise |
| `text-to-speech` | Text To Speech | gcp, google, cloud, text, to, speech |
| `tools-for-powershell` | Tools For Powershell | gcp, google, cloud, tools, for, powershell |
| `trace` | Trace | gcp, google, cloud, trace |
| `traffic-director` | Traffic Director | gcp, google, cloud, traffic, director |
| `transfer` | Transfer | gcp, google, cloud, transfer |
| `transfer-appliance` | Transfer Appliance | gcp, google, cloud, transfer, appliance |
| `user-preferences` | User Preferences | gcp, google, cloud, user, preferences |
| `vertexai` | Vertexai | gcp, google, cloud, vertexai |
| `video-intelligence-api` | Video Intelligence API | gcp, google, cloud, video, intelligence, api |
| `virtual-private-cloud` | Virtual Private Cloud | gcp, google, cloud, virtual, private |
| `visual-inspection` | Visual Inspection | gcp, google, cloud, visual, inspection |
| `vmware-engine` | Vmware Engine | gcp, google, cloud, vmware, engine |
| `web-risk` | Web Risk | gcp, google, cloud, web, risk |
| `web-security-scanner` | Web Security Scanner | gcp, google, cloud, web, security, scanner |
| `workflows` | Workflows | gcp, google, cloud, workflows |
| `workload-identity-pool` | Workload Identity Pool | gcp, google, cloud, workload, identity, pool |

<!-- The end of the rows of lonely-chart/gcp. -->

### lonely-chart/brands 0.1.0

<!-- The rows of lonely-chart/brands, written by tools/import_cloud.py. -->

| Identifier | Drawing | Tags |
|---|---|---|
| `one-00tb` | 100tb | logo, 100tb |
| `five-00px` | 500px | logo, 500px |
| `active-campaign-icon` | ActiveCampaign icon | logo, activecampaign, active, campaign, icon |
| `active-campaign` | ActiveCampaign | logo, activecampaign, active, campaign |
| `activeloop-icon` | Activeloop icon | logo, activeloop, icon |
| `activeloop` | Activeloop | logo, activeloop |
| `adobe-after-effects` | Adobe After Effects | logo, adobe, after, effects |
| `adobe-animate` | Adobe Animate | logo, adobe, animate |
| `adobe-dreamweaver` | Adobe Dreamweaver | logo, adobe, dreamweaver |
| `adobe-icon` | Adobe icon | logo, adobe, icon |
| `adobe-illustrator` | Adobe Illustrator | logo, adobe, illustrator |
| `adobe-incopy` | Adobe InCopy | logo, adobe, incopy |
| `adobe-indesign` | Adobe InDesign | logo, adobe, indesign |
| `adobe-lightroom` | Adobe Lightroom | logo, adobe, lightroom |
| `adobe-photoshop` | Adobe Photoshop | logo, adobe, photoshop |
| `adobe-premiere` | Adobe Premiere | logo, adobe, premiere |
| `adobe-xd` | Adobe Xd | logo, adobe, xd |
| `adobe` | Adobe | logo, adobe |
| `adonisjs-icon` | Adonis icon | logo, adonis, adonisjs, icon |
| `adonisjs` | Adonis | logo, adonis, adonisjs |
| `adroll` | AdRoll | logo, adroll |
| `adyen` | Adyen | logo, adyen |
| `aerogear` | Aerogear | logo, aerogear |
| `aerospike-icon` | Aerospike icon | logo, aerospike, icon |
| `aerospike` | Aerospike | logo, aerospike |
| `aha` | Aha! | logo, aha |
| `aider` | Aider | logo, aider |
| `airbnb-icon` | Airbnb icon | logo, airbnb, icon |
| `airbnb` | Airbnb | logo, airbnb |
| `airbrake` | Airbrake | logo, airbrake |
| `airbyte-icon` | Airbyte icon | logo, airbyte, icon |
| `airbyte` | Airbyte | logo, airbyte |
| `airflow-icon` | Airflow icon | logo, airflow, icon |
| `airflow` | Airflow | logo, airflow |
| `airtable` | Airtable | logo, airtable |
| `aix` | AIX | logo, aix |
| `akamai` | Akamai | logo, akamai |
| `akka` | Akka | logo, akka |
| `alfresco` | Alfresco | logo, alfresco |
| `algolia` | Algolia | logo, algolia |
| `alpinejs-icon` | Alpine.js icon | logo, alpine, js, alpinejs, icon |
| `alpinejs` | Alpine.js | logo, alpine, js, alpinejs |
| `altair` | Altair | logo, altair |
| `amazon-chime` | Amazon Chime | logo, amazon, chime |
| `amazon-connect` | Amazon Connect | logo, amazon, connect |
| `amd` | AMD | logo, amd |
| `amex-digital` | American Express | logo, american, express, amex, digital |
| `amex` | American Express | logo, american, express, amex |
| `amp-icon` | AMP icon | logo, amp, icon |
| `amp` | AMP | logo, amp |
| `ampersand` | Ampersand.js | logo, ampersand, js |
| `amplication-icon` | Amplication icon | logo, amplication, icon |
| `amplication` | Amplication | logo, amplication |
| `amplitude-icon` | Amplitude icon | logo, amplitude, icon |
| `amplitude` | Amplitude | logo, amplitude |
| `analog` | Analog | logo, analog |
| `android-icon` | Android icon | logo, android, icon |
| `android-vertical` | Android | logo, android, vertical |
| `android` | Android | logo, android |
| `angellist` | AngelList | logo, angellist |
| `angular-icon` | Angular icon | logo, angular, icon |
| `angular` | Angular | logo, angular |
| `ansible` | Ansible | logo, ansible |
| `ant-design` | Ant Design | logo, ant, design |
| `anthropic-icon` | Anthropic icon | logo, anthropic, icon |
| `anthropic` | Anthropic | logo, anthropic |
| `antigravity` | Antigravity | logo, antigravity |
| `apache-aurora` | Apache Aurora | logo, apache, aurora |
| `apache-camel` | Apache Camel | logo, apache, camel |
| `apache-cloudstack` | Apache CloudStack | logo, apache, cloudstack |
| `apache-flink-icon` | Flink icon | logo, flink, apache, icon |
| `apache-flink` | Flink | logo, flink, apache |
| `apache-http` | Apache HTTP | logo, apache, http |
| `apache-sedona` | Apache Sedona | logo, apache, sedona |
| `apache-software-foundation-icon` | Apache Software Foundation icon | logo, apache, software, foundation, icon |
| `apache-software-foundation` | Apache Software Foundation | logo, apache, software, foundation |
| `apache-spark` | Spark | logo, spark, apache |
| `apache-superset-icon` | Superset icon | logo, superset, apache, icon |
| `apache-superset` | Superset | logo, superset, apache |
| `apiary` | Apiary | logo, apiary |
| `apidog-icon` | Apidog icon | logo, apidog, icon |
| `apidog` | Apidog | logo, apidog |
| `apify-icon` | Apify icon | logo, apify, icon |
| `apify` | Apify | logo, apify |
| `apollostack` | Apollo | logo, apollo, apollostack |
| `apostrophe` | Apostrophe | logo, apostrophe |
| `appbaseio-icon` | Appbase icon | logo, appbase, appbaseio, icon |
| `appbaseio` | Appbase | logo, appbase, appbaseio |
| `appcenter-icon` | App Center icon | logo, app, center, appcenter, icon |
| `appcenter` | App Center | logo, app, center, appcenter |
| `appcircle-icon` | Appcircle icon | logo, appcircle, icon |
| `appcircle` | Appcircle | logo, appcircle |
| `appcode` | AppCode | logo, appcode |
| `appdynamics-icon` | AppDynamics icon | logo, appdynamics, icon |
| `appdynamics` | AppDynamics | logo, appdynamics |
| `appium` | Appium | logo, appium |
| `apple-app-store` | Apple iOS App Store | logo, apple, ios, app, store |
| `apple-pay` | Apple Pay | logo, apple, pay |
| `apple` | Apple | logo, apple |
| `applitools-icon` | Applitools icon | logo, applitools, icon |
| `applitools` | Applitools | logo, applitools |
| `appsignal-icon` | AppSignal icon | logo, appsignal, icon |
| `appsignal` | AppSignal | logo, appsignal |
| `apptentive` | Apptentive | logo, apptentive |
| `appveyor` | AppVeyor | logo, appveyor |
| `appwrite-icon` | AppWrite icon | logo, appwrite, icon |
| `appwrite` | AppWrite | logo, appwrite |
| `arangodb-icon` | ArangoDB icon | logo, arangodb, icon |
| `arangodb` | ArangoDB | logo, arangodb |
| `arc` | Arc | logo, arc |
| `architect-icon` | Architect icon | logo, architect, icon |
| `architect` | Architect | logo, architect |
| `archlinux` | Archlinux | logo, archlinux |
| `arduino` | Arduino | logo, arduino |
| `argo-icon` | Argo icon | logo, argo, icon |
| `argo` | Argo | logo, argo |
| `arm` | Arm | logo, arm |
| `armory-icon` | Armory icon | logo, armory, icon |
| `armory` | Armory | logo, armory |
| `asana-icon` | Asana icon | logo, asana, icon |
| `asana` | Asana | logo, asana |
| `asciidoctor` | Asciidoctor | logo, asciidoctor |
| `assembla-icon` | Assembla icon | logo, assembla, icon |
| `assembla` | Assembla | logo, assembla |
| `astro-icon` | Astro icon | logo, astro, icon |
| `astro` | Astro | logo, astro |
| `astronomer` | Astronomer | logo, astronomer |
| `async-api-icon` | AsyncAPI icon | logo, asyncapi, async, api, icon |
| `async-api` | AsyncAPI | logo, asyncapi, async, api |
| `atlassian` | Atlassian | logo, atlassian |
| `atom-icon` | Atom icon | logo, atom, icon |
| `atom` | Atom | logo, atom |
| `atomic-icon` | Atomic icon | logo, atomic, icon |
| `atomic` | Atomic | logo, atomic |
| `atomicojs-icon` | Atomico icon | logo, atomico, atomicojs, icon |
| `atomicojs` | Atomico | logo, atomico, atomicojs |
| `aurelia` | Aurelia | logo, aurelia |
| `auth0-icon` | Auth0 icon | logo, auth0, icon |
| `auth0` | Auth0 | logo, auth0 |
| `authy` | Authy | logo, authy |
| `autoit` | AutoIt | logo, autoit |
| `autoprefixer` | Autoprefixer | logo, autoprefixer |
| `ava` | Ava | logo, ava |
| `awesome` | Awesome | logo, awesome |
| `aws-amplify` | AWS Amplify | logo, aws, amplify |
| `aws-api-gateway` | AWS API Gateway | logo, aws, api, gateway |
| `aws-app-mesh` | AWS App Mesh | logo, aws, app, mesh |
| `aws-appflow` | AWS AppFlow | logo, aws, appflow |
| `aws-appsync` | AWS AppSync | logo, aws, appsync |
| `aws-athena` | AWS Athena | logo, aws, athena |
| `aws-aurora` | AWS Aurora | logo, aws, aurora |
| `aws-backup` | AWS Backup | logo, aws, backup |
| `aws-batch` | AWS Batch | logo, aws, batch |
| `aws-bedrock-mono` | Amazon Bedrock | logo, amazon, bedrock, aws, mono |
| `aws-bedrock` | Amazon Bedrock | logo, amazon, bedrock, aws |
| `aws-certificate-manager` | AWS Certificate Manager | logo, aws, certificate, manager |
| `aws-cloudformation` | AWS CloudFormation | logo, aws, cloudformation |
| `aws-cloudfront` | AWS CloudFront | logo, aws, cloudfront |
| `aws-cloudsearch` | AWS CloudSearch | logo, aws, cloudsearch |
| `aws-cloudtrail` | AWS CloudTrail | logo, aws, cloudtrail |
| `aws-cloudwatch` | AWS CloudWatch | logo, aws, cloudwatch |
| `aws-codebuild` | AWS CodeBuild | logo, aws, codebuild |
| `aws-codecommit` | AWS CodeCommit | logo, aws, codecommit |
| `aws-codedeploy` | AWS CodeDeploy | logo, aws, codedeploy |
| `aws-codepipeline` | AWS CodePipeline | logo, aws, codepipeline |
| `aws-codestar` | AWS CodeStar | logo, aws, codestar |
| `aws-cognito` | AWS Cognito | logo, aws, cognito |
| `aws-config` | AWS Config | logo, aws, config |
| `aws-documentdb` | AWS DocumentDB | logo, aws, documentdb |
| `aws-dynamodb` | AWS DynamoDB | logo, aws, dynamodb |
| `aws-ec2` | AWS EC2 (Elastic Compute Cloud) | logo, aws, ec2, elastic, compute, cloud |
| `aws-ecs` | AWS ECS (Elastic Container Service) | logo, aws, ecs, elastic, container, service |
| `aws-eks` | AWS EKS (Elastic Kubernetes Service) | logo, aws, eks, elastic, kubernetes, service |
| `aws-elastic-beanstalk` | AWS Elastic Beanstalk | logo, aws, elastic, beanstalk |
| `aws-elasticache` | AWS ElastiCache | logo, aws, elasticache |
| `aws-elb` | AWS ELB (Elastic Load Balancing) | logo, aws, elb, elastic, load, balancing |
| `aws-eventbridge` | AWS EventBridge | logo, aws, eventbridge |
| `aws-fargate` | AWS Fargate | logo, aws, fargate |
| `aws-glacier` | AWS Glacier | logo, aws, glacier |
| `aws-glue` | AWS Glue | logo, aws, glue |
| `aws-iam` | AWS IAM (Identity and Access Management) | logo, aws, iam, identity, and, access, management |
| `aws-keyspaces` | AWS Keyspaces | logo, aws, keyspaces |
| `aws-kinesis` | AWS Kinesis | logo, aws, kinesis |
| `aws-kms` | AWS KMS (Key Management Service) | logo, aws, kms, key, management, service |
| `aws-lake-formation` | AWS Lake Formation | logo, aws, lake, formation |
| `aws-lambda` | AWS Lambda | logo, aws, lambda |
| `aws-lightsail` | AWS Lightsail | logo, aws, lightsail |
| `aws-mq` | AWS MQ | logo, aws, mq |
| `aws-msk` | AWS MSK (Managed Streaming for Kafka) | logo, aws, msk, managed, streaming, for, kafka |
| `aws-neptune` | AWS Neptune | logo, aws, neptune |
| `aws-open-search` | AWS Open Search | logo, aws, open, search |
| `aws-opsworks` | AWS Opworks | logo, aws, opworks, opsworks |
| `aws-quicksight` | AWS QuickSight | logo, aws, quicksight |
| `aws-rds` | AWS RDS (Relational Database Service) | logo, aws, rds, relational, database, service |
| `aws-redshift` | AWS Redshift | logo, aws, redshift |
| `aws-route53` | AWS Route 53 | logo, aws, route, route53 |
| `aws-s3` | AWS S3 (Simple Storage Service) | logo, aws, s3, simple, storage, service |
| `aws-secrets-manager` | AWS Secrets Manager | logo, aws, secrets, manager |
| `aws-ses` | AWS SES (Simple Email Service) | logo, aws, ses, simple, email, service |
| `aws-shield` | AWS Shield | logo, aws, shield |
| `aws-sns` | AWS SNS (Simple Notification Service) | logo, aws, sns, simple, notification, service |
| `aws-sqs` | AWS SQS (Simple Queue Service) | logo, aws, sqs, simple, queue, service |
| `aws-step-functions` | AWS Step Functions | logo, aws, step, functions |
| `aws-systems-manager` | AWS Systems Manager | logo, aws, systems, manager |
| `aws-timestream` | AWS Timestream | logo, aws, timestream |
| `aws-vpc` | AWS VPC (Virtual Private Cloud) | logo, aws, vpc, virtual, private, cloud |
| `aws-waf` | AWS WAF (Web Application Firewall) | logo, aws, waf, web, application, firewall |
| `aws-xray` | AWS X-Ray | logo, aws, x, ray, xray |
| `aws` | AWS | logo, aws |
| `axios` | Axios | logo, axios |
| `babel` | Babel | logo, babel |
| `backbone-icon` | Backbone icon | logo, backbone, icon |
| `backbone` | Backbone | logo, backbone |
| `backerkit` | BackerKit | logo, backerkit |
| `baker-street` | Baker Street | logo, baker, street |
| `balena` | Balena | logo, balena |
| `bamboo` | Bamboo | logo, bamboo |
| `basecamp-icon` | Basecamp icon | logo, basecamp, icon |
| `basecamp` | Basecamp | logo, basecamp |
| `basekit` | BaseKit | logo, basekit |
| `baseline` | Baseline | logo, baseline |
| `baseten-icon` | Baseten icon | logo, baseten, icon |
| `baseten` | Baseten | logo, baseten |
| `bash-icon` | Bash icon | logo, bash, icon |
| `bash` | Bash | logo, bash |
| `batch` | batch | logo, batch |
| `bazel-icon` | Bazel icon | logo, bazel, icon |
| `bazel` | Bazel | logo, bazel |
| `beats` | Beats | logo, beats |
| `behance` | Behance | logo, behance |
| `bem-2` | bem-2 | logo, bem |
| `bem` | Bem | logo, bem |
| `bigpanda` | bigpanda | logo, bigpanda |
| `bing` | Bing | logo, bing |
| `biomejs-icon` | Biome icon | logo, biome, biomejs, icon |
| `biomejs` | Biome | logo, biome, biomejs |
| `bitbar` | BitBar | logo, bitbar |
| `bitbucket` | Bitbucket | logo, bitbucket |
| `bitcoin` | Bitcoin | logo, bitcoin |
| `bitnami` | Bitnami | logo, bitnami |
| `bitrise-icon` | Bitrise icon | logo, bitrise, icon |
| `bitrise` | Bitrise | logo, bitrise |
| `blender` | Blender | logo, blender |
| `blitzjs-icon` | Blitz icon | logo, blitz, blitzjs, icon |
| `blitzjs` | Blitz | logo, blitz, blitzjs |
| `blocs` | Blocs | logo, blocs |
| `blogger` | Blogger | logo, blogger |
| `blossom` | Blossom | logo, blossom |
| `blueprint` | Blueprint | logo, blueprint |
| `bluesky` | Bluesky | logo, bluesky |
| `bluetooth` | Bluetooth | logo, bluetooth |
| `bolt-icon` | Bolt icon | logo, bolt, icon |
| `bolt` | Bolt | logo, bolt |
| `booqable-icon` | Booqable icon | logo, booqable, icon |
| `booqable` | Booqable | logo, booqable |
| `bootstrap` | Bootstrap | logo, bootstrap |
| `bosun` | Bosun | logo, bosun |
| `botanalytics` | Botanalytics | logo, botanalytics |
| `bourbon` | bourbon | logo, bourbon |
| `bower` | Bower | logo, bower |
| `box` | box | logo, box |
| `brackets` | Brackets | logo, brackets |
| `brainjs` | Brain.js | logo, brain, js, brainjs |
| `branch-icon` | Branch icon | logo, branch, icon |
| `branch` | Branch | logo, branch |
| `brandfolder-icon` | Brandfolder icon | logo, brandfolder, icon |
| `brandfolder` | Brandfolder | logo, brandfolder |
| `brave` | Brave | logo, brave |
| `braze-icon` | Braze icon | logo, braze, icon |
| `braze` | Braze | logo, braze |
| `broadcom-icon` | Broadcom icon | logo, broadcom, icon |
| `broadcom` | Broadcom | logo, broadcom |
| `broccoli` | Broccoli | logo, broccoli |
| `brotli` | Brotli | logo, brotli |
| `browserbase-icon` | Browserbase icon | logo, browserbase, icon |
| `browserbase` | Browserbase | logo, browserbase |
| `browserify-icon` | Browserify icon | logo, browserify, icon |
| `browserify` | Browserify | logo, browserify |
| `browserling` | Browserling | logo, browserling |
| `browserslist` | Browserslist | logo, browserslist |
| `browserstack` | BrowserStack | logo, browserstack |
| `browsersync` | Browsersync | logo, browsersync |
| `brunch` | Brunch | logo, brunch |
| `bubble-icon` | Bubble icon | logo, bubble, icon |
| `bubble` | Bubble | logo, bubble |
| `buck` | Buck | logo, buck |
| `buddy` | Buddy | logo, buddy |
| `buffer` | Buffer | logo, buffer |
| `bugherd-icon` | BugHerd icon | logo, bugherd, icon |
| `bugherd` | BugHerd | logo, bugherd |
| `bugsee` | Bugsee | logo, bugsee |
| `bugsnag` | Bugsnag | logo, bugsnag |
| `builder-io-icon` | Builder icon | logo, builder, io, icon |
| `builder-io` | Builder | logo, builder, io |
| `buildkite-icon` | Buildkite icon | logo, buildkite, icon |
| `buildkite` | Buildkite | logo, buildkite |
| `bulma` | Bulma | logo, bulma |
| `bun` | Bun | logo, bun |
| `bunny-net-icon` | Bunny icon | logo, bunny, net, icon |
| `bunny-net` | Bunny | logo, bunny, net |
| `c-plusplus` | C++ | logo, c, plusplus |
| `c-sharp` | C Sharp (C#)  | logo, c, sharp |
| `c` | C | logo, c |
| `cachet` | Cachet | logo, cachet |
| `cakephp-icon` | CakePHP icon | logo, cakephp, icon |
| `cakephp` | CakePHP | logo, cakephp |
| `calibre-icon` | Calibre icon | logo, calibre, icon |
| `calibre` | Calibre | logo, calibre |
| `campaignmonitor-icon` | Campaign Monitor icon | logo, campaign, monitor, campaignmonitor, icon |
| `campaignmonitor` | Campaign Monitor | logo, campaign, monitor, campaignmonitor |
| `canjs` | CanJS | logo, canjs |
| `capacitorjs-icon` | Capacitor icon | logo, capacitor, capacitorjs, icon |
| `capacitorjs` | Capacitor | logo, capacitor, capacitorjs |
| `capistrano` | Capistrano | logo, capistrano |
| `carbide` | Carbide | logo, carbide |
| `cardano-icon` | Cardano icon | logo, cardano, icon |
| `cardano` | Cardano | logo, cardano |
| `cartesia-icon` | Cartesia icon | logo, cartesia, icon |
| `cartesia` | Cartesia | logo, cartesia |
| `cassandra` | Cassandra | logo, cassandra |
| `centos-icon` | CentOS icon | logo, centos, icon |
| `centos` | CentOS | logo, centos |
| `cerebras-icon` | Cerebras icon | logo, cerebras, icon |
| `cerebras` | Cerebras | logo, cerebras |
| `certbot` | Certbot | logo, certbot |
| `ceylon` | Ceylon | logo, ceylon |
| `chai` | Chai | logo, chai |
| `chargebee-icon` | Chargebee icon | logo, chargebee, icon |
| `chargebee` | Chargebee | logo, chargebee |
| `chartjs` | Chart.js | logo, chart, js, chartjs |
| `chef` | Chef | logo, chef |
| `chevereto` | chevereto | logo, chevereto |
| `chroma` | Chroma | logo, chroma |
| `chromatic-icon` | Chromatic icon | logo, chromatic, icon |
| `chromatic` | Chromatic | logo, chromatic |
| `chrome-web-store` | Chrome Web Store | logo, chrome, web, store |
| `chrome` | Chrome | logo, chrome |
| `cinder` | Cinder | logo, cinder |
| `circleci` | CircleCI | logo, circleci |
| `cirrus-ci` | Cirrus | logo, cirrus, ci |
| `cirrus` | Cirrus | logo, cirrus |
| `claude-code` | Claude Code | logo, claude, code |
| `claude-icon` | Claude icon | logo, claude, icon |
| `claude` | Claude | logo, claude |
| `clerk-icon` | Clerk icon | logo, clerk, icon |
| `clerk` | Clerk | logo, clerk |
| `clickhouse-icon` | ClickHouse icon | logo, clickhouse, icon |
| `clickhouse` | ClickHouse | logo, clickhouse |
| `clickup-icon` | ClickUp icon | logo, clickup, icon |
| `clickup` | ClickUp | logo, clickup |
| `cline-icon` | Cline icon | logo, cline, icon |
| `cline` | Cline | logo, cline |
| `clio-lang` | Clio | logo, clio, lang |
| `clion` | CLion | logo, clion |
| `cljs` | ClojureScript | logo, clojurescript, cljs |
| `clojure` | Clojure | logo, clojure |
| `close` | Close | logo, close |
| `cloud9` | Cloud9 | logo, cloud9 |
| `cloudacademy-icon` | CloudAcademy icon | logo, cloudacademy, icon |
| `cloudacademy` | CloudAcademy | logo, cloudacademy |
| `cloudcraft` | Cloudcraft | logo, cloudcraft |
| `cloudflare-icon` | CloudFlare icon | logo, cloudflare, icon |
| `cloudflare-workers-icon` | Cloudflare Workers icon | logo, cloudflare, workers, icon |
| `cloudflare-workers` | Cloudflare Workers | logo, cloudflare, workers |
| `cloudflare` | CloudFlare | logo, cloudflare |
| `cloudinary-icon` | Cloudinary icon | logo, cloudinary, icon |
| `cloudinary` | Cloudinary | logo, cloudinary |
| `cloudlinux` | CloudLinux | logo, cloudlinux |
| `cobalt` | Cobalt | logo, cobalt |
| `cockpit` | Cockpit | logo, cockpit |
| `cocoapods` | CocoaPods | logo, cocoapods |
| `coda-icon` | Coda icon | logo, coda, icon |
| `coda` | Coda | logo, coda |
| `codacy` | Codacy | logo, codacy |
| `codebase` | Codebase | logo, codebase |
| `codebeat` | codebeat | logo, codebeat |
| `codecademy` | codecademy | logo, codecademy |
| `codeception` | Codeception | logo, codeception |
| `codeclimate-icon` | Code Climate icon | logo, code, climate, codeclimate, icon |
| `codeclimate` | Code Climate | logo, code, climate, codeclimate |
| `codecov-icon` | Codecov icon | logo, codecov, icon |
| `codecov` | Codecov | logo, codecov |
| `codefactor-icon` | CodeFactor icon | logo, codefactor, icon |
| `codefactor` | CodeFactor | logo, codefactor |
| `codeigniter-icon` | CodeIgniter icon | logo, codeigniter, icon |
| `codeigniter` | CodeIgniter | logo, codeigniter |
| `codepen-icon` | Codepen icon | logo, codepen, icon |
| `codepen` | Codepen | logo, codepen |
| `coderabbit-icon` | CodeRabbit icon | logo, coderabbit, icon |
| `coderabbit` | CodeRabbit | logo, coderabbit |
| `codersrank-icon` | CodersRank icon | logo, codersrank, icon |
| `codersrank` | CodersRank | logo, codersrank |
| `coderwall` | coderwall | logo, coderwall |
| `codesandbox-icon` | Code Sandbox icon | logo, code, sandbox, codesandbox, icon |
| `codesandbox` | Code Sandbox | logo, code, sandbox, codesandbox |
| `codesee-icon` | CodeSee icon | logo, codesee, icon |
| `codesee` | CodeSee | logo, codesee |
| `codex-dark` | Codex | logo, codex, dark |
| `codex` | Codex | logo, codex |
| `codio` | Codio | logo, codio |
| `codium-icon` | Codium icon | logo, codium, icon |
| `codium` | Codium | logo, codium |
| `coffeescript` | CoffeeScript | logo, coffeescript |
| `cohere-icon` | Cohere icon | logo, cohere, icon |
| `cohere` | Cohere | logo, cohere |
| `commitizen` | Commitizen | logo, commitizen |
| `compass` | Compass | logo, compass |
| `componentkit` | ComponentKit | logo, componentkit |
| `compose-multiplatform` | Compose Multiplatform | logo, compose, multiplatform |
| `compose` | Compose | logo, compose |
| `composio-icon` | Composio icon | logo, composio, icon |
| `composio` | Composio | logo, composio |
| `conan-io` | Conan | logo, conan, io |
| `concourse` | Concourse | logo, concourse |
| `concretecms-icon` | Concrete CMS icon | logo, concrete, cms, concretecms, icon |
| `concretecms` | Concrete CMS | logo, concrete, cms, concretecms |
| `conda` | Conda | logo, conda |
| `confluence` | Confluence | logo, confluence |
| `consul` | Consul | logo, consul |
| `contentful` | Contentful | logo, contentful |
| `convox-icon` | Convox icon | logo, convox, icon |
| `convox` | Convox | logo, convox |
| `copyleft-pirate` | Copyleft | logo, copyleft, pirate |
| `copyleft` | Copyleft | logo, copyleft |
| `corda` | Corda | logo, corda |
| `cordova` | Cordova | logo, cordova |
| `coreweave-icon` | CoreWeave icon | logo, coreweave, icon |
| `coreweave` | CoreWeave | logo, coreweave |
| `couchbase` | Couchbase | logo, couchbase |
| `couchdb-icon` | CouchDB icon | logo, couchdb, icon |
| `couchdb` | CouchDB | logo, couchdb |
| `coursera` | coursera | logo, coursera |
| `coveralls` | Coveralls | logo, coveralls |
| `cpanel` | cPanel | logo, cpanel |
| `craftcms` | Craft | logo, craft, craftcms |
| `crashlytics` | Crashlytics | logo, crashlytics |
| `crateio` | CrateIO | logo, crateio |
| `create-react-app` | Create React App | logo, create, react, app |
| `createjs` | CreateJS | logo, createjs |
| `crewai` | CrewAI | logo, crewai |
| `crossplane-icon` | Crossplane icon | logo, crossplane, icon |
| `crossplane` | Crossplane | logo, crossplane |
| `crucible` | Crucible | logo, crucible |
| `crystal` | Crystal | logo, crystal |
| `css` | CSS | logo, css |
| `cube-icon` | Cube icon | logo, cube, icon |
| `cube` | Cube | logo, cube |
| `cucumber` | Cucumber | logo, cucumber |
| `curl` | curl | logo, curl |
| `cursor-icon` | Cursor icon | logo, cursor, icon |
| `cursor` | Cursor | logo, cursor |
| `customerio-icon` | Customer.io icon | logo, customer, io, customerio, icon |
| `customerio` | Customer.io | logo, customer, io, customerio |
| `cyclejs` | Cycle.js | logo, cycle, js, cyclejs |
| `cypress-icon` | Cypress icon | logo, cypress, icon |
| `cypress` | Cypress | logo, cypress |
| `d3` | D3 | logo, d3 |
| `daily-icon` | Daily icon | logo, daily, icon |
| `daily` | Daily | logo, daily |
| `dailydev-icon` | daily.dev icon | logo, daily, dev, dailydev, icon |
| `dailydev` | daily.dev | logo, daily, dev, dailydev |
| `daisyui-icon` | daisyUI icon | logo, daisyui, icon |
| `daisyui` | daisyUI | logo, daisyui |
| `danfo` | Danfo.js | logo, danfo, js |
| `dart` | Dart | logo, dart |
| `dashlane-icon` | Dashlane icon | logo, dashlane, icon |
| `dashlane` | Dashlane | logo, dashlane |
| `data-station` | Data Station | logo, data, station |
| `database-labs` | Database Labs | logo, database, labs |
| `databricks-icon` | Databricks icon | logo, databricks, icon |
| `databricks` | Databricks | logo, databricks |
| `datadog-icon` | Datadog icon | logo, datadog, icon |
| `datadog` | Datadog | logo, datadog |
| `datagrip` | DataGrip | logo, datagrip |
| `datasette-icon` | Datasette icon | logo, datasette, icon |
| `datasette` | Datasette | logo, datasette |
| `dataspell` | DataSpell | logo, dataspell |
| `datocms-icon` | DatoCMS icon | logo, datocms, icon |
| `datocms` | DatoCMS | logo, datocms |
| `dbt-icon` | dbt icon | logo, dbt, icon |
| `dbt` | dbt | logo, dbt |
| `dcos-icon` | DC/OS icon | logo, dc, os, dcos, icon |
| `dcos` | DC/OS | logo, dc, os, dcos |
| `debian` | debian | logo, debian |
| `deepgram-dark` | Deepgram | logo, deepgram, dark |
| `deepgram-icon-mono` | Deepgram | logo, deepgram, icon, mono |
| `deepgram-icon` | Deepgram icon | logo, deepgram, icon |
| `deepgram` | Deepgram | logo, deepgram |
| `deepinfra-icon` | DeepInfra icon | logo, deepinfra, icon |
| `deepinfra` | DeepInfra | logo, deepinfra |
| `deepseek-icon` | DeepSeek icon | logo, deepseek, icon |
| `deepseek` | DeepSeek | logo, deepseek |
| `delighted-icon` | Delighted icon | logo, delighted, icon |
| `delighted` | Delighted | logo, delighted |
| `deno` | Deno | logo, deno |
| `dependabot` | Dependabot | logo, dependabot |
| `deployhq-icon` | Deploy HQ icon | logo, deploy, hq, deployhq, icon |
| `deployhq` | Deploy HQ | logo, deploy, hq, deployhq |
| `derby` | Derby | logo, derby |
| `descript-icon` | Descript icon | logo, descript, icon |
| `descript` | Descript | logo, descript |
| `designernews` | Designer News | logo, designer, news, designernews |
| `deviantart-icon` | DeviantArt icon | logo, deviantart, icon |
| `deviantart` | DeviantArt | logo, deviantart |
| `devin` | Devin | logo, devin |
| `dgraph-icon` | Dgraph icon | logo, dgraph, icon |
| `dgraph` | Dgraph | logo, dgraph |
| `dialogflow` | Dialogflow | logo, dialogflow |
| `dify` | Dify | logo, dify |
| `digital-ocean-icon` | DigitalOcean icon | logo, digitalocean, digital, ocean, icon |
| `digital-ocean` | DigitalOcean | logo, digitalocean, digital, ocean |
| `dimer` | Dimer | logo, dimer |
| `dinersclub` | Diners Club | logo, diners, club, dinersclub |
| `discord-icon` | Discord icon | logo, discord, icon |
| `discord` | Discord | logo, discord |
| `discourse-icon` | Discourse icon | logo, discourse, icon |
| `discourse` | Discourse | logo, discourse |
| `discover` | Discover | logo, discover |
| `disqus` | Disqus | logo, disqus |
| `django-icon` | Django icon | logo, django, icon |
| `django` | Django | logo, django |
| `dockbit` | Dockbit | logo, dockbit |
| `docker-icon` | docker icon | logo, docker, icon |
| `docker` | docker | logo, docker |
| `doctrine` | Doctrine | logo, doctrine |
| `docusaurus` | Docusaurus | logo, docusaurus |
| `dojo-icon` | Dojo icon | logo, dojo, icon |
| `dojo-toolkit` | Dojo Toolkit | logo, dojo, toolkit |
| `dojo` | Dojo | logo, dojo |
| `dokploy-dark` | Dokploy | logo, dokploy, dark |
| `dokploy` | Dokploy | logo, dokploy |
| `dolt` | dolt | logo, dolt |
| `dotnet` | .NET | logo, net, dotnet |
| `dovetail-icon` | Dovetail icon | logo, dovetail, icon |
| `dovetail` | Dovetail | logo, dovetail |
| `dreamhost` | DreamHost | logo, dreamhost |
| `dribbble-icon` | dribbble icon | logo, dribbble, icon |
| `dribbble` | dribbble | logo, dribbble |
| `drift` | Drift | logo, drift |
| `drip` | Drip | logo, drip |
| `driverjs` | Driver.js | logo, driver, js, driverjs |
| `drizzle-icon` | Drizzle icon | logo, drizzle, icon |
| `drizzle-orm-icon` | Drizzle ORM icon | logo, drizzle, orm, icon |
| `drizzle-orm` | Drizzle ORM | logo, drizzle, orm |
| `drizzle` | Drizzle | logo, drizzle |
| `drone-icon` | Drone icon | logo, drone, icon |
| `drone` | Drone | logo, drone |
| `drools-icon` | Drools icon | logo, drools, icon |
| `drools` | Drools | logo, drools |
| `dropbox` | Dropbox | logo, dropbox |
| `dropmark` | dropmark | logo, dropmark |
| `dropzone` | Dropzone | logo, dropzone |
| `drupal-icon` | Drupal icon | logo, drupal, icon |
| `drupal` | Drupal | logo, drupal |
| `dspy` | DSPy | logo, dspy |
| `duckdb-icon` | DuckDB icon | logo, duckdb, icon |
| `duckdb` | DuckDB | logo, duckdb |
| `duckduckgo` | DuckDuckGo | logo, duckduckgo |
| `dynatrace-icon` | Dynatrace icon | logo, dynatrace, icon |
| `dynatrace` | Dynatrace | logo, dynatrace |
| `dyndns` | Dyn | logo, dyn, dyndns |
| `ebanx` | EBANX | logo, ebanx |
| `eclipse-icon` | Eclipse icon | logo, eclipse, icon |
| `eclipse` | Eclipse | logo, eclipse |
| `ecma` | Ecma | logo, ecma |
| `edgedb` | EdgeDB | logo, edgedb |
| `edgio-icon` | Edgio icon | logo, edgio, icon |
| `edgio` | Edgio | logo, edgio |
| `editorconfig` | EditorConfig | logo, editorconfig |
| `effect-icon` | Effect icon | logo, effect, icon |
| `effect` | Effect | logo, effect |
| `egghead` | egghead | logo, egghead |
| `elasticpath-icon` | Elastic Path icon | logo, elastic, path, elasticpath, icon |
| `elasticpath` | Elastic Path | logo, elastic, path, elasticpath |
| `elasticsearch` | Elasticsearch | logo, elasticsearch |
| `electron` | Electron | logo, electron |
| `element` | Element | logo, element |
| `elemental-ui` | Elemental UI | logo, elemental, ui |
| `elementary` | elementary OS | logo, elementary, os |
| `elevenlabs-icon` | ElevenLabs icon | logo, elevenlabs, icon |
| `elevenlabs` | ElevenLabs | logo, elevenlabs |
| `eleventy` | Eleventy | logo, eleventy |
| `elixir-icon` | Elixir icon | logo, elixir, icon |
| `elixir` | Elixir | logo, elixir |
| `ello` | ello | logo, ello |
| `elm-classic` | elm | logo, elm, classic |
| `elm` | elm | logo, elm |
| `elo` | Elo | logo, elo |
| `emacs-classic` | Emacs | logo, emacs, classic |
| `emacs` | Emacs | logo, emacs |
| `embedly` | Embedly | logo, embedly |
| `ember-tomster` | Ember | logo, ember, tomster |
| `ember` | Ember | logo, ember |
| `emmet` | Emmet | logo, emmet |
| `enact` | Enact | logo, enact |
| `engine-yard-icon` | Engine Yard icon | logo, engine, yard, icon |
| `engine-yard` | Engine Yard | logo, engine, yard |
| `envato` | Envato | logo, envato |
| `envoy-icon` | Envoy icon | logo, envoy, icon |
| `envoy` | Envoy | logo, envoy |
| `envoyer` | Envoyer | logo, envoyer |
| `eraser-icon` | Eraser icon | logo, eraser, icon |
| `eraser` | Eraser | logo, eraser |
| `erlang` | Erlang | logo, erlang |
| `esbuild` | esbuild | logo, esbuild |
| `esdoc` | ESDoc | logo, esdoc |
| `eslint-old` | eslint-old | logo, eslint, old |
| `eslint` | ESLint | logo, eslint |
| `eta-icon` | Eta icon | logo, eta, icon |
| `eta` | Eta | logo, eta |
| `etcd` | etcd | logo, etcd |
| `ethereum-color` | Ethereum | logo, ethereum, color |
| `ethereum` | Ethereum | logo, ethereum |
| `ethers` | Ethers | logo, ethers |
| `ethnio` | Ethnio | logo, ethnio |
| `eventbrite-icon` | Eventbrite icon | logo, eventbrite, icon |
| `eventbrite` | Eventbrite | logo, eventbrite |
| `eventsentry` | EventSentry | logo, eventsentry |
| `evergreen-icon` | Evergreen icon | logo, evergreen, icon |
| `evergreen` | Evergreen | logo, evergreen |
| `exa-icon` | Exa icon | logo, exa, icon |
| `exa` | Exa | logo, exa |
| `exe-icon` | exe.dev icon | logo, exe, dev, icon |
| `exe` | exe.dev | logo, exe, dev |
| `expo-icon` | Expo icon | logo, expo, icon |
| `expo` | Expo | logo, expo |
| `express` | Express | logo, express |
| `fabric` | Fabric | logo, fabric |
| `facebook` | Facebook | logo, facebook |
| `faker` | Faker | logo, faker |
| `fal-icon` | fal icon | logo, fal, icon |
| `fal` | fal | logo, fal |
| `falcor` | Falcor | logo, falcor |
| `falkordb-icon` | FalkorDB icon | logo, falkordb, icon |
| `falkordb` | FalkorDB | logo, falkordb |
| `fastapi-icon` | FastAPI icon | logo, fastapi, icon |
| `fastapi` | FastAPI | logo, fastapi |
| `fastify-icon` | Fastify icon | logo, fastify, icon |
| `fastify` | Fastify | logo, fastify |
| `fastlane` | Fastlane | logo, fastlane |
| `fastly` | Fastly | logo, fastly |
| `fauna-icon` | Fauna icon | logo, fauna, icon |
| `fauna` | Fauna | logo, fauna |
| `feathersjs` | feathersjs | logo, feathersjs |
| `fedora` | fedora | logo, fedora |
| `fetch` | fetch | logo, fetch |
| `ffmpeg-icon` | FFmpeg icon | logo, ffmpeg, icon |
| `ffmpeg` | FFmpeg | logo, ffmpeg |
| `figma` | Figma | logo, figma |
| `firebase-icon` | Firebase icon | logo, firebase, icon |
| `firebase` | Firebase | logo, firebase |
| `firecrawl-icon` | Firecrawl icon | logo, firecrawl, icon |
| `firecrawl` | Firecrawl | logo, firecrawl |
| `firefox` | Firefox | logo, firefox |
| `fireworks-ai` | Fireworks | logo, fireworks, ai |
| `flannel` | flannel | logo, flannel |
| `flarum` | Flarum | logo, flarum |
| `flask` | Flask | logo, flask |
| `flat-ui` | Flat UI | logo, flat, ui |
| `flattr-icon` | Flattr icon | logo, flattr, icon |
| `flattr` | Flattr | logo, flattr |
| `fleep` | Fleep | logo, fleep |
| `flickr-icon` | flickr icon | logo, flickr, icon |
| `flickr` | flickr | logo, flickr |
| `flight` | Flight | logo, flight |
| `floodio` | Flood IO | logo, flood, io, floodio |
| `flow` | Flow | logo, flow |
| `flowxo` | FlowXO | logo, flowxo |
| `floydhub` | FloydHub | logo, floydhub |
| `flutter-icon` | Flutter icon | logo, flutter, icon |
| `flutter` | Flutter | logo, flutter |
| `flux` | Flux | logo, flux |
| `fluxxor` | Fluxxor | logo, fluxxor |
| `fly-icon` | Fly icon | logo, fly, icon |
| `fly` | Fly | logo, fly |
| `fogbugz-icon` | FogBugz icon | logo, fogbugz, icon |
| `fogbugz` | FogBugz | logo, fogbugz |
| `fomo-icon` | Fomo icon | logo, fomo, icon |
| `fomo` | Fomo | logo, fomo |
| `font-awesome` | Font Awesome | logo, font, awesome |
| `forest-icon` | Forest icon | logo, forest, icon |
| `forest` | Forest | logo, forest |
| `forever` | Forever | logo, forever |
| `formkeep` | FormKeep | logo, formkeep |
| `fortran` | Fortran | logo, fortran |
| `foundation` | Foundation | logo, foundation |
| `foundationdb-icon` | FoundationDB icon | logo, foundationdb, icon |
| `foundationdb` | FoundationDB | logo, foundationdb |
| `framer` | Framer | logo, framer |
| `framework7-icon` | Framework7 icon | logo, framework7, icon |
| `framework7` | Framework7 | logo, framework7 |
| `freebsd` | FreeBSD | logo, freebsd |
| `freedcamp-icon` | freedcamp icon | logo, freedcamp, icon |
| `freedcamp` | freedcamp | logo, freedcamp |
| `freedomdefined` | Free Cultural Works | logo, free, cultural, works, freedomdefined |
| `fresh` | Fresh | logo, fresh |
| `frontapp` | Front | logo, front, frontapp |
| `fsharp` | F# | logo, f, fsharp |
| `fuchsia` | Fuchsia | logo, fuchsia |
| `galliumos` | GalliumOS | logo, galliumos |
| `game-analytics-icon` | GameAnalytics icon | logo, gameanalytics, game, analytics, icon |
| `game-analytics` | GameAnalytics | logo, gameanalytics, game, analytics |
| `ganache-icon` | Ganache icon | logo, ganache, icon |
| `ganache` | Ganache | logo, ganache |
| `gatsby` | Gatsby | logo, gatsby |
| `geekbot` | geekbot | logo, geekbot |
| `geetest-icon` | GeeTest icon | logo, geetest, icon |
| `geetest` | GeeTest | logo, geetest |
| `getyourguide` | Get Your Guide | logo, get, your, guide, getyourguide |
| `ghost` | Ghost | logo, ghost |
| `giantswarm` | Giant Swarm | logo, giant, swarm, giantswarm |
| `gin` | Gin | logo, gin |
| `git-icon` | Git icon | logo, git, icon |
| `git` | Git | logo, git |
| `gitboard` | Gitboard | logo, gitboard |
| `github-actions` | GitHub Actions | logo, github, actions |
| `github-copilot` | GitHub Copilot | logo, github, copilot |
| `github-icon` | Github icon | logo, github, icon |
| `github-octocat` | Github | logo, github, octocat |
| `github` | Github | logo, github |
| `gitkraken` | GitKraken | logo, gitkraken |
| `gitlab-icon` | Gitlab icon | logo, gitlab, icon |
| `gitlab` | Gitlab | logo, gitlab |
| `gitter` | Gitter | logo, gitter |
| `gitup` | GitUp | logo, gitup |
| `glamorous-icon` | Glamorous icon | logo, glamorous, icon |
| `glamorous` | Glamorous | logo, glamorous |
| `gleam` | Gleam | logo, gleam |
| `glimmerjs` | Glimmer | logo, glimmer, glimmerjs |
| `glint` | Glint | logo, glint |
| `glitch-icon` | Glitch icon | logo, glitch, icon |
| `glitch` | Glitch | logo, glitch |
| `gnome-icon` | GNOME icon | logo, gnome, icon |
| `gnome` | GNOME | logo, gnome |
| `gnu-net` | GNUnet | logo, gnunet, gnu, net |
| `gnu` | GNU | logo, gnu |
| `gnupg-icon` | GnuPG icon | logo, gnupg, icon |
| `gnupg` | GnuPG | logo, gnupg |
| `go` | Go | logo, go |
| `gocd` | GoCD | logo, gocd |
| `godot-icon` | Godot icon | logo, godot, icon |
| `godot` | Godot | logo, godot |
| `gohorse` | GoHorse | logo, gohorse |
| `goland` | GoLand | logo, goland |
| `google-360suite` | Google 360 Suite | logo, google, suite, 360suite |
| `google-admob` | Google AdMob | logo, google, admob |
| `google-ads` | Google Ads | logo, google, ads |
| `google-adsense` | Google AdSense | logo, google, adsense |
| `google-aistudio-dark` | Google AI Studio | logo, google, ai, studio, aistudio, dark |
| `google-aistudio` | Google AI Studio | logo, google, ai, studio, aistudio |
| `google-analytics` | Google Analytics | logo, google, analytics |
| `google-bard-icon` | Google Bard icon | logo, google, bard, icon |
| `google-bard` | Google Bard | logo, google, bard |
| `google-calendar-2020` | Google Calendar | logo, google, calendar |
| `google-calendar` | Google Calendar | logo, google, calendar |
| `google-cloud-functions` | Google Cloud Functions | logo, google, cloud, functions |
| `google-cloud-run` | Google Cloud Run | logo, google, cloud, run |
| `google-cloud` | Google Cloud | logo, google, cloud |
| `google-data-studio` | Google Data Studio | logo, google, data, studio |
| `google-developers` | Google Developers | logo, google, developers |
| `google-domains-icon` | Google Domains icon | logo, google, domains, icon |
| `google-domains` | Google Domains | logo, google, domains |
| `google-drive-2020` | Google Drive | logo, google, drive |
| `google-drive` | Google Drive | logo, google, drive |
| `google-fit` | Google Fit | logo, google, fit |
| `google-fonts-icon` | Google Fonts icon | logo, google, fonts, icon |
| `google-fonts` | Google Fonts | logo, google, fonts |
| `google-gemini-icon` | Google Gemini icon | logo, google, gemini, icon |
| `google-gemini` | Google Gemini | logo, google, gemini |
| `google-gmail-2020` | Google Gmail | logo, google, gmail |
| `google-gmail` | Google Gmail | logo, google, gmail |
| `google-home-2020` | Google Home | logo, google, home |
| `google-home` | Google Home | logo, google, home |
| `google-icon` | Google icon | logo, google, icon |
| `google-keep-2020` | Google Keep | logo, google, keep |
| `google-keep` | Google Keep | logo, google, keep |
| `google-maps` | Google Maps | logo, google, maps |
| `google-marketing-platform` | Google Marketing Platform | logo, google, marketing, platform |
| `google-meet-2020` | Google Meet | logo, google, meet |
| `google-meet` | Google Meet | logo, google, meet |
| `google-one` | Google One | logo, google, one |
| `google-optimize` | Google Optimize | logo, google, optimize |
| `google-palm` | Google PaLM | logo, google, palm |
| `google-pay` | Google Pay | logo, google, pay |
| `google-photos-2020` | Google Photos | logo, google, photos |
| `google-photos` | Google Photos | logo, google, photos |
| `google-play-console-icon` | Google Play Console icon | logo, google, play, console, icon |
| `google-play-console` | Google Play Console | logo, google, play, console |
| `google-play-icon` | Google Play icon | logo, google, play, icon |
| `google-play` | Google Play | logo, google, play |
| `google-search-console` | Google Search Console | logo, google, search, console |
| `google-tag-manager` | Google Tag Manager | logo, google, tag, manager |
| `google-workspace` | Google Workspace | logo, google, workspace |
| `google` | Google | logo, google |
| `gopher` | Go | logo, go, gopher |
| `gradio-icon` | Gradio icon | logo, gradio, icon |
| `gradio` | Gradio | logo, gradio |
| `gradium` | Gradium | logo, gradium |
| `gradle` | Gradle | logo, gradle |
| `grafana` | Grafana | logo, grafana |
| `grails` | Grails | logo, grails |
| `grain-lang` | Grain | logo, grain, lang |
| `grammarly-icon` | Grammarly icon | logo, grammarly, icon |
| `grammarly` | Grammarly | logo, grammarly |
| `graphene` | Graphene | logo, graphene |
| `graphql` | GraphQL | logo, graphql |
| `grav` | Grav | logo, grav |
| `gravatar-icon` | Gravatar icon | logo, gravatar, icon |
| `gravatar` | Gravatar | logo, gravatar |
| `graylog-icon` | Graylog icon | logo, graylog, icon |
| `graylog` | Graylog | logo, graylog |
| `gridsome-icon` | Gridsome icon | logo, gridsome, icon |
| `gridsome` | Gridsome | logo, gridsome |
| `grok-icon` | Grok icon | logo, grok, icon |
| `grok` | Grok | logo, grok |
| `grommet` | Grommet | logo, grommet |
| `groovehq` | Groove | logo, groove, groovehq |
| `groq` | Groq | logo, groq |
| `grove` | Grove | logo, grove |
| `growth-book-icon` | GrowthBook icon | logo, growthbook, growth, book, icon |
| `growth-book` | GrowthBook | logo, growthbook, growth, book |
| `grpc` | gRPC | logo, grpc |
| `grunt` | Grunt | logo, grunt |
| `gsap-dark` | GSAP | logo, gsap, dark |
| `gsap` | GSAP | logo, gsap |
| `gulp` | Gulp | logo, gulp |
| `gunicorn` | Gunicorn | logo, gunicorn |
| `gunjs` | Gun | logo, gun, gunjs |
| `gusto` | Gusto | logo, gusto |
| `gwt` | GWT | logo, gwt |
| `hack` | hack | logo, hack |
| `hacker-one` | HackerOne | logo, hackerone, hacker, one |
| `hadoop` | Hadoop | logo, hadoop |
| `haiku-icon` | Haiku icon | logo, haiku, icon |
| `haiku` | Haiku | logo, haiku |
| `haml` | Haml | logo, haml |
| `hanami` | Hanami | logo, hanami |
| `handlebars` | Handlebars | logo, handlebars |
| `hapi` | hapi | logo, hapi |
| `hardhat-icon` | Hardhat icon | logo, hardhat, icon |
| `hardhat` | Hardhat | logo, hardhat |
| `harness-icon` | Harness icon | logo, harness, icon |
| `harness` | Harness | logo, harness |
| `hashicorp-icon` | HashiCorp icon | logo, hashicorp, icon |
| `hashicorp` | HashiCorp | logo, hashicorp |
| `hashnode-icon` | Hashnode icon | logo, hashnode, icon |
| `hashnode` | Hashnode | logo, hashnode |
| `haskell-icon` | Haskell icon | logo, haskell, icon |
| `haskell` | Haskell | logo, haskell |
| `hasura-icon` | Hasura icon | logo, hasura, icon |
| `hasura` | Hasura | logo, hasura |
| `haxe` | Haxe | logo, haxe |
| `haxl` | Haxl | logo, haxl |
| `hbase` | HBase | logo, hbase |
| `hcaptcha-icon` | hCaptcha icon | logo, hcaptcha, icon |
| `hcaptcha` | hCaptcha | logo, hcaptcha |
| `headlessui-icon` | Headless UI icon | logo, headless, ui, headlessui, icon |
| `headlessui` | Headless UI | logo, headless, ui, headlessui |
| `heap-icon` | Heap icon | logo, heap, icon |
| `heap` | Heap | logo, heap |
| `helm` | Helm | logo, helm |
| `helpscout-icon` | Help Scout icon | logo, help, scout, helpscout, icon |
| `helpscout` | Help Scout | logo, help, scout, helpscout |
| `herdr` | Herdr | logo, herdr |
| `hermes-agent` | Hermes Agent | logo, hermes, agent |
| `hermes` | Hermes | logo, hermes |
| `heroku-icon` | Heroku icon | logo, heroku, icon |
| `heroku-redis` | Heroku Redis | logo, heroku, redis |
| `heroku` | Heroku | logo, heroku |
| `hexo` | Hexo | logo, hexo |
| `hhvm` | HHVM | logo, hhvm |
| `hibernate` | Hibernate | logo, hibernate |
| `higgsfield-icon` | Higgsfield icon | logo, higgsfield, icon |
| `higgsfield` | Higgsfield | logo, higgsfield |
| `highcharts` | Highcharts | logo, highcharts |
| `hipercard` | Hipercard | logo, hipercard |
| `homebrew` | Homebrew | logo, homebrew |
| `hono` | Hono | logo, hono |
| `hookstate` | Hookstate | logo, hookstate |
| `hootsuite-icon` | Hootsuite icon | logo, hootsuite, icon |
| `hootsuite` | Hootsuite | logo, hootsuite |
| `hosted-graphite` | Hosted Graphite | logo, hosted, graphite |
| `hostgator-icon` | HostGator icon | logo, hostgator, icon |
| `hostgator` | HostGator | logo, hostgator |
| `hotjar-icon` | Hotjar icon | logo, hotjar, icon |
| `hotjar` | Hotjar | logo, hotjar |
| `houndci` | Hound | logo, hound, houndci |
| `html-5` | HTML5 | logo, html5, html |
| `html5-boilerplate` | HTML5 Boilerplate | logo, html5, boilerplate |
| `htmx-icon` | htmx icon | logo, htmx, icon |
| `htmx` | htmx | logo, htmx |
| `httpie-icon` | HTTPie icon | logo, httpie, icon |
| `httpie` | HTTPie | logo, httpie |
| `hubspot` | Hubspot | logo, hubspot |
| `hugging-face-icon` | Hugging Face icon | logo, hugging, face, icon |
| `hugging-face` | Hugging Face | logo, hugging, face |
| `huggy` | Huggy | logo, huggy |
| `hume-icon` | Hume icon | logo, hume, icon |
| `hume` | Hume | logo, hume |
| `humongous` | Humongous | logo, humongous |
| `hyper` | Hyper | logo, hyper |
| `hyperapp` | Hyperapp | logo, hyperapp |
| `ibm` | IBM | logo, ibm |
| `ieee` | IEEE | logo, ieee |
| `ietf` | IETF | logo, ietf |
| `ifttt` | IFTTT | logo, ifttt |
| `imagemin` | imagemin | logo, imagemin |
| `imba-icon` | Imba icon | logo, imba, icon |
| `imba` | Imba | logo, imba |
| `immer-icon` | Immer icon | logo, immer, icon |
| `immer` | Immer | logo, immer |
| `immutable` | Immutable | logo, immutable |
| `impala` | Impala | logo, impala |
| `importio-icon` | import.io icon | logo, import, io, importio, icon |
| `importio` | import.io | logo, import, io, importio |
| `inceptionlabs-icon` | Inception icon | logo, inception, inceptionlabs, icon |
| `inceptionlabs` | Inception | logo, inception, inceptionlabs |
| `incident-icon` | Incident icon | logo, incident, icon |
| `incident` | Incident | logo, incident |
| `infer` | Infer | logo, infer |
| `inferno` | Inferno | logo, inferno |
| `influxdata-icon` | InfluxDB icon | logo, influxdb, influxdata, icon |
| `influxdata` | InfluxDB | logo, influxdb, influxdata |
| `ink` | Ink | logo, ink |
| `insomnia` | Insomnia | logo, insomnia |
| `instagram-icon` | Instagram icon | logo, instagram, icon |
| `instagram` | Instagram | logo, instagram |
| `intel` | Intel | logo, intel |
| `intellij-idea` | IntelliJ IDEA | logo, intellij, idea |
| `intercom-icon` | Intercom icon | logo, intercom, icon |
| `intercom` | Intercom | logo, intercom |
| `internet-computer-icon` | Internet Computer icon | logo, internet, computer, icon |
| `internet-computer` | Internet Computer | logo, internet, computer |
| `internetexplorer` | Internet Explorer | logo, internet, explorer, internetexplorer |
| `invision-icon` | Invision icon | logo, invision, icon |
| `invision` | Invision | logo, invision |
| `ionic-icon` | Ionic icon | logo, ionic, icon |
| `ionic` | Ionic | logo, ionic |
| `ios` | iOS | logo, ios |
| `iron-icon` | Iron icon | logo, iron, icon |
| `iron` | Iron | logo, iron |
| `itsalive-icon` | It's Alive icon | logo, it, s, alive, itsalive, icon |
| `itsalive` | It's Alive | logo, it, s, alive, itsalive |
| `jade` | Jade | logo, jade |
| `jamstack-icon` | Jamstack icon | logo, jamstack, icon |
| `jamstack` | Jamstack | logo, jamstack |
| `jasmine` | Jasmine | logo, jasmine |
| `java` | Java | logo, java |
| `javascript` | Javascript (JS) | logo, javascript, js |
| `jax` | JAX | logo, jax |
| `jcb` | JCB | logo, jcb |
| `jekyll` | Jekyll | logo, jekyll |
| `jenkins` | Jenkins | logo, jenkins |
| `jest` | Jest | logo, jest |
| `jetbrains-icon` | JetBrains icon | logo, jetbrains, icon |
| `jetbrains-space-icon` | JetBrains Space icon | logo, jetbrains, space, icon |
| `jetbrains-space` | JetBrains Space | logo, jetbrains, space |
| `jetbrains` | JetBrains | logo, jetbrains |
| `jfrog` | JFrog | logo, jfrog |
| `jhipster-icon` | Jhipster icon | logo, jhipster, icon |
| `jhipster` | Jhipster | logo, jhipster |
| `jina` | Jina AI | logo, jina, ai |
| `jira` | JIRA | logo, jira |
| `joomla` | Joomla | logo, joomla |
| `jotai` | Jotai | logo, jotai |
| `jquery-mobile` | jQuery Mobile | logo, jquery, mobile |
| `jquery` | jQuery | logo, jquery |
| `jruby` | JRuby | logo, jruby |
| `jsbin` | jsbin | logo, jsbin |
| `jsdelivr` | jsDelivr | logo, jsdelivr |
| `jsdom` | jsdom | logo, jsdom |
| `jsfiddle` | JSFiddle | logo, jsfiddle |
| `json-ld` | JSON-LD | logo, json, ld |
| `json-schema-icon` | JSON Schema icon | logo, json, schema, icon |
| `json-schema` | JSON Schema | logo, json, schema |
| `json` | JSON | logo, json |
| `jspm` | JSPM | logo, jspm |
| `jss` | JSS | logo, jss |
| `juju` | Juju | logo, juju |
| `julia` | Julia | logo, julia |
| `jupyter` | Jupyter | logo, jupyter |
| `jwt-icon` | JWT icon | logo, jwt, icon |
| `jwt` | JWT | logo, jwt |
| `kafka-icon` | Kafka icon | logo, kafka, icon |
| `kafka` | Kafka | logo, kafka |
| `kaios` | KaiOS | logo, kaios |
| `kallithea` | Kallithea | logo, kallithea |
| `karma` | Karma | logo, karma |
| `katalon-icon` | Katalon icon | logo, katalon, icon |
| `katalon` | Katalon | logo, katalon |
| `kde` | KDE | logo, kde |
| `keen` | Keen IO | logo, keen, io |
| `kemal` | Kemal | logo, kemal |
| `keycdn-icon` | KeyCDN icon | logo, keycdn, icon |
| `keycdn` | KeyCDN | logo, keycdn |
| `keydb-icon` | KeyDB icon | logo, keydb, icon |
| `keydb` | KeyDB | logo, keydb |
| `keystonejs` | KeystoneJS | logo, keystonejs |
| `khan-academy-icon` | Khan Academy icon | logo, khan, academy, icon |
| `khan-academy` | Khan Academy | logo, khan, academy |
| `kibana` | Kibana | logo, kibana |
| `kickstarter-icon` | Kickstarter icon | logo, kickstarter, icon |
| `kickstarter` | Kickstarter | logo, kickstarter |
| `kilo-dark` | Kilo | logo, kilo, dark |
| `kilo` | Kilo | logo, kilo |
| `kimi-icon-clean` | Kimi | logo, kimi, icon, clean |
| `kimi` | Kimi | logo, kimi |
| `kinto-icon` | Kinto icon | logo, kinto, icon |
| `kinto` | Kinto | logo, kinto |
| `kirby-icon` | kirby icon | logo, kirby, icon |
| `kirby` | kirby | logo, kirby |
| `kiro` | Kiro | logo, kiro |
| `knex` | Knex.js | logo, knex, js |
| `knockout` | Knockout | logo, knockout |
| `koa` | Koa | logo, koa |
| `kong-icon` | Kong icon | logo, kong, icon |
| `kong` | Kong | logo, kong |
| `kops` | kops | logo, kops |
| `koreio` | Kore | logo, kore, koreio |
| `kotlin-icon` | Kotlin icon | logo, kotlin, icon |
| `kotlin` | Kotlin | logo, kotlin |
| `kraken` | Kraken | logo, kraken |
| `krakenjs` | Krakenjs | logo, krakenjs |
| `ktor-icon` | Ktor icon | logo, ktor, icon |
| `ktor` | Ktor | logo, ktor |
| `kubernetes` | Kubernetes | logo, kubernetes |
| `kustomer` | Kustomer | logo, kustomer |
| `lancedb-icon` | LanceDB icon | logo, lancedb, icon |
| `lancedb` | LanceDB | logo, lancedb |
| `langchain-icon` | LangChain icon | logo, langchain, icon |
| `langchain` | LangChain | logo, langchain |
| `langfuse-icon` | Langfuse icon | logo, langfuse, icon |
| `langfuse` | Langfuse | logo, langfuse |
| `languagetool` | LanguageTool | logo, languagetool |
| `laravel` | Laravel | logo, laravel |
| `lastfm` | last.fm | logo, last, fm, lastfm |
| `lateral-icon` | Lateral icon | logo, lateral, icon |
| `lateral` | Lateral | logo, lateral |
| `launchdarkly-icon` | LaunchDarkly icon | logo, launchdarkly, icon |
| `launchdarkly` | LaunchDarkly | logo, launchdarkly |
| `launchrock` | Launchrock | logo, launchrock |
| `leaflet` | Leaflet | logo, leaflet |
| `leankit-icon` | Leankit icon | logo, leankit, icon |
| `leankit` | Leankit | logo, leankit |
| `less` | Less | logo, less |
| `lets-cloud` | Let's Cloud | logo, let, s, cloud, lets |
| `letsencrypt` | Let's Encrypt | logo, let, s, encrypt, letsencrypt |
| `leveldb` | LevelDB | logo, leveldb |
| `lexical-icon` | Lexical icon | logo, lexical, icon |
| `lexical` | Lexical | logo, lexical |
| `liftweb` | Lift | logo, lift, liftweb |
| `lighthouse` | Lighthouse | logo, lighthouse |
| `lightstep-icon` | Lightstep icon | logo, lightstep, icon |
| `lightstep` | Lightstep | logo, lightstep |
| `lighttpd` | lighttpd | logo, lighttpd |
| `linear-icon` | Linear icon | logo, linear, icon |
| `linear` | Linear | logo, linear |
| `linkedin-icon` | LinkedIn icon | logo, linkedin, icon |
| `linkedin` | LinkedIn | logo, linkedin |
| `linkerd` | linkerd | logo, linkerd |
| `linode` | Linode | logo, linode |
| `linux-mint` | Linux Mint | logo, linux, mint |
| `linux-tux` | Linux Tux | logo, linux, tux |
| `lit-icon` | Lit icon | logo, lit, icon |
| `lit` | Lit | logo, lit |
| `litmus` | Litmus | logo, litmus |
| `livekit-icon` | LiveKit icon | logo, livekit, icon |
| `livekit` | LiveKit | logo, livekit |
| `llama-index-icon` | LlamaIndex icon | logo, llamaindex, llama, index, icon |
| `llama-index` | LlamaIndex | logo, llamaindex, llama, index |
| `loader` | loader | logo, loader |
| `lodash` | Lodash | logo, lodash |
| `logentries` | logentries | logo, logentries |
| `logstash` | Logstash | logo, logstash |
| `lookback` | Lookback | logo, lookback |
| `looker-icon` | Looker icon | logo, looker, icon |
| `looker` | Looker | logo, looker |
| `loom-icon` | Loom icon | logo, loom, icon |
| `loom` | Loom | logo, loom |
| `loopback-icon` | Loopback icon | logo, loopback, icon |
| `loopback` | Loopback | logo, loopback |
| `losant` | Losant | logo, losant |
| `lovable-icon` | Lovable icon | logo, lovable, icon |
| `lovable` | Lovable | logo, lovable |
| `lua` | Lua | logo, lua |
| `lucene-net` | Lucene.net | logo, lucene, net |
| `lucene` | Lucene | logo, lucene |
| `luma-icon` | Luma icon | logo, luma, icon |
| `luma` | Luma | logo, luma |
| `lumen` | Lumen | logo, lumen |
| `macos-icon` | Mac OS icon | logo, mac, os, macos, icon |
| `macos` | Mac OS | logo, mac, os, macos |
| `madge` | Madge | logo, madge |
| `maestro` | Maestro | logo, maestro |
| `mageia` | mageia | logo, mageia |
| `mailchimp-icon` | Mailchimp icon | logo, mailchimp, icon |
| `mailchimp` | Mailchimp | logo, mailchimp |
| `maildeveloper` | MailDeveloper | logo, maildeveloper |
| `mailgun-icon` | Mailgun icon | logo, mailgun, icon |
| `mailgun` | Mailgun | logo, mailgun |
| `mailjet-icon` | Mailjet icon | logo, mailjet, icon |
| `mailjet` | Mailjet | logo, mailjet |
| `malinajs` | Malina.js | logo, malina, js, malinajs |
| `manjaro` | Manjaro | logo, manjaro |
| `mantine-icon` | Mantine icon | logo, mantine, icon |
| `mantine` | Mantine | logo, mantine |
| `mapbox-icon` | Mapbox icon | logo, mapbox, icon |
| `mapbox` | Mapbox | logo, mapbox |
| `maps-me` | MAPS.ME | logo, maps, me |
| `mapzen-icon` | Mapzen icon | logo, mapzen, icon |
| `mapzen` | Mapzen | logo, mapzen |
| `mariadb-icon` | MariaDB icon | logo, mariadb, icon |
| `mariadb` | MariaDB | logo, mariadb |
| `marionette` | Marionette.js | logo, marionette, js |
| `markdown` | Markdown | logo, markdown |
| `marko-icon` | Marko icon | logo, marko, icon |
| `marko` | Marko | logo, marko |
| `marvel` | Marvel | logo, marvel |
| `mastercard` | Mastercard | logo, mastercard |
| `mastodon-icon` | Mastodon icon | logo, mastodon, icon |
| `mastodon` | Mastodon | logo, mastodon |
| `material-ui` | Material UI | logo, material, ui |
| `materializecss` | Materialize | logo, materialize, materializecss |
| `matomo-icon` | Matomo icon | logo, matomo, icon |
| `matomo` | Matomo | logo, matomo |
| `matter-icon` | Matter icon | logo, matter, icon |
| `matter` | Matter | logo, matter |
| `mattermost-icon` | Mattermost icon | logo, mattermost, icon |
| `mattermost` | Mattermost | logo, mattermost |
| `mautic-icon` | Mautic icon | logo, mautic, icon |
| `mautic` | Mautic | logo, mautic |
| `maven` | Maven | logo, maven |
| `mdn` | MDN | logo, mdn |
| `mdx` | MDX | logo, mdx |
| `medium-icon` | Medium icon | logo, medium, icon |
| `medium` | Medium | logo, medium |
| `medusa-icon` | medusa icon | logo, medusa, icon |
| `medusa` | medusa | logo, medusa |
| `meilisearch` | Meilisearch | logo, meilisearch |
| `mem0-icon` | Mem0 icon | logo, mem0, icon |
| `mem0` | Mem0 | logo, mem0 |
| `memcached` | Memcached | logo, memcached |
| `mention` | mention | logo, mention |
| `mercurial` | Mercurial | logo, mercurial |
| `mermaid` | Mermaid | logo, mermaid |
| `mesos` | Mesos | logo, mesos |
| `messenger` | Messenger | logo, messenger |
| `meta-ai` | Meta AI | logo, meta, ai |
| `meta-icon` | Meta icon | logo, meta, icon |
| `meta-muse` | Muse | logo, muse, meta |
| `meta` | Meta | logo, meta |
| `metabase` | Metabase | logo, metabase |
| `metamask-icon` | MetaMask icon | logo, metamask, icon |
| `metamask` | MetaMask | logo, metamask |
| `meteor-icon` | Meteor icon | logo, meteor, icon |
| `meteor` | Meteor | logo, meteor |
| `micro-icon` | Micro icon | logo, micro, icon |
| `micro-python` | MicroPython | logo, micropython, micro, python |
| `micro` | Micro | logo, micro |
| `microcosm` | Microcosm | logo, microcosm |
| `micron-icon` | Micron icon | logo, micron, icon |
| `micron` | Micron | logo, micron |
| `microsoft-azure` | Microsoft Azure | logo, microsoft, azure |
| `microsoft-edge` | Microsoft Edge | logo, microsoft, edge |
| `microsoft-icon` | Microsoft icon | logo, microsoft, icon |
| `microsoft-onedrive` | Microsoft OneDrive | logo, microsoft, onedrive |
| `microsoft-power-bi` | Microsoft Power BI | logo, microsoft, power, bi |
| `microsoft-teams` | Microsoft Teams | logo, microsoft, teams |
| `microsoft-windows-icon` | Microsoft Windows icon | logo, microsoft, windows, icon |
| `microsoft-windows` | Microsoft Windows | logo, microsoft, windows |
| `microsoft` | Microsoft | logo, microsoft |
| `mida-icon` | Mida icon | logo, mida, icon |
| `mida` | Mida | logo, mida |
| `middleman` | Middleman | logo, middleman |
| `midjourney` | Midjourney | logo, midjourney |
| `milligram` | Milligram | logo, milligram |
| `million-icon` | Million icon | logo, million, icon |
| `million` | Million | logo, million |
| `milvus-icon` | Milvus icon | logo, milvus, icon |
| `milvus` | Milvus | logo, milvus |
| `mindsdb-icon` | MindsDB icon | logo, mindsdb, icon |
| `mindsdb` | MindsDB | logo, mindsdb |
| `minimax-icon` | MiniMax icon | logo, minimax, icon |
| `minimax` | MiniMax | logo, minimax |
| `mint-lang` | Mint | logo, mint, lang |
| `mio` | Mio | logo, mio |
| `miro-icon` | Miro icon | logo, miro, icon |
| `miro` | Miro | logo, miro |
| `mist` | Mist.io | logo, mist, io |
| `mistral-ai-icon` | Mistral AI icon | logo, mistral, ai, icon |
| `mistral-ai` | Mistral AI | logo, mistral, ai |
| `mithril` | Mithril | logo, mithril |
| `mixmax` | Mixmax | logo, mixmax |
| `mixpanel` | Mixpanel | logo, mixpanel |
| `mlab` | mLab | logo, mlab |
| `mobx` | MobX | logo, mobx |
| `mocha` | Mocha | logo, mocha |
| `mockflow-icon` | Mockflow icon | logo, mockflow, icon |
| `mockflow` | Mockflow | logo, mockflow |
| `model-context-protocol-icon` | MCP - Model Context Protocol icon | logo, mcp, model, context, protocol, icon |
| `model-context-protocol` | MCP - Model Context Protocol | logo, mcp, model, context, protocol |
| `modernizr` | Modernizr | logo, modernizr |
| `modx-icon` | MODX icon | logo, modx, icon |
| `modx` | MODX | logo, modx |
| `momentjs` | Moment.js | logo, moment, js, momentjs |
| `monday-icon` | Monday icon | logo, monday, icon |
| `monday` | Monday | logo, monday |
| `monero` | Monero | logo, monero |
| `mongodb-icon` | MongoDB icon | logo, mongodb, icon |
| `mongodb` | MongoDB | logo, mongodb |
| `mono` | Mono | logo, mono |
| `moon` | Moon | logo, moon |
| `moonshot-ai-icon` | Moonshot AI icon | logo, moonshot, ai, icon |
| `moonshot-ai` | Moonshot AI | logo, moonshot, ai |
| `mootools` | MooTools | logo, mootools |
| `morpheus-icon` | Morpheus icon | logo, morpheus, icon |
| `morpheus` | Morpheus | logo, morpheus |
| `mozilla` | Mozilla | logo, mozilla |
| `mparticle-icon` | mParticle icon | logo, mparticle, icon |
| `mparticle` | mParticle | logo, mparticle |
| `mps-icon` | MPS icon | logo, mps, icon |
| `mps` | MPS | logo, mps |
| `msw-icon` | MSW (Mock Service Worker) icon | logo, msw, mock, service, worker, icon |
| `msw` | MSW (Mock Service Worker) | logo, msw, mock, service, worker |
| `multipass` | Multipass | logo, multipass |
| `mysql-icon` | MySQL icon | logo, mysql, icon |
| `mysql` | MySQL | logo, mysql |
| `n8n-icon` | n8n icon | logo, n8n, icon |
| `n8n` | n8n | logo, n8n |
| `naiveui` | Naive UI | logo, naive, ui, naiveui |
| `namecheap` | Namecheap | logo, namecheap |
| `nanonets` | Nanonets | logo, nanonets |
| `nasm` | Netwide Assembler (NASM) | logo, netwide, assembler, nasm |
| `nativescript` | NativeScript | logo, nativescript |
| `nats-icon` | NATS icon | logo, nats, icon |
| `nats` | NATS | logo, nats |
| `neat` | Neat | logo, neat |
| `neo4j` | Neo4j | logo, neo4j |
| `neon-icon` | Neon icon | logo, neon, icon |
| `neon` | Neon | logo, neon |
| `neovim` | Neovim | logo, neovim |
| `nestjs` | NestJS | logo, nestjs |
| `netbeans` | Netbeans | logo, netbeans |
| `netflix-icon` | Netflix icon | logo, netflix, icon |
| `netflix` | Netflix | logo, netflix |
| `netlify-icon` | Netlify icon | logo, netlify, icon |
| `netlify` | Netlify | logo, netlify |
| `neverinstall` | Neverinstall | logo, neverinstall |
| `new-relic-icon` | New Relic icon | logo, new, relic, icon |
| `new-relic` | New Relic | logo, new, relic |
| `nextflow-icon` | Nextflow icon | logo, nextflow, icon |
| `nextflow` | Nextflow | logo, nextflow |
| `nextjs-icon` | Next.js icon | logo, next, js, nextjs, icon |
| `nextjs` | Next.js | logo, next, js, nextjs |
| `nginx` | NGINX | logo, nginx |
| `ngrok` | ngrok | logo, ngrok |
| `nhost-icon` | NHost icon | logo, nhost, icon |
| `nhost` | NHost | logo, nhost |
| `nightwatch` | Nightwatch.js | logo, nightwatch, js |
| `nim-lang` | Nim | logo, nim, lang |
| `nocodb` | NocoDB | logo, nocodb |
| `nodal` | Nodal | logo, nodal |
| `node-sass` | Node-Sass | logo, node, sass |
| `nodebots` | NodeBots | logo, nodebots |
| `nodejs-icon-alt` | Node.js | logo, node, js, nodejs, icon, alt |
| `nodejs-icon` | Node.js icon | logo, node, js, nodejs, icon |
| `nodejs` | Node.js | logo, node, js, nodejs |
| `nodemon` | nodemon | logo, nodemon |
| `nodeos` | Node OS | logo, node, os, nodeos |
| `nodewebkit` | NW.js a.k.a. Nodewebkit | logo, nw, js, a, k, nodewebkit |
| `nomad-icon` | Nomad icon | logo, nomad, icon |
| `nomad` | Nomad | logo, nomad |
| `notebook-lm-mono` | NotebookLM | logo, notebooklm, notebook, lm, mono |
| `notebook-lm` | NotebookLM | logo, notebooklm, notebook, lm |
| `notion-icon` | Notion icon | logo, notion, icon |
| `notion` | Notion | logo, notion |
| `noysi` | Noysi | logo, noysi |
| `npm-icon` | NPM icon | logo, npm, icon |
| `npm` | NPM | logo, npm |
| `nuclide` | Nuclide | logo, nuclide |
| `nuget-icon` | NuGet icon | logo, nuget, icon |
| `nuget` | NuGet | logo, nuget |
| `numpy` | NumPy | logo, numpy |
| `nuxt-icon` | Nuxt icon | logo, nuxt, icon |
| `nuxt` | Nuxt | logo, nuxt |
| `nvidia` | Nvidia | logo, nvidia |
| `nvm` | nvm | logo, nvm |
| `nx` | Nx | logo, nx |
| `oauth` | OAuth | logo, oauth |
| `observablehq` | Observable | logo, observable, observablehq |
| `obsidian-icon` | Obsidian icon | logo, obsidian, icon |
| `obsidian` | Obsidian | logo, obsidian |
| `ocaml` | OCaml | logo, ocaml |
| `octelium-icon-dark` | Octelium | logo, octelium, icon, dark |
| `octelium-icon` | Octelium icon | logo, octelium, icon |
| `octelium` | Octelium | logo, octelium |
| `octodns` | octoDNS | logo, octodns |
| `octopus-deploy` | Octopus Deploy | logo, octopus, deploy |
| `okta-icon` | Okta icon | logo, okta, icon |
| `okta` | Okta | logo, okta |
| `olark` | Olark | logo, olark |
| `ollama` | Ollama | logo, ollama |
| `onesignal` | OneSignal | logo, onesignal |
| `open-graph` | Open Graph | logo, open, graph |
| `open-zeppelin-icon` | OpenZeppelin icon | logo, openzeppelin, open, zeppelin, icon |
| `open-zeppelin` | OpenZeppelin | logo, openzeppelin, open, zeppelin |
| `openai-icon` | Open AI icon | logo, open, ai, openai, icon |
| `openai` | Open AI | logo, open, ai, openai |
| `openapi-icon` | OpenAPI icon | logo, openapi, icon |
| `openapi` | OpenAPI | logo, openapi |
| `opencart` | OpenCart | logo, opencart |
| `openclaw-icon` | OpenClaw icon | logo, openclaw, icon |
| `openclaw` | OpenClaw | logo, openclaw |
| `opencode-icon` | OpenCode icon | logo, opencode, icon |
| `opencode` | OpenCode | logo, opencode |
| `opencollective` | open collective | logo, open, collective, opencollective |
| `opencv` | OpenCV | logo, opencv |
| `openframeworks` | openFrameworks | logo, openframeworks |
| `opengl` | Open GL | logo, open, gl, opengl |
| `openjs-foundation-icon` | OpenJS Foundation icon | logo, openjs, foundation, icon |
| `openjs-foundation` | OpenJS Foundation | logo, openjs, foundation |
| `openlayers` | OpenLayers | logo, openlayers |
| `openrouter-dark` | OpenRouter | logo, openrouter, dark |
| `openrouter-icon-dark` | OpenRouter | logo, openrouter, icon, dark |
| `openrouter-icon-mono` | OpenRouter | logo, openrouter, icon, mono |
| `openrouter-icon` | OpenRouter icon | logo, openrouter, icon |
| `openrouter` | OpenRouter | logo, openrouter |
| `opensearch-icon` | OpenSearch icon | logo, opensearch, icon |
| `opensearch` | OpenSearch | logo, opensearch |
| `openshift` | OpenShift | logo, openshift |
| `opensource` | Open Source Initiative | logo, open, source, initiative, opensource |
| `openstack-icon` | openstack icon | logo, openstack, icon |
| `openstack` | openstack | logo, openstack |
| `opentelemetry-icon` | OpenTelemetry icon | logo, opentelemetry, icon |
| `opentelemetry` | OpenTelemetry | logo, opentelemetry |
| `opera` | Opera | logo, opera |
| `opsgenie` | OpsGenie | logo, opsgenie |
| `optimizely-icon` | Optimizely icon | logo, optimizely, icon |
| `optimizely` | Optimizely | logo, optimizely |
| `oracle` | Oracle | logo, oracle |
| `oreilly` | O'Reilly | logo, o, reilly, oreilly |
| `origami` | Origami | logo, origami |
| `origin` | Origin | logo, origin |
| `ory-icon` | Ory icon | logo, ory, icon |
| `ory` | Ory | logo, ory |
| `oshw` | Open Source Hardware Association | logo, open, source, hardware, association, oshw |
| `osquery` | osquery | logo, osquery |
| `otter-ai` | Otter | logo, otter, ai |
| `overloop-icon` | Overloop icon | logo, overloop, icon |
| `overloop` | Overloop | logo, overloop |
| `oxc-dark` | OXC | logo, oxc, dark |
| `oxc-icon-dark` | OXC | logo, oxc, icon, dark |
| `oxc-icon` | OXC icon | logo, oxc, icon |
| `oxc` | OXC | logo, oxc |
| `p5js` | p5.js | logo, p5, js, p5js |
| `packer` | Packer | logo, packer |
| `pagekit` | pagekit | logo, pagekit |
| `pagekite` | pagekite | logo, pagekite |
| `pagerduty-icon` | PagerDuty icon | logo, pagerduty, icon |
| `pagerduty` | PagerDuty | logo, pagerduty |
| `panda` | Panda | logo, panda |
| `pandacss-icon` | Panda icon | logo, panda, pandacss, icon |
| `pandacss` | Panda | logo, panda, pandacss |
| `pandas-icon` | Pandas icon | logo, pandas, icon |
| `pandas` | Pandas | logo, pandas |
| `pangolin-icon` | Pangolin icon | logo, pangolin, icon |
| `pangolin` | Pangolin | logo, pangolin |
| `parcel-icon` | Parcel icon | logo, parcel, icon |
| `parcel` | Parcel | logo, parcel |
| `parse` | Parse | logo, parse |
| `parsehub` | parsehub | logo, parsehub |
| `partytown-icon` | Partytown icon | logo, partytown, icon |
| `partytown` | Partytown | logo, partytown |
| `passbolt-icon` | Passbolt icon | logo, passbolt, icon |
| `passbolt` | Passbolt | logo, passbolt |
| `passport` | Passport | logo, passport |
| `patreon` | Patreon | logo, patreon |
| `payload` | Payload | logo, payload |
| `paypal` | PayPal | logo, paypal |
| `peer5` | Peer 5 | logo, peer, peer5 |
| `penpot-icon` | Penpot icon | logo, penpot, icon |
| `penpot` | Penpot | logo, penpot |
| `pepperoni` | Pepperoni | logo, pepperoni |
| `percona` | Percona | logo, percona |
| `percy-icon` | Percy icon | logo, percy, icon |
| `percy` | Percy | logo, percy |
| `perf-rocks` | Perf Rocks | logo, perf, rocks |
| `perl` | Perl | logo, perl |
| `perplexity-icon` | perplexity icon | logo, perplexity, icon |
| `perplexity` | perplexity | logo, perplexity |
| `phalcon` | Phalcon | logo, phalcon |
| `phoenix` | Phoenix | logo, phoenix |
| `php-alt` | PHP | logo, php, alt |
| `php` | PHP | logo, php |
| `phpstorm` | PhpStorm | logo, phpstorm |
| `pi-code` | PI | logo, pi, code |
| `pico-css` | Pico CSS | logo, pico, css |
| `pinecone-icon` | Pinecone icon | logo, pinecone, icon |
| `pinecone` | Pinecone | logo, pinecone |
| `pinia` | Pinia | logo, pinia |
| `pinterest` | Pinterest | logo, pinterest |
| `pipecat` | Pipecat | logo, pipecat |
| `pipedream` | Pipedream | logo, pipedream |
| `pipedrive` | pipedrive | logo, pipedrive |
| `pipefy` | Pipefy | logo, pipefy |
| `pivotal-tracker` | Pivotal Tracker | logo, pivotal, tracker |
| `pixijs` | PixiJS | logo, pixijs |
| `pkg` | PKG | logo, pkg |
| `planetscale` | PlanetScale | logo, planetscale |
| `planless-icon` | Planless icon | logo, planless, icon |
| `planless` | Planless | logo, planless |
| `plantuml` | PlantUML | logo, plantuml |
| `plasmic` | Plasmic | logo, plasmic |
| `plastic-scm` | Plastic SCM | logo, plastic, scm |
| `platformio` | PlatformIO | logo, platformio |
| `play` | Play | logo, play |
| `playwright` | Playwright | logo, playwright |
| `pluralsight-icon` | Pluralsight icon | logo, pluralsight, icon |
| `pluralsight` | Pluralsight | logo, pluralsight |
| `pm2-icon` | PM2 icon | logo, pm2, icon |
| `pm2` | PM2 | logo, pm2 |
| `pnpm` | pnPM | logo, pnpm |
| `pocket-base` | PocketBase | logo, pocketbase, pocket, base |
| `poeditor` | POEditor | logo, poeditor |
| `polymer` | Polymer | logo, polymer |
| `postcss` | PostCSS | logo, postcss |
| `postgraphile` | Postgraphile | logo, postgraphile |
| `postgresql` | PostgreSQL | logo, postgresql |
| `posthog-icon` | PostHog icon | logo, posthog, icon |
| `posthog` | PostHog | logo, posthog |
| `postman-icon` | Postman icon | logo, postman, icon |
| `postman` | Postman | logo, postman |
| `pouchdb` | PouchDB | logo, pouchdb |
| `preact` | Preact | logo, preact |
| `precursor` | Precursor | logo, precursor |
| `prerender-icon` | Prerender icon | logo, prerender, icon |
| `prerender` | Prerender | logo, prerender |
| `prestashop-icon` | PrestaShop icon | logo, prestashop, icon |
| `prestashop` | PrestaShop | logo, prestashop |
| `presto-icon` | Presto icon | logo, presto, icon |
| `presto` | Presto | logo, presto |
| `prettier` | Prettier | logo, prettier |
| `prisma` | Prisma | logo, prisma |
| `prismic-icon` | Prismic icon | logo, prismic, icon |
| `prismic` | Prismic | logo, prismic |
| `processing` | Processing | logo, processing |
| `processwire-icon` | ProcessWire icon | logo, processwire, icon |
| `processwire` | ProcessWire | logo, processwire |
| `productboard-icon` | ProductBoard icon | logo, productboard, icon |
| `productboard` | ProductBoard | logo, productboard |
| `producthunt` | Product Hunt | logo, product, hunt, producthunt |
| `progress` | Progress | logo, progress |
| `prometheus` | Prometheus | logo, prometheus |
| `promises` | Promises/A+ | logo, promises, a |
| `proofy` | Proofy | logo, proofy |
| `protoio` | Proto.io | logo, proto, io, protoio |
| `protonet` | Protonet | logo, protonet |
| `protractor` | Protractor | logo, protractor |
| `prott` | Prott | logo, prott |
| `pug` | Pug | logo, pug |
| `pulumi-icon` | Pulumi icon | logo, pulumi, icon |
| `pulumi` | Pulumi | logo, pulumi |
| `pumpkindb` | PumpkinDB | logo, pumpkindb |
| `puppet-icon` | Puppet icon | logo, puppet, icon |
| `puppet` | Puppet | logo, puppet |
| `puppeteer` | Puppeteer | logo, puppeteer |
| `purescript-icon` | Purescript icon | logo, purescript, icon |
| `purescript` | Purescript | logo, purescript |
| `pushbullet` | Pushbullet | logo, pushbullet |
| `pusher-icon` | Pusher icon | logo, pusher, icon |
| `pusher` | Pusher | logo, pusher |
| `pwa` | PWA | logo, pwa |
| `pycharm` | PyCharm | logo, pycharm |
| `pydantic-icon` | Pydantic icon | logo, pydantic, icon |
| `pydantic` | Pydantic | logo, pydantic |
| `pypi` | PyPI | logo, pypi |
| `pyscript` | PyScript | logo, pyscript |
| `python` | Python | logo, python |
| `pytorch-icon` | PyTorch icon | logo, pytorch, icon |
| `pytorch` | PyTorch | logo, pytorch |
| `pyup` | Pyup | logo, pyup |
| `q` | Q | logo, q |
| `qdrant-icon` | Qdrant icon | logo, qdrant, icon |
| `qdrant` | Qdrant | logo, qdrant |
| `qlik` | Qlik | logo, qlik |
| `qoder-icon` | Qoder icon | logo, qoder, icon |
| `qoder` | Qoder | logo, qoder |
| `qodo-icon` | Qodo icon | logo, qodo, icon |
| `qodo` | Qodo | logo, qodo |
| `qt` | Qt | logo, qt |
| `qualcomm` | Qualcomm | logo, qualcomm |
| `quarkus-icon` | Quarkus icon | logo, quarkus, icon |
| `quarkus` | Quarkus | logo, quarkus |
| `quay` | Quay | logo, quay |
| `quobyte` | quobyte | logo, quobyte |
| `quora` | Quora | logo, quora |
| `qwen-code` | Qwen Code | logo, qwen, code |
| `qwen-icon` | Qwen icon | logo, qwen, icon |
| `qwen` | Qwen | logo, qwen |
| `qwik-icon` | Qwik icon | logo, qwik, icon |
| `qwik` | Qwik | logo, qwik |
| `r-lang` | R (Language) | logo, r, language, lang |
| `rabbitmq-icon` | RabbitMQ icon | logo, rabbitmq, icon |
| `rabbitmq` | RabbitMQ | logo, rabbitmq |
| `rackspace-icon` | Rackspace icon | logo, rackspace, icon |
| `rackspace` | Rackspace | logo, rackspace |
| `radix-icon` | Radix UI icon | logo, radix, ui, icon |
| `radix` | Radix UI | logo, radix, ui |
| `ragflow` | RAGFlow | logo, ragflow |
| `rails` | Rails | logo, rails |
| `railway` | Railway | logo, railway |
| `ramda` | Ramda | logo, ramda |
| `raml` | RAML | logo, raml |
| `rancher-icon` | Rancher icon | logo, rancher, icon |
| `rancher` | Rancher | logo, rancher |
| `raphael` | Raphaël | logo, rapha, l, raphael |
| `raspberry-pi` | Raspberry Pi | logo, raspberry, pi |
| `rax` | Rax | logo, rax |
| `react-query-icon` | React Query icon | logo, react, query, icon |
| `react-query` | React Query | logo, react, query |
| `react-router` | React/Router | logo, react, router |
| `react-spring` | React Spring | logo, react, spring |
| `react-styleguidist` | React Styleguidist | logo, react, styleguidist |
| `react` | React | logo, react |
| `reactivex` | ReactiveX (RxJS) | logo, reactivex, rxjs |
| `realm` | Realm | logo, realm |
| `reapp` | Reapp | logo, reapp |
| `reasonml-icon` | Reason ML icon | logo, reason, ml, reasonml, icon |
| `reasonml` | Reason ML | logo, reason, ml, reasonml |
| `recaptcha` | reCAPTCHA | logo, recaptcha |
| `recoil-icon` | Recoil icon | logo, recoil, icon |
| `recoil` | Recoil | logo, recoil |
| `red-lang` | Red | logo, red, lang |
| `reddit-icon` | Reddit icon | logo, reddit, icon |
| `reddit` | Reddit | logo, reddit |
| `redhat-icon` | RedHat icon | logo, redhat, icon |
| `redhat` | RedHat | logo, redhat |
| `redis` | Redis | logo, redis |
| `redsmin` | Redsmin | logo, redsmin |
| `redux-observable` | redux-observable | logo, redux, observable |
| `redux-saga` | redux-saga | logo, redux, saga |
| `redux` | Redux | logo, redux |
| `redwoodjs` | RedwoodJS | logo, redwoodjs |
| `reindex` | Reindex | logo, reindex |
| `relay` | Relay | logo, relay |
| `release` | Release | logo, release |
| `remix-icon` | Remix icon | logo, remix, icon |
| `remix` | Remix | logo, remix |
| `renovatebot` | Renovate | logo, renovate, renovatebot |
| `replay-icon` | Replay icon | logo, replay, icon |
| `replay` | Replay | logo, replay |
| `replit-icon` | Replit icon | logo, replit, icon |
| `replit` | Replit | logo, replit |
| `require` | RequireJS | logo, requirejs, require |
| `rescript-icon` | ReScript icon | logo, rescript, icon |
| `rescript` | ReScript | logo, rescript |
| `resend-icon-dark` | Resend | logo, resend, icon, dark |
| `resend-icon` | Resend icon | logo, resend, icon |
| `resend` | Resend | logo, resend |
| `rest-li` | rest.li | logo, rest, li |
| `retell-icon` | Retell icon | logo, retell, icon |
| `retell` | Retell | logo, retell |
| `rethinkdb` | RethinkDB | logo, rethinkdb |
| `retool-icon` | Retool icon | logo, retool, icon |
| `retool` | Retool | logo, retool |
| `riak` | Riak | logo, riak |
| `rider` | Rider | logo, rider |
| `riot` | Riot | logo, riot |
| `risc-v-icon` | RISC-V icon | logo, risc, v, icon |
| `risc-v` | RISC-V | logo, risc, v |
| `risingwave-icon` | RisingWave icon | logo, risingwave, icon |
| `risingwave` | RisingWave | logo, risingwave |
| `rocket-chat-icon` | RocketChat icon | logo, rocketchat, rocket, chat, icon |
| `rocket-chat` | RocketChat | logo, rocketchat, rocket, chat |
| `rocksdb` | RocksDB | logo, rocksdb |
| `rocky-linux-icon` | Rocky Linux icon | logo, rocky, linux, icon |
| `rocky-linux` | Rocky Linux | logo, rocky, linux |
| `rollbar-icon` | Rollbar icon | logo, rollbar, icon |
| `rollbar` | Rollbar | logo, rollbar |
| `rolldown-dark` | Rolldown | logo, rolldown, dark |
| `rolldown-icon-dark` | Rolldown | logo, rolldown, icon, dark |
| `rolldown-icon` | Rolldown icon | logo, rolldown, icon |
| `rolldown` | Rolldown | logo, rolldown |
| `rollupjs` | rollup.js | logo, rollup, js, rollupjs |
| `ros` | ROS | logo, ros |
| `rsa` | RSA | logo, rsa |
| `rsmq` | RSMQ | logo, rsmq |
| `rubocop` | RuboCop | logo, rubocop |
| `ruby` | Ruby | logo, ruby |
| `rubygems` | RubyGems | logo, rubygems |
| `rubymine` | RubyMine | logo, rubymine |
| `rudderstack-icon` | RudderStack icon | logo, rudderstack, icon |
| `rudderstack` | RudderStack | logo, rudderstack |
| `rum` | Rum | logo, rum |
| `runable` | Runable | logo, runable |
| `runscope` | runscope | logo, runscope |
| `runway-icon` | Runway icon | logo, runway, icon |
| `runway` | Runway | logo, runway |
| `rush-icon` | Rush icon | logo, rush, icon |
| `rush` | Rush | logo, rush |
| `rust` | Rust | logo, rust |
| `rxdb` | RxDB | logo, rxdb |
| `safari` | Safari | logo, safari |
| `sagui` | Sagui | logo, sagui |
| `sails` | Sails | logo, sails |
| `salesforce` | Salesforce | logo, salesforce |
| `sameroom` | Sameroom | logo, sameroom |
| `samsung` | Samsung | logo, samsung |
| `sanity` | Sanity | logo, sanity |
| `sap` | SAP | logo, sap |
| `sass-doc` | SassDoc | logo, sassdoc, sass, doc |
| `sass` | Sass | logo, sass |
| `saucelabs` | Sauce Labs | logo, sauce, labs, saucelabs |
| `scala` | Scala | logo, scala |
| `scale-ai-icon` | Scale AI icon | logo, scale, ai, icon |
| `scale-ai` | Scale AI | logo, scale, ai |
| `scaledrone` | Scaledrone | logo, scaledrone |
| `scribd-icon` | Scribd icon | logo, scribd, icon |
| `scribd` | Scribd | logo, scribd |
| `seaborn-icon` | seaborn icon | logo, seaborn, icon |
| `seaborn` | seaborn | logo, seaborn |
| `section-icon` | Section icon | logo, section, icon |
| `section` | Section | logo, section |
| `segment-icon` | Segment icon | logo, segment, icon |
| `segment` | Segment | logo, segment |
| `selenium` | Selenium | logo, selenium |
| `semantic-release` | semantic-release | logo, semantic, release |
| `semantic-ui` | Semantic UI | logo, semantic, ui |
| `semantic-web` | Semantic Web | logo, semantic, web |
| `semaphoreci` | Semaphore | logo, semaphore, semaphoreci |
| `sencha` | Sencha Touch | logo, sencha, touch |
| `sendgrid-icon` | SendGrid icon | logo, sendgrid, icon |
| `sendgrid` | SendGrid | logo, sendgrid |
| `seneca` | Seneca | logo, seneca |
| `sensu-icon` | sensu icon | logo, sensu, icon |
| `sensu` | sensu | logo, sensu |
| `sentry-icon` | Sentry icon | logo, sentry, icon |
| `sentry` | Sentry | logo, sentry |
| `sequelize` | Sequelize | logo, sequelize |
| `serverless` | Serverless | logo, serverless |
| `sherlock-icon` | Sherlock icon | logo, sherlock, icon |
| `sherlock` | Sherlock | logo, sherlock |
| `shields` | Shields.io | logo, shields, io |
| `shipit` | Shipit | logo, shipit |
| `shogun` | Shogun | logo, shogun |
| `shopify` | Shopify | logo, shopify |
| `shortcut-icon` | Shortcut icon | logo, shortcut, icon |
| `shortcut` | Shortcut | logo, shortcut |
| `sidekiq-icon` | Sidekiq icon | logo, sidekiq, icon |
| `sidekiq` | Sidekiq | logo, sidekiq |
| `signal` | Signal | logo, signal |
| `signoz` | SigNoz | logo, signoz |
| `sigstore-icon` | sigstore icon | logo, sigstore, icon |
| `sigstore` | sigstore | logo, sigstore |
| `sinatra` | Sinatra | logo, sinatra |
| `singlestore-icon` | SingleStore icon | logo, singlestore, icon |
| `singlestore` | SingleStore | logo, singlestore |
| `sitepoint` | SitePoint | logo, sitepoint |
| `sk-hynix` | SK Hynix | logo, sk, hynix |
| `skaffolder` | Skaffolder | logo, skaffolder |
| `sketch` | Sketch | logo, sketch |
| `skylight` | Skylight | logo, skylight |
| `skype` | Skype | logo, skype |
| `slack-icon` | slack icon | logo, slack, icon |
| `slack` | slack | logo, slack |
| `slides` | slides | logo, slides |
| `slidev` | Slidev | logo, slidev |
| `slim` | Slim | logo, slim |
| `smartling` | Smartling | logo, smartling |
| `smashingmagazine` | Smashing Magazine | logo, smashing, magazine, smashingmagazine |
| `snap-svg` | Snap.svg | logo, snap, svg |
| `snaplet-icon` | Snaplet icon | logo, snaplet, icon |
| `snaplet` | Snaplet | logo, snaplet |
| `snowflake-icon` | snowflake icon | logo, snowflake, icon |
| `snowflake` | snowflake | logo, snowflake |
| `snowpack` | Snowpack | logo, snowpack |
| `snyk` | Snyk | logo, snyk |
| `socket-io` | Socket.io | logo, socket, io |
| `solarwinds` | SolarWinds | logo, solarwinds |
| `solid` | Solid | logo, solid |
| `solidity` | Solidity | logo, solidity |
| `solidjs-icon` | Solid icon | logo, solid, solidjs, icon |
| `solidjs` | Solid | logo, solid, solidjs |
| `solr` | Solr | logo, solr |
| `sonarcloud-icon` | SonarCloud icon | logo, sonarcloud, icon |
| `sonarcloud` | SonarCloud | logo, sonarcloud |
| `sonarlint-icon` | SonarLint icon | logo, sonarlint, icon |
| `sonarlint` | SonarLint | logo, sonarlint |
| `sonarqube` | SonarQube | logo, sonarqube |
| `soundcloud` | soundcloud | logo, soundcloud |
| `sourcegraph` | Sourcegraph | logo, sourcegraph |
| `sourcetree` | SourceTree | logo, sourcetree |
| `spark` | Spark | logo, spark |
| `sparkpost` | SparkPost | logo, sparkpost |
| `speakerdeck` | Speaker Deck | logo, speaker, deck, speakerdeck |
| `speechmatics-icon` | Speechmatics icon | logo, speechmatics, icon |
| `speechmatics` | Speechmatics | logo, speechmatics |
| `speedcurve` | SpeedCurve | logo, speedcurve |
| `spidermonkey-icon` | SpiderMonkey icon | logo, spidermonkey, icon |
| `spidermonkey` | SpiderMonkey | logo, spidermonkey |
| `spinnaker` | Spinnaker | logo, spinnaker |
| `splunk` | Splunk | logo, splunk |
| `spotify-icon` | Spotify icon | logo, spotify, icon |
| `spotify` | Spotify | logo, spotify |
| `spree` | Spree Commerce | logo, spree, commerce |
| `spring-icon` | Spring icon | logo, spring, icon |
| `spring` | Spring | logo, spring |
| `sqlite` | SQLite | logo, sqlite |
| `square` | Square | logo, square |
| `squarespace` | Squarespace | logo, squarespace |
| `sst-icon` | SST icon | logo, sst, icon |
| `sst` | SST | logo, sst |
| `stability-ai-icon` | Stability AI icon | logo, stability, ai, icon |
| `stability-ai` | Stability AI | logo, stability, ai |
| `stackbit-icon` | Stackbit icon | logo, stackbit, icon |
| `stackbit` | Stackbit | logo, stackbit |
| `stackblitz-icon` | StackBlitz icon | logo, stackblitz, icon |
| `stackblitz` | StackBlitz | logo, stackblitz |
| `stackoverflow-icon` | Stack Overflow icon | logo, stack, overflow, stackoverflow, icon |
| `stackoverflow` | Stack Overflow | logo, stack, overflow, stackoverflow |
| `stackshare` | stackshare | logo, stackshare |
| `stately-icon` | Stately icon | logo, stately, icon |
| `stately` | Stately | logo, stately |
| `statuspage` | StatusPage | logo, statuspage |
| `stdlib-icon` | stdlib icon | logo, stdlib, icon |
| `stdlib` | stdlib | logo, stdlib |
| `steam` | Steam | logo, steam |
| `stenciljs-icon` | Stencil icon | logo, stencil, stenciljs, icon |
| `stenciljs` | Stencil | logo, stencil, stenciljs |
| `stetho` | Stetho | logo, stetho |
| `stickermule` | stickermule | logo, stickermule |
| `stigg-icon` | Stigg icon | logo, stigg, icon |
| `stigg` | Stigg | logo, stigg |
| `stimulus-icon` | Stimulus icon | logo, stimulus, icon |
| `stimulus` | Stimulus | logo, stimulus |
| `stitch` | Stitch | logo, stitch |
| `stoplight` | StopLight | logo, stoplight |
| `storyblocks-icon` | Storyblocks icon | logo, storyblocks, icon |
| `storyblocks` | Storyblocks | logo, storyblocks |
| `storyblok-icon` | Storyblok icon | logo, storyblok, icon |
| `storyblok` | Storyblok | logo, storyblok |
| `storybook-icon` | Storybook icon | logo, storybook, icon |
| `storybook` | Storybook | logo, storybook |
| `strapi-icon` | Strapi icon | logo, strapi, icon |
| `strapi` | Strapi | logo, strapi |
| `streamlit` | Streamlit | logo, streamlit |
| `strider` | Strider | logo, strider |
| `stripe` | Stripe | logo, stripe |
| `struts` | Struts | logo, struts |
| `styleci` | StyleCI | logo, styleci |
| `stylefmt` | stylefmt | logo, stylefmt |
| `stylelint` | stylelint | logo, stylelint |
| `stylex-icon` | StyleX icon | logo, stylex, icon |
| `stylex` | StyleX | logo, stylex |
| `stylis` | Stylis | logo, stylis |
| `stylus` | Stylus | logo, stylus |
| `stytch` | Stytch | logo, stytch |
| `sublimetext-icon` | Sublime Text icon | logo, sublime, text, sublimetext, icon |
| `sublimetext` | Sublime Text | logo, sublime, text, sublimetext |
| `subversion` | Subversion | logo, subversion |
| `suno` | Suno | logo, suno |
| `supabase-icon` | Supabase icon | logo, supabase, icon |
| `supabase` | Supabase | logo, supabase |
| `supertokens-icon` | SuperTokens icon | logo, supertokens, icon |
| `supertokens` | SuperTokens | logo, supertokens |
| `surge` | Surge | logo, surge |
| `surrealdb-icon` | SurrealDB icon | logo, surrealdb, icon |
| `surrealdb` | SurrealDB | logo, surrealdb |
| `survicate-icon` | survicate icon | logo, survicate, icon |
| `survicate` | survicate | logo, survicate |
| `suse` | Suse | logo, suse |
| `susy` | Susy | logo, susy |
| `svelte-icon` | Svelte icon | logo, svelte, icon |
| `svelte-kit` | SvelteKit | logo, sveltekit, svelte, kit |
| `svelte` | Svelte | logo, svelte |
| `svg` | SVG | logo, svg |
| `svgator` | Svgator | logo, svgator |
| `swagger` | Swagger | logo, swagger |
| `swc` | SWC | logo, swc |
| `swift` | Swift | logo, swift |
| `swiftype` | Swiftype | logo, swiftype |
| `swimm` | Swimm | logo, swimm |
| `swr` | SWR | logo, swr |
| `symfony` | Symfony | logo, symfony |
| `sysdig-icon` | Sysdig icon | logo, sysdig, icon |
| `sysdig` | Sysdig | logo, sysdig |
| `t3` | T3 | logo, t3 |
| `tableau-icon` | Tableau icon | logo, tableau, icon |
| `tableau` | Tableau | logo, tableau |
| `taiga` | Taiga | logo, taiga |
| `tailscale` | Tailscale | logo, tailscale |
| `tailwindcss-icon` | Tailwind CSS icon | logo, tailwind, css, tailwindcss, icon |
| `tailwindcss` | Tailwind CSS | logo, tailwind, css, tailwindcss |
| `tapcart-icon` | tapcart icon | logo, tapcart, icon |
| `tapcart` | tapcart | logo, tapcart |
| `taskade-icon` | Taskade icon | logo, taskade, icon |
| `taskade` | Taskade | logo, taskade |
| `tastejs` | TasteJS | logo, tastejs |
| `tauri` | Tauri | logo, tauri |
| `tavily` | Tavily | logo, tavily |
| `tealium-icon` | Tealium icon | logo, tealium, icon |
| `tealium` | Tealium | logo, tealium |
| `teamcity` | TeamCity | logo, teamcity |
| `teamgrid` | Teamgrid | logo, teamgrid |
| `teamwork-icon` | teamwork icon | logo, teamwork, icon |
| `teamwork` | teamwork | logo, teamwork |
| `telegram` | Telegram | logo, telegram |
| `telnyx` | Telnyx | logo, telnyx |
| `temporal-icon` | Temporal icon | logo, temporal, icon |
| `temporal` | Temporal | logo, temporal |
| `tensorflow` | TensorFlow | logo, tensorflow |
| `terminal` | Terminal | logo, terminal |
| `terraform-icon` | Terraform icon | logo, terraform, icon |
| `terraform` | Terraform | logo, terraform |
| `terser-icon` | Terser icon | logo, terser, icon |
| `terser` | Terser | logo, terser |
| `testcafe` | TestCafe | logo, testcafe |
| `testing-library` | Testing Library | logo, testing, library |
| `testlodge` | TestLodge | logo, testlodge |
| `threads-icon` | Threads icon | logo, threads, icon |
| `threads` | Threads | logo, threads |
| `threejs` | three.js | logo, three, js, threejs |
| `thymeleaf-icon` | Thymeleaf icon | logo, thymeleaf, icon |
| `thymeleaf` | Thymeleaf | logo, thymeleaf |
| `tidal-icon` | Tidal icon | logo, tidal, icon |
| `tidal` | Tidal | logo, tidal |
| `tigergraph-icon` | TigerGraph icon | logo, tigergraph, icon |
| `tigergraph` | TigerGraph | logo, tigergraph |
| `tiktok-icon` | TikTok icon | logo, tiktok, icon |
| `tiktok` | TikTok | logo, tiktok |
| `tnw` | TNW | logo, tnw |
| `todoist-icon` | Todoist icon | logo, todoist, icon |
| `todoist` | Todoist | logo, todoist |
| `todomvc` | TodoMVC | logo, todomvc |
| `togetherai-icon` | Together AI icon | logo, together, ai, togetherai, icon |
| `togetherai` | Together AI | logo, together, ai, togetherai |
| `tomcat` | Apache Tomcat | logo, apache, tomcat |
| `toml` | TOML | logo, toml |
| `tor-browser` | Tor | logo, tor, browser |
| `tor` | Tor | logo, tor |
| `traackr` | Traackr | logo, traackr |
| `trac` | Trac | logo, trac |
| `traefik-proxy-icon` | Traefik Proxy icon | logo, traefik, proxy, icon |
| `traefik-proxy` | Traefik Proxy | logo, traefik, proxy |
| `travis-ci-monochrome` | Travis CI | logo, travis, ci, monochrome |
| `travis-ci` | Travis CI | logo, travis, ci |
| `treasuredata-icon` | Treasure Data icon | logo, treasure, data, treasuredata, icon |
| `treasuredata` | Treasure Data | logo, treasure, data, treasuredata |
| `treehouse-icon` | treehouse icon | logo, treehouse, icon |
| `treehouse` | treehouse | logo, treehouse |
| `trello` | Trello | logo, trello |
| `trpc` | tRPC | logo, trpc |
| `truffle-icon` | Truffle icon | logo, truffle, icon |
| `truffle` | Truffle | logo, truffle |
| `tsmc` | TSMC | logo, tsmc |
| `tsnode` | ts-node | logo, ts, node, tsnode |
| `tsuru` | tsuru | logo, tsuru |
| `tumblr-icon` | tumblr icon | logo, tumblr, icon |
| `tumblr` | tumblr | logo, tumblr |
| `tunein` | TuneIn | logo, tunein |
| `tuple` | Tuple | logo, tuple |
| `turbopack-icon` | Turbopack icon | logo, turbopack, icon |
| `turbopack` | Turbopack | logo, turbopack |
| `turbopuffer` | turbopuffer | logo, turbopuffer |
| `turborepo-icon` | Turborepo icon | logo, turborepo, icon |
| `turborepo` | Turborepo | logo, turborepo |
| `turret` | Turret | logo, turret |
| `twilio-icon` | Twilio icon | logo, twilio, icon |
| `twilio` | Twilio | logo, twilio |
| `twitch` | Twitch | logo, twitch |
| `twitter` | Twitter | logo, twitter |
| `typeform-icon` | Typeform icon | logo, typeform, icon |
| `typeform` | Typeform | logo, typeform |
| `typeorm` | TypeORM | logo, typeorm |
| `typesafe-ai-dark` | TypeSafe AI | logo, typesafe, ai, dark |
| `typesafe-ai` | TypeSafe AI | logo, typesafe, ai |
| `typescript-icon-round` | Typescript | logo, typescript, icon, round |
| `typescript-icon` | Typescript icon | logo, typescript, icon |
| `typescript` | Typescript | logo, typescript |
| `typesense-icon` | typesense icon | logo, typesense, icon |
| `typesense` | typesense | logo, typesense |
| `typo3-icon` | TYPO3 icon | logo, typo3, icon |
| `typo3` | TYPO3 | logo, typo3 |
| `ubuntu` | ubuntu | logo, ubuntu |
| `udacity-icon` | Udacity icon | logo, udacity, icon |
| `udacity` | Udacity | logo, udacity |
| `udemy-icon` | Udemy icon | logo, udemy, icon |
| `udemy` | Udemy | logo, udemy |
| `uikit` | uikit | logo, uikit |
| `umu` | Umu | logo, umu |
| `unbounce-icon` | Unbounce icon | logo, unbounce, icon |
| `unbounce` | Unbounce | logo, unbounce |
| `undertow` | Undertow | logo, undertow |
| `unionpay` | UnionPay | logo, unionpay |
| `unitjs` | UnitJS | logo, unitjs |
| `unito-icon` | Unito icon | logo, unito, icon |
| `unito` | Unito | logo, unito |
| `unity` | Unity | logo, unity |
| `unjs` | UnJS | logo, unjs |
| `unocss` | unocss | logo, unocss |
| `unrealengine-icon` | Unreal Engine icon | logo, unreal, engine, unrealengine, icon |
| `unrealengine` | Unreal Engine | logo, unreal, engine, unrealengine |
| `upcase` | Upcase | logo, upcase |
| `upstash-icon` | Upstash icon | logo, upstash, icon |
| `upstash` | Upstash | logo, upstash |
| `upwork` | Upwork | logo, upwork |
| `user-testing-icon` | UserTesting icon | logo, usertesting, user, testing, icon |
| `user-testing` | UserTesting | logo, usertesting, user, testing |
| `uservoice-icon` | UserVoice icon | logo, uservoice, icon |
| `uservoice` | UserVoice | logo, uservoice |
| `uv` | uv | logo, uv |
| `uwsgi` | uWSGI | logo, uwsgi |
| `v0` | v0 | logo, v0 |
| `v8-ignition` | V8 | logo, v8, ignition |
| `v8-turbofan` | V8 | logo, v8, turbofan |
| `v8` | V8 | logo, v8 |
| `vaadin` | Vaadin | logo, vaadin |
| `vaddy` | VAddy | logo, vaddy |
| `vagrant-icon` | Vagrant icon | logo, vagrant, icon |
| `vagrant` | Vagrant | logo, vagrant |
| `valkey-icon` | Valkey icon | logo, valkey, icon |
| `valkey` | Valkey | logo, valkey |
| `vapi-icon` | Vapi icon | logo, vapi, icon |
| `vapi` | Vapi | logo, vapi |
| `vault-icon` | Vault icon | logo, vault, icon |
| `vault` | Vault | logo, vault |
| `vector` | Vector | logo, vector |
| `vercel-ai-sdk` | Vercel AI SDK | logo, vercel, ai, sdk |
| `vercel-icon` | Vercel icon | logo, vercel, icon |
| `vercel` | Vercel | logo, vercel |
| `verdaccio-icon` | Verdaccio icon | logo, verdaccio, icon |
| `verdaccio` | Verdaccio | logo, verdaccio |
| `vernemq` | VerneMQ | logo, vernemq |
| `vim` | Vim | logo, vim |
| `vimeo-icon` | Vimeo icon | logo, vimeo, icon |
| `vimeo` | Vimeo | logo, vimeo |
| `visa` | Visa | logo, visa |
| `visaelectron` | Visa Electron | logo, visa, electron, visaelectron |
| `visual-studio-code` | Visual Studio Code | logo, visual, studio, code |
| `visual-studio` | Visual Studio | logo, visual, studio |
| `vite-dark` | Vite | logo, vite, dark |
| `vite-icon-dark` | Vite | logo, vite, icon, dark |
| `vite-icon` | Vite icon | logo, vite, icon |
| `vite` | Vite | logo, vite |
| `viteplus-dark` | Vite+ | logo, vite, viteplus, dark |
| `viteplus-icon-dark` | Vite+ | logo, vite, viteplus, icon, dark |
| `viteplus-icon` | Vite+ icon | logo, vite, viteplus, icon |
| `viteplus` | Vite+ | logo, vite, viteplus |
| `vitess` | Vitess | logo, vitess |
| `vitest` | Vitest | logo, vitest |
| `vivaldi-icon` | Vivaldi icon | logo, vivaldi, icon |
| `vivaldi` | Vivaldi | logo, vivaldi |
| `vlang` | V | logo, v, vlang |
| `vmware` | VMware | logo, vmware |
| `void` | Void | logo, void |
| `volar` | Volar | logo, volar |
| `vue` | Vue.js | logo, vue, js |
| `vuetifyjs` | Vuetify | logo, vuetify, vuetifyjs |
| `vueuse` | VueUse | logo, vueuse |
| `vulkan` | Vulkan | logo, vulkan |
| `vultr-icon` | Vultr icon | logo, vultr, icon |
| `vultr` | Vultr | logo, vultr |
| `vwo` | VWO | logo, vwo |
| `w3c` | W3C | logo, w3c |
| `waffle-icon` | Waffle icon | logo, waffle, icon |
| `waffle` | Waffle | logo, waffle |
| `wagtail` | Wagtail | logo, wagtail |
| `wakatime` | WakaTime | logo, wakatime |
| `walkme` | WalkMe | logo, walkme |
| `wandb-icon` | Weights & Biases icon | logo, weights, biases, wandb, icon |
| `wandb` | Weights & Biases | logo, weights, biases, wandb |
| `watchman` | Watchman | logo, watchman |
| `waypoint-icon` | Waypoint icon | logo, waypoint, icon |
| `waypoint` | Waypoint | logo, waypoint |
| `wayscript-icon` | WayScript icon | logo, wayscript, icon |
| `wayscript` | WayScript | logo, wayscript |
| `wearos` | Wear OS | logo, wear, os, wearos |
| `weave` | Weave | logo, weave |
| `weaviate-icon-alt` | Weaviate | logo, weaviate, icon, alt |
| `weaviate-icon` | Weaviate icon | logo, weaviate, icon |
| `weaviate` | Weaviate | logo, weaviate |
| `web-dev-icon` | web.dev icon | logo, web, dev, icon |
| `web-dev` | web.dev | logo, web, dev |
| `web3js` | web3js | logo, web3js |
| `webassembly` | WebAssembly | logo, webassembly |
| `webcomponents` | WebComponents | logo, webcomponents |
| `webdriverio-icon` | WebdriverIO icon | logo, webdriverio, icon |
| `webdriverio` | WebdriverIO | logo, webdriverio |
| `webflow` | Webflow | logo, webflow |
| `webgpu` | WebGPU | logo, webgpu |
| `webhint-icon` | Webhint icon | logo, webhint, icon |
| `webhint` | Webhint | logo, webhint |
| `webhooks` | webhooks | logo, webhooks |
| `webix-icon` | Webix icon | logo, webix, icon |
| `webix` | Webix | logo, webix |
| `webkit` | WebKit | logo, webkit |
| `webmin` | Webmin | logo, webmin |
| `webpack` | webpack | logo, webpack |
| `webplatform` | WebPlatform | logo, webplatform |
| `webrtc` | WebRTC | logo, webrtc |
| `websocket` | WebSocket | logo, websocket |
| `webstorm` | WebStorm | logo, webstorm |
| `webtorrent` | WebTorrent | logo, webtorrent |
| `weebly` | Weebly | logo, weebly |
| `whalar-icon` | Whalar icon | logo, whalar, icon |
| `whalar` | Whalar | logo, whalar |
| `whatsapp-icon` | WhatsApp icon | logo, whatsapp, icon |
| `whatsapp-monochrome-icon` | WhatsApp icon | logo, whatsapp, monochrome, icon |
| `whatsapp` | WhatsApp | logo, whatsapp |
| `whatwg` | WHATWG | logo, whatwg |
| `wicket-icon` | Wicket icon | logo, wicket, icon |
| `wicket` | Wicket | logo, wicket |
| `wifi` | Wi-Fi | logo, wi, fi, wifi |
| `wildfly` | Wildfly | logo, wildfly |
| `windi-css` | Windi CSS | logo, windi, css |
| `winglang-icon` | Wing icon | logo, wing, winglang, icon |
| `winglang` | Wing | logo, wing, winglang |
| `wire` | Wire | logo, wire |
| `wix` | Wix | logo, wix |
| `wmr` | WMR | logo, wmr |
| `woocommerce-icon` | WooCommerce icon | logo, woocommerce, icon |
| `woocommerce` | WooCommerce | logo, woocommerce |
| `woopra` | Woopra | logo, woopra |
| `wordpress-icon-alt` | Wordpress | logo, wordpress, icon, alt |
| `wordpress-icon` | Wordpress icon | logo, wordpress, icon |
| `wordpress` | Wordpress | logo, wordpress |
| `workboard` | Workboard | logo, workboard |
| `workos-icon` | WorkOS icon | logo, workos, icon |
| `workos` | WorkOS | logo, workos |
| `workplace-icon` | Workplace icon | logo, workplace, icon |
| `workplace` | Workplace | logo, workplace |
| `wpengine` | WP engine | logo, wp, engine, wpengine |
| `wufoo` | Wufoo | logo, wufoo |
| `x-ai-dark` | xAI | logo, xai, x, ai, dark |
| `x-ai` | xAI | logo, xai, x, ai |
| `x` | X | logo, x |
| `xamarin` | Xamarin | logo, xamarin |
| `xampp` | XAMPP | logo, xampp |
| `xata-icon` | Xata icon | logo, xata, icon |
| `xata` | Xata | logo, xata |
| `xcart` | X-Cart | logo, x, cart, xcart |
| `xcode` | Xcode | logo, xcode |
| `xero` | Xero | logo, xero |
| `xray-for-jira` | Xray | logo, xray, for, jira |
| `xstate` | XState | logo, xstate |
| `xtend` | Xtend | logo, xtend |
| `xwiki-icon` | XWiki icon | logo, xwiki, icon |
| `xwiki` | XWiki | logo, xwiki |
| `yahoo` | Yahoo! | logo, yahoo |
| `yaml` | YAML | logo, yaml |
| `yammer` | Yammer | logo, yammer |
| `yandex-ru` | Yandex | logo, yandex, ru |
| `yarn` | Yarn | logo, yarn |
| `ycombinator` | YCombinator | logo, ycombinator |
| `yeoman` | Yeoman | logo, yeoman |
| `yii` | Yii | logo, yii |
| `youtrack` | YouTrack | logo, youtrack |
| `youtube-icon` | YouTube icon | logo, youtube, icon |
| `youtube` | YouTube | logo, youtube |
| `yugabyte-icon` | YugabyteDB icon | logo, yugabytedb, yugabyte, icon |
| `yugabyte` | YugabyteDB | logo, yugabytedb, yugabyte |
| `z-ai` | Z.ai | logo, z, ai |
| `zabbix` | Zabbix | logo, zabbix |
| `zapier` | Zapier | logo, zapier |
| `zed-icon` | Zed icon | logo, zed, icon |
| `zed` | Zed | logo, zed |
| `zend-framework` | Zend Framework | logo, zend, framework |
| `zendesk-icon` | Zendesk icon | logo, zendesk, icon |
| `zendesk` | Zendesk | logo, zendesk |
| `zenhub-icon` | Zenhub icon | logo, zenhub, icon |
| `zenhub` | Zenhub | logo, zenhub |
| `zeplin` | Zeplin | logo, zeplin |
| `zeroheight-icon` | zeroheight icon | logo, zeroheight, icon |
| `zeroheight` | zeroheight | logo, zeroheight |
| `zig` | Zig | logo, zig |
| `zod` | Zod | logo, zod |
| `zoho` | Zoho | logo, zoho |
| `zoom-icon` | Zoom icon | logo, zoom, icon |
| `zoom` | Zoom | logo, zoom |
| `zorin-os` | Zorin OS | logo, zorin, os |
| `zsh` | zsh | logo, zsh |
| `zube` | Zube | logo, zube |
| `zulip-icon` | Zulip icon | logo, zulip, icon |
| `zulip` | Zulip | logo, zulip |
| `zwave` | Z-Wave | logo, z, wave, zwave |

<!-- The end of the rows of lonely-chart/brands. -->

## History

| Date | What changed |
|---|---|
| 2026-12-13 | First written, with `lonely-chart/aws`, `azure`, `gcp` and `brands` 0.1.0. |
