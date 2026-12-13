# lonely-chart/aws

The 763 drawings of the AWS Architecture Icons, release 2026-07-31, in their owners' colors,
written by `tools/import_cloud.py`. They are trademarks of their owners, outside the
project's licenses: read [LICENSE](LICENSE) and
[decision record 46](../../../docs/architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md).

A story imports the set and names a drawing by its identifier:

```yaml
imports:
  - assets: lonely-chart/aws
```

and then `asset: aws.group-aws-account`.
