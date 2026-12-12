//! The words a document may write for a color are the ones the renderer resolves: the list of
//! the compiler holds the keys of `libraries/themes/colors.json`, and each names a color
//! token of both themes.

use std::path::Path;

fn read(path: &str) -> serde_json::Value {
    let file = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../..")
        .join(path);
    serde_json::from_str(&std::fs::read_to_string(&file).expect("the file reads"))
        .expect("the file is JSON")
}

#[test]
fn the_color_words_of_the_compiler_are_the_ones_the_renderer_resolves() {
    let words = read("libraries/themes/colors.json");
    let words = words.as_object().expect("an object");
    let mut keys: Vec<&str> = words
        .keys()
        .map(String::as_str)
        .filter(|key| !key.starts_with('$'))
        .collect();
    let mut known = lcl::schema::THEME_COLORS.to_vec();
    keys.sort_unstable();
    known.sort_unstable();
    assert_eq!(keys, known);
    for theme in ["light", "dark"] {
        let tokens = read(&format!("libraries/themes/{theme}/tokens.json"));
        for (word, path) in words.iter().filter(|(key, _)| !key.starts_with('$')) {
            let mut token = &tokens["color"];
            for part in path.as_str().expect("a path").split('.') {
                token = &token[part];
            }
            assert!(
                token["$value"].is_string(),
                "`{word}` names `color.{path}`, which the {theme} theme does not have"
            );
        }
    }
}
