//! The command `discover`: a repository read into a document whose claims cite their
//! evidence (design 26, Build step 3).

use std::path::Path;
use std::process::ExitCode;

use lcl_discover::{Limits, Options, Refusal};

use crate::UNUSABLE_INPUT;

/// Read the repository in `folder` and write its document to `out`, making its folder when
/// missing, or to `<repository>.lcl` in the current folder. An existing file is never
/// overwritten.
pub fn discover(folder: &Path, out: Option<&Path>, options: &Options) -> ExitCode {
    let found = match lcl_discover::discover(folder, options, &Limits::default()) {
        Ok(found) => found,
        Err(refusal) => {
            let unusable = matches!(
                refusal,
                Refusal::Unreadable(_) | Refusal::Option(_) | Refusal::NoRevision
            );
            if unusable {
                eprintln!("error: {refusal}");
                return ExitCode::from(UNUSABLE_INPUT);
            }
            println!("error: {refusal}");
            if let Refusal::Invalid(diagnostics, document) = &refusal {
                let index = lcl::LineIndex::new(document);
                for diagnostic in diagnostics {
                    print!(
                        "{}",
                        crate::report::render(
                            Path::new("<discovered>"),
                            document,
                            &index,
                            diagnostic
                        )
                    );
                }
            }
            return ExitCode::FAILURE;
        }
    };
    for skipped in &found.skipped {
        println!("note: `{}` skipped: {}.", skipped.path, skipped.why);
    }
    for path in &found.broken {
        println!(
            "note: `{path}` has a part the parser could not read; what it could read is kept."
        );
    }
    let target = out.map_or_else(
        || Path::new(&format!("{}.lcl", found.repository)).to_path_buf(),
        Path::to_path_buf,
    );
    if target.exists() {
        eprintln!(
            "error: `{}` exists, and discovery never overwrites a file. Remove it, or give another with `--out`.",
            target.display()
        );
        return ExitCode::from(UNUSABLE_INPUT);
    }
    // The folder of `--out` is made when missing, such as `generated` beside the author's
    // document, where a story reads its generated layer (decision record 34).
    let made = target
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty() && !parent.exists())
        .map_or(Ok(()), std::fs::create_dir_all);
    if let Err(error) = made.and_then(|()| std::fs::write(&target, &found.document)) {
        eprintln!("error: `{}` cannot be written: {error}.", target.display());
        return ExitCode::from(UNUSABLE_INPUT);
    }
    let short = &found.revision[..7];
    let untested = if found.uncited_tests == 0 {
        String::new()
    } else {
        format!(
            " {} tests call no exported function and are left out.",
            found.uncited_tests
        )
    };
    println!(
        "Read {} files of `{}` at {short}. Wrote `{}`: {} entities, {} relations and {} records of evidence, each `unverified` or `documented` until a person or a test checks it.{untested}",
        found.files,
        found.repository,
        target.display(),
        found.entities,
        found.relations,
        found.records,
    );
    ExitCode::SUCCESS
}
