# lonely-chart/brands

The 2085 drawings of gilbarbara/logos, release 2026-12-13, in their owners' colors,
written by `tools/import_cloud.py`. They are trademarks of their owners, outside the
project's licenses: read [LICENSE](LICENSE) and
[decision record 46](../../../docs/architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md).

A story imports the set and names a drawing by its identifier:

```yaml
imports:
  - assets: lonely-chart/brands
```

and then `asset: brands.one-00tb`.

The importer left out 12 files it cannot bring to the shapes of a set:

*   `chalk.svg`: it is larger than 100 KiB once its shapes are written out.
*   `composer.svg`: it is larger than 100 KiB once its shapes are written out.
*   `effector.svg`: it is larger than 100 KiB once its shapes are written out.
*   `hugo.svg`: it is larger than 100 KiB once its shapes are written out.
*   `kimi-icon.svg`: it is larger than 100 KiB once its shapes are written out.
*   `lerna.svg`: it is larger than 100 KiB once its shapes are written out.
*   `matplotlib-icon.svg`: it is larger than 100 KiB once its shapes are written out.
*   `matplotlib.svg`: it is larger than 100 KiB once its shapes are written out.
*   `memgraph.svg`: it is larger than 100 KiB once its shapes are written out.
*   `microsoft-copilot-icon.svg`: it holds `<image>`, which a set does not draw.
*   `microsoft-copilot.svg`: it holds `<image>`, which a set does not draw.
*   `sugarss.svg`: it is larger than 100 KiB once its shapes are written out.
