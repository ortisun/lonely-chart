//! The reader of a manifest and the XSD say the same: every manifest the reader refuses for a
//! rule the XSD can say, `xmllint` refuses too, and both accept a manifest with every element
//! and attribute. The checks with `xmllint` (libxml2, MIT license) are skipped where it is not
//! installed, unless `LCL_REQUIRE_XMLLINT` is set, as continuous integration sets it.

use std::path::{Path, PathBuf};
use std::process::Command;

use super::*;

fn head(attributes: &str) -> String {
    format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/shapes\" version=\"0.1.0\" license=\"CC0-1.0\"{attributes}>\n"
    )
}

const BOX: &str = "  <asset id=\"box\" file=\"box.svg\" title=\"Box\" tags=\"box container\" sha256=\"6ba954936506949153495c299cab269ae7536df5b29dd2bbbd19f5df2ab637ee\"/>\n";

fn manifest(entries: &str) -> String {
    format!("{}{entries}</manifest>\n", head(""))
}

/// A manifest with every element and every attribute, in each kind.
fn full() -> Vec<String> {
    vec![
        format!(
            "{}  <!-- A mark of a product. -->\n  <asset id=\"kafka\" file=\"kafka.svg\" title=\"Apache Kafka &amp; friends\" tags=\"kafka apache\" sha256=\"{}\" license=\"Apache-2.0\" source=\"https://apache.org/logos\" author=\"The ASF\" attribution=\"By the ASF\">\n    <mark owner=\"The Apache Software Foundation\" color=\"#231F20\" guidelines=\"https://www.apache.org/foundation/marks\"/>\n  </asset>\n</manifest>\n",
            head(""),
            "a".repeat(64)
        ),
        format!(
            "{}{BOX}</manifest>\n",
            head(
                " xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" xsi:schemaLocation=\"https://github.com/ortisun/lonely-chart/asset-manifest/1.0 asset-manifest-1.0.xsd\""
            )
        ),
        format!(
            "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/badges\" version=\"0.1.0\" license=\"CC0-1.0\">\n  <badge id=\"postgresql\" title=\"PostgreSQL\" color=\"#4169E1\" tags=\"postgres\"/>\n  <badge id=\"aws\" title=\"AWS\"/>\n</manifest>\n"
        ),
        format!(
            "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/logos\" version=\"0.1.0\" license=\"LicenseRef-Trademark\">\n  <logo id=\"go\" file=\"go.svg\" title=\"Go\" tags=\"logo\" sha256=\"{}\" license=\"CC-BY-SA-4.0\" source=\"https://go.dev\" attribution=\"The logo of Go\" owner=\"Google\" color=\"#00ADD8\" guidelines=\"https://go.dev/brand\"/>\n</manifest>\n",
            "b".repeat(64)
        ),
        format!(
            "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/empty\" version=\"1.20.3\" license=\"MIT\"/>\n"
        ),
    ]
}

/// Manifests that break a rule the XSD says, each with a part of the reader's message.
#[allow(clippy::too_many_lines)]
fn refused() -> Vec<(&'static str, String, &'static str)> {
    let sum = "6ba954936506949153495c299cab269ae7536df5b29dd2bbbd19f5df2ab637ee";
    let asset = |attributes: &str| manifest(&format!("  <asset {attributes}/>\n"));
    let good = format!("file=\"box.svg\" title=\"Box\" tags=\"box\" sha256=\"{sum}\"");
    vec![
        (
            "an unknown attribute",
            asset(&format!("id=\"box\" {good} colour=\"red\"")),
            "`colour`",
        ),
        ("no id", asset(&good), "has no `id`"),
        (
            "no title",
            asset(&format!(
                "id=\"box\" file=\"box.svg\" tags=\"box\" sha256=\"{sum}\""
            )),
            "has no `title`",
        ),
        (
            "no tags",
            asset(&format!(
                "id=\"box\" file=\"box.svg\" title=\"Box\" sha256=\"{sum}\""
            )),
            "has no `tags`",
        ),
        (
            "empty tags",
            asset(&format!(
                "id=\"box\" file=\"box.svg\" title=\"Box\" tags=\" \" sha256=\"{sum}\""
            )),
            "`tags`",
        ),
        (
            "a tag in capitals",
            asset(&format!(
                "id=\"box\" file=\"box.svg\" title=\"Box\" tags=\"Box\" sha256=\"{sum}\""
            )),
            "`tags`",
        ),
        (
            "an id in capitals",
            asset(&format!("id=\"Box\" {good}")),
            "`id`",
        ),
        (
            "an id that ends with -",
            asset(&format!("id=\"box-\" {good}")),
            "`id`",
        ),
        (
            "an empty title",
            asset(&format!(
                "id=\"box\" file=\"box.svg\" title=\" \" tags=\"box\" sha256=\"{sum}\""
            )),
            "`title`",
        ),
        (
            "a file in another folder",
            asset(&format!(
                "id=\"box\" file=\"../box.svg\" title=\"Box\" tags=\"box\" sha256=\"{sum}\""
            )),
            "`file`",
        ),
        (
            "a file that is not SVG",
            asset(&format!(
                "id=\"box\" file=\"box.png\" title=\"Box\" tags=\"box\" sha256=\"{sum}\""
            )),
            "`file`",
        ),
        (
            "a hidden file",
            asset(&format!(
                "id=\"box\" file=\".box.svg\" title=\"Box\" tags=\"box\" sha256=\"{sum}\""
            )),
            "`file`",
        ),
        (
            "a sum in capitals",
            asset(&format!(
                "id=\"box\" file=\"box.svg\" title=\"Box\" tags=\"box\" sha256=\"{}\"",
                sum.to_uppercase()
            )),
            "`sha256`",
        ),
        (
            "a license not allowed",
            asset(&format!("id=\"box\" {good} license=\"CC-BY-SA-4.0\"")),
            "`license`",
        ),
        (
            "a source that is empty",
            asset(&format!("id=\"box\" {good} source=\"\"")),
            "`source`",
        ),
        (
            "two entries with one id",
            manifest(&format!("{BOX}{BOX}")),
            "the id `box`",
        ),
        (
            "two entries with one file",
            manifest(&format!("{BOX}  <asset id=\"cube\" {good}/>\n")),
            "the file `box.svg`",
        ),
        (
            "a mark without its owner",
            manifest(&format!(
                "  <asset id=\"box\" {good}>\n    <mark color=\"#231F20\"/>\n  </asset>\n"
            )),
            "has no `owner`",
        ),
        (
            "a color in lowercase",
            manifest(&format!(
                "  <asset id=\"box\" {good}>\n    <mark owner=\"Someone\" color=\"#231f20\"/>\n  </asset>\n"
            )),
            "`color`",
        ),
        (
            "guidelines that are not https",
            manifest(&format!(
                "  <asset id=\"box\" {good}>\n    <mark owner=\"Someone\" color=\"#231F20\" guidelines=\"http://x.org\"/>\n  </asset>\n"
            )),
            "`guidelines`",
        ),
        (
            "two marks",
            manifest(&format!(
                "  <asset id=\"box\" {good}>\n    <mark owner=\"A\" color=\"#231F20\"/>\n    <mark owner=\"B\" color=\"#231F20\"/>\n  </asset>\n"
            )),
            "one `<mark>`",
        ),
        (
            "a mark on a badge",
            manifest(
                "  <badge id=\"aws\" title=\"AWS\">\n    <mark owner=\"A\" color=\"#231F20\"/>\n  </badge>\n",
            ),
            "`<mark>`",
        ),
        (
            "a badge with a file",
            manifest("  <badge id=\"aws\" title=\"AWS\" file=\"aws.svg\"/>\n"),
            "`file`",
        ),
        (
            "a name too long for a badge",
            manifest(&format!(
                "  <badge id=\"aws\" title=\"{}\"/>\n",
                "A".repeat(41)
            )),
            "`title`",
        ),
        (
            "a logo without its color",
            manifest(&format!(
                "  <logo id=\"go\" {good} source=\"https://go.dev\"/>\n"
            )),
            "has no `color`",
        ),
        (
            "a logo with an author",
            manifest(&format!(
                "  <logo id=\"go\" {good} source=\"https://go.dev\" color=\"#00ADD8\" author=\"Someone\"/>\n"
            )),
            "`author`",
        ),
        (
            "a logo with a license that is not SPDX",
            manifest(&format!(
                "  <logo id=\"go\" {good} source=\"https://go.dev\" color=\"#00ADD8\" license=\"see the site\"/>\n"
            )),
            "`license`",
        ),
        (
            "two kinds of entry",
            manifest(&format!("{BOX}  <badge id=\"aws\" title=\"AWS\"/>\n")),
            "of another kind",
        ),
        (
            "an unknown element",
            manifest("  <icon id=\"box\"/>\n"),
            "`<icon>`",
        ),
        (
            "text in an entry",
            manifest(&format!("  <asset id=\"box\" {good}>A box</asset>\n")),
            "the text `A box`",
        ),
        (
            "text in the manifest",
            manifest("  boxes\n"),
            "the text `boxes`",
        ),
        (
            "no namespace",
            "<manifest set=\"lonely-chart/shapes\" version=\"0.1.0\" license=\"CC0-1.0\"/>\n"
                .to_owned(),
            "no namespace",
        ),
        (
            "the namespace of LCL",
            format!(
                "<manifest xmlns=\"{}\" set=\"lonely-chart/shapes\" version=\"0.1.0\" license=\"CC0-1.0\"/>\n",
                crate::xml::NAMESPACE
            ),
            "the namespace `https://github.com/ortisun/lonely-chart/lcl/1.0`",
        ),
        (
            "another root",
            format!(
                "<set xmlns=\"{NAMESPACE}\" set=\"lonely-chart/shapes\" version=\"0.1.0\" license=\"CC0-1.0\"/>\n"
            ),
            "`<set>`",
        ),
        (
            "no version",
            format!(
                "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/shapes\" license=\"CC0-1.0\"/>\n"
            ),
            "has no `version`",
        ),
        (
            "a version that is not semantic",
            format!(
                "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/shapes\" version=\"1.0\" license=\"CC0-1.0\"/>\n"
            ),
            "`version`",
        ),
        (
            "a set of another owner",
            format!(
                "<manifest xmlns=\"{NAMESPACE}\" set=\"acme/shapes\" version=\"0.1.0\" license=\"CC0-1.0\"/>\n"
            ),
            "`set`",
        ),
        (
            "a set license not allowed",
            format!(
                "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/shapes\" version=\"0.1.0\" license=\"GPL-3.0-only\"/>\n"
            ),
            "`license`",
        ),
        (
            "a document type",
            format!(
                "<!DOCTYPE manifest [<!ENTITY a \"aaaa\">]>\n<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/shapes\" version=\"0.1.0\" license=\"CC0-1.0\"/>\n"
            ),
            "document type",
        ),
        (
            "a text that is not well-formed",
            format!("{}{BOX}", head("")),
            "not closed",
        ),
    ]
}

/// True when `xmllint` runs here; without it the agreement with the XSD is not checked, except
/// where `LCL_REQUIRE_XMLLINT` asks for it.
fn xmllint() -> bool {
    let found = Command::new("xmllint")
        .arg("--version")
        .output()
        .is_ok_and(|output| output.status.success());
    assert!(
        found || std::env::var_os("LCL_REQUIRE_XMLLINT").is_none(),
        "LCL_REQUIRE_XMLLINT is set and xmllint is not installed: install libxml2-utils"
    );
    found
}

/// What `xmllint` says of `text` against the XSD this module writes. Each call writes the XSD
/// into a folder of its own: the tests run on several threads, and an XSD written again over
/// one that `xmllint` is reading leaves it a file cut short.
fn xsd_accepts(text: &str, label: &str) -> Result<(), String> {
    static CALLS: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
    let call = CALLS.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let folder: PathBuf =
        std::env::temp_dir().join(format!("lcl-manifest-{}-{call}", std::process::id()));
    std::fs::create_dir_all(&folder).unwrap();
    let schema = folder.join(SCHEMA_FILE);
    std::fs::write(&schema, xsd()).unwrap();
    let file = folder.join(format!("{}.xml", label.replace([' ', '/'], "-")));
    std::fs::write(&file, text).unwrap();
    let output = Command::new("xmllint")
        .args(["--noout", "--nonet", "--schema"])
        .arg(&schema)
        .arg(&file)
        .output()
        .expect("xmllint runs");
    let _ = std::fs::remove_dir_all(&folder);
    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).into_owned())
    }
}

#[test]
fn a_manifest_with_every_element_and_attribute_is_read_and_valid() {
    let lint = xmllint();
    for (index, text) in full().iter().enumerate() {
        if let Err(reason) = read(text) {
            panic!("manifest {index} is refused: {reason}\n{text}");
        }
        if lint {
            xsd_accepts(text, &format!("full-{index}")).unwrap_or_else(|message| {
                panic!("the XSD refuses manifest {index}: {message}\n{text}")
            });
        }
    }
    let kafka = read(&full()[0]).unwrap();
    assert_eq!(kafka.kind, Kind::Drawings);
    let entry = &kafka.entries[0];
    assert_eq!(entry.title, "Apache Kafka & friends");
    assert_eq!(entry.tags, ["kafka", "apache"]);
    assert_eq!(entry.license.as_deref(), Some("Apache-2.0"));
    let mark = entry.mark.as_ref().expect("a mark");
    assert_eq!(
        mark.owner.as_deref(),
        Some("The Apache Software Foundation")
    );
    assert_eq!(mark.color, "#231F20");
    let badges = read(&full()[2]).unwrap();
    assert_eq!(badges.kind, Kind::Badges);
    assert_eq!(badges.entries[0].color.as_deref(), Some("#4169E1"));
    assert_eq!(badges.entries[1].color, None);
    let logos = read(&full()[3]).unwrap();
    assert_eq!(logos.kind, Kind::Logos);
    assert_eq!(logos.license, "LicenseRef-Trademark");
    let go = logos.entries[0].mark.as_ref().expect("a logo is a mark");
    assert_eq!(go.color, "#00ADD8");
    assert_eq!(go.guidelines.as_deref(), Some("https://go.dev/brand"));
}

#[test]
fn the_reader_and_the_xsd_refuse_the_same_manifests() {
    let lint = xmllint();
    let mut failures = String::new();
    for (label, text, said) in refused() {
        match read(&text) {
            Ok(_) => {
                let _ = writeln!(failures, "{label}: the reader accepts it");
            }
            Err(reason) if !reason.contains(said) => {
                let _ = writeln!(
                    failures,
                    "{label}: the reader says `{reason}`, not `{said}`"
                );
            }
            Err(_) => {}
        }
        // A validator reads a document type before the XSD, which cannot refuse it: the
        // reader refuses it alone, as the reader of a document of LCL does (`LCL-P019`).
        if lint && label != "a document type" && xsd_accepts(&text, label).is_ok() {
            let _ = writeln!(failures, "{label}: the XSD accepts it");
        }
    }
    assert!(failures.is_empty(), "{failures}");
}

#[test]
fn the_compiled_form_without_the_keys_only_make_assets_reads_is_read() {
    let text = manifest(
        "  <logo id=\"go\" file=\"go.svg\" title=\"Go\" tags=\"logo\" color=\"#00ADD8\"/>\n",
    );
    let read = read(&text).expect("sha256 and source may be left out");
    assert_eq!(read.entries[0].file.as_deref(), Some("go.svg"));
}

#[test]
fn a_set_reads_the_same_in_both_spellings() {
    let yaml = "set: lonely-chart/messaging\nversion: 0.1.0\nlicense: CC0-1.0\nassets:\n  - id: kafka\n    file: kafka.svg\n    title: Apache Kafka\n    tags: [kafka, apache]\n    sha256: aaaa\n    license: Apache-2.0\n    trademark: true\n    owner: The ASF\n    color: \"#231F20\"\n    guidelines: https://www.apache.org/foundation/marks\n  - id: queue\n    file: queue.svg\n    title: Queue\n    tags: [queue]\n";
    let xml = format!(
        "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/messaging\" version=\"0.1.0\" license=\"CC0-1.0\">\n  <asset id=\"kafka\" file=\"kafka.svg\" title=\"Apache Kafka\" tags=\"kafka apache\" license=\"Apache-2.0\">\n    <mark owner=\"The ASF\" color=\"#231F20\" guidelines=\"https://www.apache.org/foundation/marks\"/>\n  </asset>\n  <asset id=\"queue\" file=\"queue.svg\" title=\"Queue\" tags=\"queue\"/>\n</manifest>\n"
    );
    assert_eq!(
        format!("{:?}", read(yaml).unwrap()),
        format!("{:?}", read(&xml).unwrap())
    );
    let badges_yaml = "set: lonely-chart/badges\nversion: 0.1.0\nlicense: CC0-1.0\nkind: badges\nassets:\n  - {id: \"aws\", title: \"AWS\", tags: [cloud]}\n  - {id: \"go\", title: \"Go\", color: \"#00ADD8\"}\n";
    let badges_xml = format!(
        "<manifest xmlns=\"{NAMESPACE}\" set=\"lonely-chart/badges\" version=\"0.1.0\" license=\"CC0-1.0\">\n  <badge id=\"aws\" title=\"AWS\" tags=\"cloud\"/>\n  <badge id=\"go\" title=\"Go\" color=\"#00ADD8\"/>\n</manifest>\n"
    );
    assert_eq!(
        format!("{:?}", read(badges_yaml).unwrap()),
        format!("{:?}", read(&badges_xml).unwrap())
    );
}

#[test]
fn the_licenses_are_those_of_content_and_of_deny_toml() {
    let deny =
        std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("../../deny.toml"))
            .unwrap();
    let list = deny
        .split("[licenses]")
        .nth(1)
        .and_then(|rest| rest.split("allow = [").nth(1))
        .and_then(|rest| rest.split(']').next())
        .expect("deny.toml lists the licenses it allows");
    let mut expected: Vec<&str> = list
        .split(',')
        .map(|item| item.trim().trim_matches('"'))
        .filter(|item| !item.is_empty())
        .chain(["CC0-1.0", "CC-BY-4.0"])
        .collect();
    expected.sort_unstable();
    expected.dedup();
    let mut written = LICENSES.to_vec();
    written.sort_unstable();
    assert_eq!(
        written, expected,
        "LICENSES in crates/lcl/src/assets/manifest.rs is the content licenses and the list of deny.toml"
    );
}

#[test]
fn every_form_says_what_its_simple_type_says() {
    let cases: &[(Form, &[&str], &[&str])] = &[
        (
            Form::SetName,
            &["lonely-chart/icons", "lonely-chart/a1-b2"],
            &[
                "icons",
                "lonely-chart/",
                "lonely-chart/Icons",
                "lonely-chart/a--b",
            ],
        ),
        (
            Form::Version,
            &["0.1.0", "10.20.30"],
            &["1.0", "0.1.0-beta", "a.b.c", "0..1"],
        ),
        (
            Form::Identifier,
            &["a", "a-b", "a1-2b"],
            &["", "1a", "a-", "-a", "a_b", "A"],
        ),
        (Form::Tags, &["a", "a b", "1-a  b2"], &["", " ", "A", "a_b"]),
        (
            Form::File,
            &["a.svg", "item-1.svg"],
            &[".svg", ".a.svg", "a/b.svg", "a.png", "a\\b.svg"],
        ),
        (Form::Text, &["A", " a "], &["", "  ", "a\nb"]),
        (
            Form::Sha256,
            &[&"0123456789abcdef".repeat(4)],
            &["abc", &"A".repeat(64)],
        ),
        (
            Form::Https,
            &["https://a.org/x"],
            &["https://", "http://a.org", "https://a b"],
        ),
        (Form::Color, &["#00ADD8"], &["#00add8", "00ADD8", "#00ADD"]),
        (
            Form::Spdx,
            &["CC-BY-SA-4.0", "GPL-3.0-or-later", "LicenseRef-Trademark"],
            &["", "see site"],
        ),
    ];
    for (form, good, bad) in cases {
        for value in *good {
            assert!(form.accepts(value), "{form:?} refuses `{value}`");
        }
        for value in *bad {
            assert!(!form.accepts(value), "{form:?} accepts `{value}`");
        }
    }
}
