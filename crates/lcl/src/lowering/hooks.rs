//! The hooks of a view in the plan (design 30, decisions 11, 14 and 15): the region each one
//! hangs on, worked out from the places of the appearances it names, and for a hook that
//! opens a view beside the drawing, where that callout stands.
//!
//! A region is the smallest rectangle that holds every part the hook names: the parts that
//! carry its tag, the part it names, or the appearance it is `on`. A callout keeps the
//! proportions of the view it shows, takes at most half the width and two thirds of the
//! height of the view it opens from, and stands [`GAP`] from the region, to its right, below
//! it, to its left or above it, the first that fits inside the view; when none fits, it
//! stands to the right of the view, and the camera reaches out to it.

use super::{
    Appearance, DEFAULT_SIZE, Hook, HookKind, PropertyValue, Relation, View, pair, property,
};
use crate::syntax::Node;

/// The room between a region and its callout, in scene units.
pub const GAP: i64 = 40;

/// The size of a view that writes none, in scene units.
const VIEW: [i64; 2] = [1920, 1080];

/// A rectangle: its left, its top, its width and its height.
type Rect = [i64; 4];

/// The size of a view in scene units: the size its diagram needs, the `size` it writes, or
/// 1920 by 1080.
#[must_use]
pub(super) fn size_of(view: &View) -> [i64; 2] {
    view.size
        .or_else(|| {
            view.properties
                .iter()
                .find(|(key, _)| key == "size")
                .and_then(|(_, value)| pair(Some(value)))
        })
        .unwrap_or(VIEW)
}

/// The hooks of a lowered view, each with its region and no callout yet. A hook whose parts
/// have no place, which the checks before lowering have reported, is left out.
pub(super) fn of_view(node: &Node, view: &View, relations: &[Relation]) -> Vec<Hook> {
    super::list(node, "hooks")
        .iter()
        .filter_map(|hook| {
            let id = crate::resolution::hooks::name_of(hook)?.to_owned();
            let (kind, target) = match (
                super::text(hook, "image"),
                super::text(hook, "view"),
                super::text(hook, "dive"),
            ) {
                (Some(target), None, None) => (HookKind::Image, target),
                (None, Some(target), None) => (HookKind::View, target),
                (None, None, Some(target)) => (HookKind::Dive, target),
                _ => return None,
            };
            let named: Vec<&Appearance> = if let Some(tag) = super::text(hook, "tag") {
                view.appearances
                    .iter()
                    .filter(|appearance| {
                        appearance
                            .part
                            .as_ref()
                            .is_some_and(|part| part.tags.iter().any(|t| t == tag))
                    })
                    .collect()
            } else if let Some(address) = super::text(hook, "part") {
                view.appearances
                    .iter()
                    .filter(|appearance| {
                        appearance
                            .part
                            .as_ref()
                            .is_some_and(|part| part.address == address)
                    })
                    .collect()
            } else {
                let on = super::text(hook, "on")?;
                view.appearances
                    .iter()
                    .filter(|appearance| appearance.name == on)
                    .collect()
            };
            let region = named
                .iter()
                .filter_map(|appearance| bounds(view, appearance, relations, 0))
                .reduce(union)?;
            Some(Hook {
                id,
                kind,
                target: target.to_owned(),
                region,
                caption: super::text(hook, "caption").map(str::to_owned),
                callout: None,
            })
        })
        .collect()
}

/// The hook of a drill-down (design 30, decision 12): the collapsed subprocess at `part`
/// of `view` dives into `target`. It is named by the subprocess's address and hangs on its
/// box; `None` when the view does not draw it.
pub(super) fn drill(view: &View, part: &str, target: &str) -> Option<Hook> {
    let region = view
        .appearances
        .iter()
        .filter(|appearance| {
            appearance
                .part
                .as_ref()
                .is_some_and(|drawn| drawn.address == part)
        })
        .filter_map(|appearance| bounds(view, appearance, &[], 0))
        .reduce(union)?;
    Some(Hook {
        id: part.to_owned(),
        kind: HookKind::Dive,
        target: target.to_owned(),
        region,
        caption: None,
        callout: None,
    })
}

/// The proportions of an image whose bytes the package did not give, as a browser that
/// passes only a list of paths: the callout keeps the shape of a screen.
const UNKNOWN_IMAGE: [i64; 2] = [1920, 1080];

/// Place the callout of every hook that opens an image or a view beside the drawing, once
/// every view is lowered and so has its size.
pub(super) fn place_callouts(views: &mut [View], sources: &crate::mermaid::Sources) {
    let sizes: Vec<(String, [i64; 2])> = views
        .iter()
        .map(|view| (view.id.clone(), size_of(view)))
        .collect();
    for view in views.iter_mut() {
        let room = size_of(view);
        for hook in &mut view.hooks {
            let shown = match hook.kind {
                HookKind::Dive => continue,
                HookKind::Image => sources.image(&hook.target).map_or(UNKNOWN_IMAGE, |image| {
                    [i64::from(image.width), i64::from(image.height)]
                }),
                HookKind::View => {
                    let Some((_, shown)) = sizes.iter().find(|(id, _)| *id == hook.target) else {
                        continue;
                    };
                    *shown
                }
            };
            hook.callout = Some(callout(hook.region, shown, room));
        }
    }
}

/// Where the callout of a region stands, showing a view of size `shown` from a view of size
/// `room`.
///
/// A region at the left of a view of 1920 by 1080 gets its callout to its right, half the
/// width of the view, at the proportions of the view it shows: the region `[100, 400, 200,
/// 100]` gets the callout `[340, 180, 960, 540]`.
#[must_use]
pub(super) fn callout(region: Rect, shown: [i64; 2], room: [i64; 2]) -> Rect {
    let [x, y, w, h] = region;
    let fits = |rect: Rect| {
        rect[0] >= 0 && rect[1] >= 0 && rect[0] + rect[2] <= room[0] && rect[1] + rect[3] <= room[1]
    };
    let largest = fitted(shown, room[0] / 2, room[1] * 2 / 3);
    // At its largest first, then smaller, down to the size below which it is not read.
    for width in [largest[0], largest[0] * 3 / 4, room[0] * 3 / 10] {
        let [cw, ch] = fitted(shown, width.min(largest[0]), largest[1]);
        let middle_y = (y + h / 2 - ch / 2).clamp(0, (room[1] - ch).max(0));
        let middle_x = (x + w / 2 - cw / 2).clamp(0, (room[0] - cw).max(0));
        let candidates = [
            [x + w + GAP, middle_y, cw, ch],
            [middle_x, y + h + GAP, cw, ch],
            [x - GAP - cw, middle_y, cw, ch],
            [middle_x, y - GAP - ch, cw, ch],
        ];
        if let Some(found) = candidates.into_iter().find(|rect| fits(*rect)) {
            return found;
        }
    }
    let [cw, ch] = largest;
    [
        room[0].max(x + w) + GAP,
        (y + h / 2 - ch / 2).clamp(0, (room[1] - ch).max(0)),
        cw,
        ch,
    ]
}

/// The largest size of the proportions of `shown` within `width` by `height`.
fn fitted(shown: [i64; 2], width: i64, height: i64) -> [i64; 2] {
    let [sw, sh] = [shown[0].max(1), shown[1].max(1)];
    // Integer arithmetic keeps the plan the same on every machine.
    if width * sh <= height * sw {
        [width, width * sh / sw]
    } else {
        [height * sw / sh, height]
    }
}

/// The smallest rectangle that holds both.
fn union(a: Rect, b: Rect) -> Rect {
    let left = a[0].min(b[0]);
    let top = a[1].min(b[1]);
    let right = (a[0] + a[2]).max(b[0] + b[2]);
    let bottom = (a[1] + a[3]).max(b[1] + b[3]);
    [left, top, right - left, bottom - top]
}

/// The rectangle an appearance covers in its view, with the label a drawing puts beside it.
/// `depth` stops a group that holds itself.
fn bounds(
    view: &View,
    appearance: &Appearance,
    relations: &[Relation],
    depth: usize,
) -> Option<Rect> {
    let label = appearance
        .part
        .as_ref()
        .and_then(|part| part.label.as_ref())
        .map(|label| [label.at[0], label.at[1], label.size[0], label.size[1]]);
    let own = if let Some(placed) = &appearance.placed {
        Some([placed.at[0], placed.at[1], placed.size[0], placed.size[1]])
    } else if let Some(route) = appearance.route.as_ref().filter(|route| !route.is_empty()) {
        let xs = route.iter().map(|point| point[0]);
        let ys = route.iter().map(|point| point[1]);
        let (left, right) = (xs.clone().min()?, xs.max()?);
        let (top, bottom) = (ys.clone().min()?, ys.max()?);
        Some([left, top, (right - left).max(1), (bottom - top).max(1)])
    } else if let Some(region) = numbers(property(appearance, "region")) {
        Some(region)
    } else if let Some(at) = pair(property(appearance, "at")) {
        let size = pair(property(appearance, "size")).unwrap_or(DEFAULT_SIZE);
        Some([at[0], at[1], size[0], size[1]])
    } else if depth < 8
        && let Some(members) = &appearance.members
    {
        members
            .iter()
            .filter_map(|member| view.appearances.iter().find(|a| a.name == *member))
            .filter_map(|member| bounds(view, member, relations, depth + 1))
            .reduce(union)
    } else if let Some(relation) = &appearance.relation {
        // A connector of a canvas is drawn between its two boxes.
        let relation = relations.iter().find(|r| r.id == *relation)?;
        [&relation.from, &relation.to]
            .iter()
            .filter_map(|end| {
                view.appearances
                    .iter()
                    .find(|a| a.entity.as_ref() == Some(end) && a.relation.is_none())
            })
            .filter_map(|end| bounds(view, end, relations, depth + 1))
            .reduce(union)
    } else {
        None
    };
    match (own, label) {
        (Some(own), Some(label)) => Some(union(own, label)),
        (own, label) => own.or(label),
    }
}

/// The four numbers of a region, `x, y, width, height`.
fn numbers(value: Option<&PropertyValue>) -> Option<Rect> {
    let PropertyValue::List(items) = value? else {
        return None;
    };
    let mut found = [0_i64; 4];
    if items.len() != 4 {
        return None;
    }
    for (slot, item) in found.iter_mut().zip(items) {
        // A place of a document is far below the range of an i64.
        #[allow(clippy::cast_possible_truncation)]
        let PropertyValue::Number(number) = item else {
            return None;
        };
        if !number.is_finite() {
            return None;
        }
        #[allow(clippy::cast_possible_truncation)]
        {
            *slot = number.round() as i64;
        }
    }
    Some(found)
}

#[cfg(test)]
mod tests {
    use super::{GAP, callout, fitted, union};

    #[test]
    fn a_callout_stands_to_the_right_of_a_region_when_it_fits() {
        assert_eq!(
            callout([100, 400, 200, 100], [1920, 1080], [1920, 1080]),
            [340, 180, 960, 540]
        );
    }

    #[test]
    fn a_callout_goes_below_then_left_then_above() {
        // A region at the right edge: no room to its right, room below.
        let below = callout([1600, 100, 200, 100], [1920, 1080], [1920, 1080]);
        assert_eq!(below[1], 100 + 100 + GAP);
        // A region at the bottom right: room only to its left.
        let left = callout([1400, 800, 400, 200], [1920, 1080], [1920, 1080]);
        assert_eq!(left[0] + left[2], 1400 - GAP);
    }

    #[test]
    fn a_callout_that_fits_nowhere_stands_right_of_the_view() {
        let outside = callout([0, 0, 1920, 1080], [1920, 1080], [1920, 1080]);
        assert_eq!(outside[0], 1920 + GAP);
        assert_eq!([outside[2], outside[3]], [960, 540]);
    }

    #[test]
    fn a_callout_keeps_the_proportions_of_the_view_it_shows() {
        // A tall view, 1000 by 2000, at most two thirds of the height: 720 high, 360 wide.
        assert_eq!(fitted([1000, 2000], 960, 720), [360, 720]);
        assert_eq!(union([0, 0, 10, 10], [20, 5, 10, 10]), [0, 0, 30, 15]);
    }
}
