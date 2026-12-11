//! The `lonely-chart` command line.

use clap::Parser;

/// Explain complex things as stories over one model.
#[derive(Parser)]
#[command(
    name = "lonely-chart",
    version,
    about,
    arg_required_else_help = true,
    after_help = "No command is built yet. The first ones (validate, fmt, build, serve) \
                  arrive with milestone 1 of the roadmap, docs/project/roadmap.md."
)]
struct Cli {}

fn main() {
    Cli::parse();
}
