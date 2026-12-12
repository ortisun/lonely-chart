//! Automatic layout: the places of the boxes of a canvas view that the document does not
//! position (design 8).
//!
//! A layered layout after Sugiyama, Tagawa and Toda (1981), written for diagrams that explain
//! systems: each relation points the same way, down by default, so a cause sits above its
//! effect and a loop shows as one edge going back. The steps are those of design 8:
//!
//! 1.  **Parts.** The boxes that no relation links are laid out apart, part by part, side by
//!     side in the order of their first box.
//! 2.  **Cycles.** A depth-first search in the order written reverses each edge that goes back
//!     to a box still open, so the graph has no cycle. The edge keeps its arrowhead; only its
//!     layering is reversed.
//! 3.  **Layers.** Each box takes the layer after its deepest predecessor, and a box with no
//!     predecessor moves down next to its first successor, so edges stay short.
//! 4.  **Order.** An edge longer than one layer passes through one point a layer, and 24
//!     sweeps of the barycenter method order each layer by its neighbors, keeping the order
//!     with the fewest crossings.
//! 5.  **Coordinates.** Eight sweeps place each box under the mean of its neighbors as near as
//!     the order and the gaps allow, by isotonic regression.
//!
//! Every value is an integer and every tie falls to the order written, so the same view gives
//! the same places on every machine, natively and in WebAssembly.
//!
//! ```
//! use lcl::layout::{arrange, Direction};
//!
//! // A chain of three boxes of 200 by 80, from top to bottom.
//! let places = arrange(&[[200, 80], [200, 80], [200, 80]], &[(0, 1), (1, 2)], Direction::Down);
//! assert_eq!(places.at, vec![[0, 0], [0, 160], [0, 320]]);
//! assert_eq!(places.extent, [200, 400]);
//! ```

/// The gap between two boxes of one layer, in scene units.
pub const BOX_GAP: i64 = 40;
/// The gap between two layers, in scene units.
pub const LAYER_GAP: i64 = 80;
/// The gap between two parts that no relation links, in scene units.
pub const PART_GAP: i64 = 80;
/// The number of sweeps that order the layers.
pub const ORDER_SWEEPS: usize = 24;
/// The number of sweeps that place the boxes of each layer.
pub const PLACE_SWEEPS: usize = 8;
/// The most boxes a view lays out as a graph. Past it, the boxes are placed on a grid in the
/// order written, and lowering warns with `LCL-L004`.
pub const MOST_BOXES: usize = 500;

/// The way the relations of a laid-out view point.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Direction {
    /// From the top to the bottom, the default.
    Down,
    /// From the left to the right.
    Right,
    /// From the bottom to the top.
    Up,
    /// From the right to the left.
    Left,
}

impl Direction {
    /// The direction a document writes, such as `right`.
    ///
    /// ```
    /// use lcl::layout::Direction;
    /// assert_eq!(Direction::parse("right"), Some(Direction::Right));
    /// assert_eq!(Direction::parse("sideways"), None);
    /// ```
    #[must_use]
    pub fn parse(word: &str) -> Option<Self> {
        match word {
            "down" => Some(Self::Down),
            "right" => Some(Self::Right),
            "up" => Some(Self::Up),
            "left" => Some(Self::Left),
            _ => None,
        }
    }

    fn across(self) -> bool {
        matches!(self, Self::Right | Self::Left)
    }
}

/// The places [`arrange`] gives.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Places {
    /// The top-left corner of each box, in the order given, from the top-left corner of the
    /// drawing.
    pub at: Vec<[i64; 2]>,
    /// The width and the height of the drawing.
    pub extent: [i64; 2],
}

/// Lays out boxes of the given sizes, linked by the given edges from one box to another by
/// their index, so that every edge points in `direction`.
///
/// An edge from a box to itself, or to an index past the boxes, is left out.
///
/// ```
/// use lcl::layout::{arrange, Direction};
///
/// // One box above two: the two share the layer below, side by side, under their parent.
/// let places = arrange(&[[200, 80], [200, 80], [200, 80]], &[(0, 1), (0, 2)], Direction::Down);
/// assert_eq!(places.at, vec![[120, 0], [0, 160], [240, 160]]);
///
/// // The same to the right: the layers become columns.
/// let places = arrange(&[[200, 80], [200, 80], [200, 80]], &[(0, 1), (0, 2)], Direction::Right);
/// assert_eq!(places.at, vec![[0, 60], [280, 0], [280, 120]]);
/// ```
#[must_use]
pub fn arrange(sizes: &[[i64; 2]], edges: &[(usize, usize)], direction: Direction) -> Places {
    let n = sizes.len();
    let edges: Vec<(usize, usize)> = edges
        .iter()
        .copied()
        .filter(|&(from, to)| from != to && from < n && to < n)
        .collect();
    if n > MOST_BOXES {
        return grid(sizes);
    }
    // Sizes across the flow (`along`, the width when the flow goes down) and along it (`depth`).
    let flowed: Vec<[i64; 2]> = sizes
        .iter()
        .map(|&[w, h]| if direction.across() { [h, w] } else { [w, h] })
        .collect();
    let mut at = vec![[0, 0]; n];
    let mut along_end = 0;
    let mut depth_end = 0;
    for part in parts(n, &edges) {
        let local: Vec<usize> = {
            let mut index = vec![usize::MAX; n];
            for (i, &v) in part.iter().enumerate() {
                index[v] = i;
            }
            index
        };
        let part_edges: Vec<(usize, usize)> = edges
            .iter()
            .filter(|&&(from, _)| local[from] != usize::MAX)
            .map(|&(from, to)| (local[from], local[to]))
            .collect();
        let part_sizes: Vec<[i64; 2]> = part.iter().map(|&v| flowed[v]).collect();
        let (places, [along, depth]) = layered(&part_sizes, &part_edges);
        let start = if along_end == 0 {
            0
        } else {
            along_end + PART_GAP
        };
        for (i, &v) in part.iter().enumerate() {
            at[v] = [start + places[i][0], places[i][1]];
        }
        along_end = start + along;
        depth_end = depth_end.max(depth);
    }
    // From the flow's axes to the page's.
    let at = at
        .iter()
        .zip(&flowed)
        .map(|(&[a, d], &[_, depth])| match direction {
            Direction::Down => [a, d],
            Direction::Up => [a, depth_end - d - depth],
            Direction::Right => [d, a],
            Direction::Left => [depth_end - d - depth, a],
        })
        .collect();
    let extent = if direction.across() {
        [depth_end, along_end]
    } else {
        [along_end, depth_end]
    };
    Places { at, extent }
}

/// Boxes on a grid in the order written, for a view past [`MOST_BOXES`].
fn grid(sizes: &[[i64; 2]]) -> Places {
    let columns = sizes.len().isqrt() + usize::from(sizes.len().isqrt().pow(2) < sizes.len());
    let cell_w = sizes.iter().map(|s| s[0]).max().unwrap_or(0) + BOX_GAP;
    let cell_h = sizes.iter().map(|s| s[1]).max().unwrap_or(0) + BOX_GAP;
    let rows = sizes.len().div_ceil(columns);
    let at = (0..sizes.len())
        .map(|i| [count(i % columns) * cell_w, count(i / columns) * cell_h])
        .collect();
    Places {
        at,
        extent: [
            count(columns) * cell_w - BOX_GAP,
            count(rows) * cell_h - BOX_GAP,
        ],
    }
}

/// A count as a coordinate. Counts here are bounded by [`MOST_BOXES`] and by the edges of
/// one document, far below `i64::MAX`.
fn count(value: usize) -> i64 {
    i64::try_from(value).unwrap_or(i64::MAX)
}

/// The boxes of each part that the edges link, each part in the order written, the parts in
/// the order of their first box.
fn parts(n: usize, edges: &[(usize, usize)]) -> Vec<Vec<usize>> {
    fn find(root: &mut [usize], mut v: usize) -> usize {
        while root[v] != v {
            root[v] = root[root[v]];
            v = root[v];
        }
        v
    }
    let mut root: Vec<usize> = (0..n).collect();
    for &(a, b) in edges {
        let (ra, rb) = (find(&mut root, a), find(&mut root, b));
        // The smaller index stays the root, so a part is named by its first box.
        if ra != rb {
            root[ra.max(rb)] = ra.min(rb);
        }
    }
    let mut found: Vec<Vec<usize>> = Vec::new();
    let mut slot = vec![usize::MAX; n];
    for v in 0..n {
        let r = find(&mut root, v);
        if slot[r] == usize::MAX {
            slot[r] = found.len();
            found.push(Vec::new());
        }
        found[slot[r]].push(v);
    }
    found
}

/// The layered layout of one part: the places of its boxes on the flow's axes, and its
/// extent.
fn layered(sizes: &[[i64; 2]], edges: &[(usize, usize)]) -> (Vec<[i64; 2]>, [i64; 2]) {
    let n = sizes.len();
    let edges = acyclic(n, edges);
    let layer = layers(n, &edges);
    let depth_of_layers = layer.iter().copied().max().map_or(0, |deepest| deepest + 1);

    // The nodes of the layered graph: the boxes, then one point a layer for each long edge.
    let mut node_layer = layer.clone();
    let mut node_along: Vec<i64> = sizes.iter().map(|s| s[0]).collect();
    // The key of the first order: a box by its index, a point after the box its edge leaves.
    let mut first_key: Vec<(usize, usize)> = (0..n).map(|v| (v, 0)).collect();
    let mut down: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut up: Vec<Vec<usize>> = vec![Vec::new(); n];
    for (e, &(from, to)) in edges.iter().enumerate() {
        let mut last = from;
        for l in layer[from] + 1..layer[to] {
            let point = node_layer.len();
            node_layer.push(l);
            node_along.push(0);
            first_key.push((from, e + 1));
            down.push(Vec::new());
            up.push(Vec::new());
            down[last].push(point);
            up[point].push(last);
            last = point;
        }
        down[last].push(to);
        up[to].push(last);
    }

    let mut rows: Vec<Vec<usize>> = vec![Vec::new(); depth_of_layers];
    let mut by_key: Vec<usize> = (0..node_layer.len()).collect();
    by_key.sort_by_key(|&v| first_key[v]);
    for v in by_key {
        rows[node_layer[v]].push(v);
    }
    let rows = order(rows, &up, &down);

    // The bands of the layers along the flow.
    let mut band = vec![0; depth_of_layers];
    for v in 0..n {
        band[layer[v]] = band[layer[v]].max(sizes[v][1]);
    }
    let mut top = vec![0; depth_of_layers];
    for l in 1..depth_of_layers {
        top[l] = top[l - 1] + band[l - 1] + LAYER_GAP;
    }
    let depth = top.last().copied().unwrap_or(0) + band.last().copied().unwrap_or(0);

    let x = coordinates(&rows, &node_along, &up, &down, n);
    let along = (0..n).map(|v| x[v] + sizes[v][0]).max().unwrap_or(0);
    let places = (0..n)
        .map(|v| [x[v], top[layer[v]] + (band[layer[v]] - sizes[v][1]) / 2])
        .collect();
    (places, [along, depth])
}

/// The edges with each one that closes a cycle reversed: a depth-first search from each box
/// in the order written, following the edges in the order written.
fn acyclic(n: usize, edges: &[(usize, usize)]) -> Vec<(usize, usize)> {
    let mut out: Vec<Vec<usize>> = vec![Vec::new(); n];
    for (e, &(from, _)) in edges.iter().enumerate() {
        out[from].push(e);
    }
    // 0: not reached; 1: open, on the path; 2: closed.
    let mut state = vec![0_u8; n];
    let mut reversed = vec![false; edges.len()];
    for start in 0..n {
        if state[start] != 0 {
            continue;
        }
        let mut stack: Vec<(usize, usize)> = vec![(start, 0)];
        state[start] = 1;
        while let Some(&mut (v, ref mut next)) = stack.last_mut() {
            if let Some(&e) = out[v].get(*next) {
                *next += 1;
                let to = edges[e].1;
                match state[to] {
                    0 => {
                        state[to] = 1;
                        stack.push((to, 0));
                    }
                    1 => reversed[e] = true,
                    _ => {}
                }
            } else {
                state[v] = 2;
                stack.pop();
            }
        }
    }
    edges
        .iter()
        .zip(reversed)
        .map(|(&(from, to), back)| if back { (to, from) } else { (from, to) })
        .collect()
}

/// The layer of each box: the one after its deepest predecessor, then a box with no
/// predecessor moved down next to its first successor.
fn layers(n: usize, edges: &[(usize, usize)]) -> Vec<usize> {
    let mut incoming = vec![0_usize; n];
    let mut out: Vec<Vec<usize>> = vec![Vec::new(); n];
    for &(from, to) in edges {
        incoming[to] += 1;
        out[from].push(to);
    }
    // A topological order that takes the first box written among those ready.
    let mut ready: std::collections::BTreeSet<usize> =
        (0..n).filter(|&v| incoming[v] == 0).collect();
    let mut left = incoming.clone();
    let mut sorted = Vec::with_capacity(n);
    while let Some(v) = ready.pop_first() {
        sorted.push(v);
        for &to in &out[v] {
            left[to] -= 1;
            if left[to] == 0 {
                ready.insert(to);
            }
        }
    }
    let mut layer = vec![0; n];
    for &v in &sorted {
        for &to in &out[v] {
            layer[to] = layer[to].max(layer[v] + 1);
        }
    }
    for &v in sorted.iter().rev() {
        if incoming[v] == 0
            && let Some(nearest) = out[v].iter().map(|&to| layer[to]).min()
        {
            layer[v] = nearest - 1;
        }
    }
    layer
}

/// A barycenter as a fraction, compared without division.
#[derive(Clone, Copy)]
struct Fraction(i64, i64);

impl Fraction {
    fn cmp(self, other: Self) -> std::cmp::Ordering {
        (i128::from(self.0) * i128::from(other.1)).cmp(&(i128::from(other.0) * i128::from(self.1)))
    }
}

/// The order of each layer after the sweeps of the barycenter method: the order with the
/// fewest crossings met, the first one on a tie.
fn order(mut rows: Vec<Vec<usize>>, up: &[Vec<usize>], down: &[Vec<usize>]) -> Vec<Vec<usize>> {
    let nodes = up.len();
    let mut position = vec![0_usize; nodes];
    let place = |rows: &[Vec<usize>], position: &mut [usize]| {
        for row in rows {
            for (i, &v) in row.iter().enumerate() {
                position[v] = i;
            }
        }
    };
    place(&rows, &mut position);
    let mut best = rows.clone();
    let mut fewest = crossings(&rows, down, &position);
    for sweep in 0..ORDER_SWEEPS {
        let downward = sweep % 2 == 0;
        let layers: Vec<usize> = if downward {
            (1..rows.len()).collect()
        } else {
            (0..rows.len().saturating_sub(1)).rev().collect()
        };
        for l in layers {
            let neighbors = if downward { up } else { down };
            let mut keyed: Vec<(Fraction, usize)> = rows[l]
                .iter()
                .map(|&v| {
                    let found = &neighbors[v];
                    let key = if found.is_empty() {
                        Fraction(count(position[v]), 1)
                    } else {
                        Fraction(
                            found.iter().map(|&w| count(position[w])).sum(),
                            count(found.len()),
                        )
                    };
                    (key, v)
                })
                .collect();
            keyed.sort_by(|a, b| a.0.cmp(b.0));
            rows[l] = keyed.into_iter().map(|(_, v)| v).collect();
            for (i, &v) in rows[l].iter().enumerate() {
                position[v] = i;
            }
        }
        let now = crossings(&rows, down, &position);
        if now < fewest {
            fewest = now;
            best.clone_from(&rows);
        }
    }
    best
}

/// The crossings of the edges between each pair of adjacent layers.
fn crossings(rows: &[Vec<usize>], down: &[Vec<usize>], position: &[usize]) -> usize {
    let mut total = 0;
    for row in rows {
        let segments: Vec<(usize, usize)> = row
            .iter()
            .flat_map(|&v| down[v].iter().map(move |&w| (position[v], position[w])))
            .collect();
        for (i, &(a1, b1)) in segments.iter().enumerate() {
            for &(a2, b2) in &segments[i + 1..] {
                if (a1 < a2 && b1 > b2) || (a1 > a2 && b1 < b2) {
                    total += 1;
                }
            }
        }
    }
    total
}

/// The place of each node across the flow: each layer packed, then sweeps that move each node
/// under the mean of its neighbors in the layer before as near as the order allows. A box
/// with a box among those neighbors follows the boxes only, so a chain of boxes stays straight
/// and the point of a long edge, the first `boxes` nodes being boxes, steps aside.
fn coordinates(
    rows: &[Vec<usize>],
    along: &[i64],
    up: &[Vec<usize>],
    down: &[Vec<usize>],
    boxes: usize,
) -> Vec<i64> {
    let mut x = vec![0_i64; along.len()];
    for row in rows {
        let mut next = 0;
        for &v in row {
            x[v] = next;
            next += along[v] + BOX_GAP;
        }
    }
    for sweep in 0..PLACE_SWEEPS {
        let downward = sweep % 2 == 0;
        let layers: Vec<usize> = if downward {
            (1..rows.len()).collect()
        } else {
            (0..rows.len().saturating_sub(1)).rev().collect()
        };
        for l in layers {
            let neighbors = if downward { up } else { down };
            let wanted: Vec<i64> = rows[l]
                .iter()
                .map(|&v| {
                    let all = &neighbors[v];
                    let real: Vec<usize> = all.iter().copied().filter(|&w| w < boxes).collect();
                    let found = if v < boxes && !real.is_empty() {
                        &real
                    } else {
                        all
                    };
                    if found.is_empty() {
                        x[v]
                    } else {
                        let center: i64 = found
                            .iter()
                            .map(|&w| 2 * x[w] + along[w])
                            .sum::<i64>()
                            .div_euclid(2 * count(found.len()));
                        center - along[v] / 2
                    }
                })
                .collect();
            let widths: Vec<i64> = rows[l].iter().map(|&v| along[v]).collect();
            let weights: Vec<i64> = rows[l]
                .iter()
                .map(|&v| if v < boxes { BOX_WEIGHT } else { 1 })
                .collect();
            let placed = nearest_in_order(&wanted, &widths, &weights);
            for (&v, p) in rows[l].iter().zip(placed) {
                x[v] = p;
            }
        }
    }
    let least = x.iter().copied().min().unwrap_or(0);
    x.iter().map(|&p| p - least).collect()
}

/// How much more a box's wish counts than the wish of the point of a long edge, when the two
/// cannot both be met: the box keeps its place and the edge steps aside.
const BOX_WEIGHT: i64 = 1000;

/// The places nearest to `wanted`, in the weighted least squares, that keep the order and
/// leave [`BOX_GAP`] between boxes of the given widths: isotonic regression by pooling
/// adjacent violators, in integers.
fn nearest_in_order(wanted: &[i64], widths: &[i64], weights: &[i64]) -> Vec<i64> {
    let mut offset = Vec::with_capacity(wanted.len());
    let mut sum = 0;
    for &w in widths {
        offset.push(sum);
        sum += w + BOX_GAP;
    }
    // Blocks of (weighted sum, weight, members): each block takes the weighted mean of its
    // wishes, shifted by the offsets.
    let mut blocks: Vec<(i64, i64, usize)> = Vec::new();
    for (i, &w) in wanted.iter().enumerate() {
        blocks.push(((w - offset[i]) * weights[i], weights[i], 1));
        while blocks.len() > 1 {
            let (s2, c2, m2) = blocks[blocks.len() - 1];
            let (s1, c1, m1) = blocks[blocks.len() - 2];
            if s1.div_euclid(c1) > s2.div_euclid(c2) {
                blocks.pop();
                let last = blocks.len() - 1;
                blocks[last] = (s1 + s2, c1 + c2, m1 + m2);
            } else {
                break;
            }
        }
    }
    let mut placed = Vec::with_capacity(wanted.len());
    for (s, c, members) in blocks {
        // The mean rounded to the nearest unit, a half up.
        let mean = (2 * s + c).div_euclid(2 * c);
        for _ in 0..members {
            placed.push(mean + offset[placed.len()]);
        }
    }
    placed
}

#[cfg(test)]
mod tests {
    use super::*;

    fn boxes(n: usize) -> Vec<[i64; 2]> {
        vec![[200, 80]; n]
    }

    fn overlap(sizes: &[[i64; 2]], at: &[[i64; 2]]) -> bool {
        (0..at.len()).any(|i| {
            (i + 1..at.len()).any(|j| {
                at[i][0] < at[j][0] + sizes[j][0]
                    && at[j][0] < at[i][0] + sizes[i][0]
                    && at[i][1] < at[j][1] + sizes[j][1]
                    && at[j][1] < at[i][1] + sizes[i][1]
            })
        })
    }

    #[test]
    fn a_loop_keeps_its_boxes_in_the_order_written_and_reverses_the_edge_that_closes_it() {
        // observe -> compare -> act -> observe
        let places = arrange(&boxes(3), &[(0, 1), (1, 2), (2, 0)], Direction::Down);
        // One column, in the order written; the edge back passes beside it, on the left.
        assert_eq!(places.at, vec![[40, 0], [40, 160], [40, 320]]);
        assert_eq!(places.extent, [240, 400]);
    }

    #[test]
    fn parts_that_no_relation_links_sit_side_by_side_in_the_order_of_their_first_box() {
        let places = arrange(&boxes(3), &[(0, 2)], Direction::Down);
        // Each part starts at the top of the drawing.
        assert_eq!(places.at, vec![[0, 0], [280, 0], [0, 160]]);
    }

    #[test]
    fn a_square_of_edges_crosses_nothing() {
        // 0 and 1 above; 2 and 3 below, written in the crossing order.
        let edges = [(0, 3), (1, 2)];
        let places = arrange(&boxes(4), &edges, Direction::Down);
        let [a, b, c, d] = [places.at[0], places.at[1], places.at[2], places.at[3]];
        // 0 above 3 and 1 above 2: the lower boxes swap, so the edges do not cross.
        assert!(a[0] < b[0]);
        assert!(d[0] < c[0]);
    }

    #[test]
    fn no_two_boxes_overlap_in_any_direction() {
        let sizes = vec![
            [200, 80],
            [120, 60],
            [300, 100],
            [200, 80],
            [80, 80],
            [160, 40],
            [200, 80],
        ];
        let edges = [
            (0, 1),
            (0, 2),
            (1, 3),
            (2, 3),
            (3, 4),
            (0, 5),
            (5, 6),
            (6, 0),
            (2, 6),
        ];
        for direction in [
            Direction::Down,
            Direction::Right,
            Direction::Up,
            Direction::Left,
        ] {
            let places = arrange(&sizes, &edges, direction);
            assert!(
                !overlap(&sizes, &places.at),
                "{direction:?}: {:?}",
                places.at
            );
            for (i, at) in places.at.iter().enumerate() {
                assert!(at[0] >= 0 && at[1] >= 0);
                assert!(at[0] + sizes[i][0] <= places.extent[0]);
                assert!(at[1] + sizes[i][1] <= places.extent[1]);
            }
        }
    }

    #[test]
    fn up_and_left_mirror_down_and_right() {
        let edges = [(0, 1), (1, 2)];
        assert_eq!(
            arrange(&boxes(3), &edges, Direction::Up).at,
            vec![[0, 320], [0, 160], [0, 0]]
        );
        assert_eq!(
            arrange(&boxes(3), &edges, Direction::Left).at,
            vec![[560, 0], [280, 0], [0, 0]]
        );
    }

    #[test]
    fn a_long_edge_passes_beside_the_box_between() {
        // 0 -> 1 -> 2, and 0 -> 2 skips a layer: its point keeps the middle box clear.
        let places = arrange(&boxes(3), &[(0, 1), (1, 2), (0, 2)], Direction::Down);
        assert_eq!(places.at[0][1], 0);
        assert_eq!(places.at[1][1], 160);
        assert_eq!(places.at[2][1], 320);
        assert!(!overlap(&boxes(3), &places.at));
    }

    #[test]
    fn past_the_limit_the_boxes_go_on_a_grid_in_the_order_written() {
        let places = arrange(&boxes(MOST_BOXES + 1), &[(0, 1)], Direction::Down);
        assert_eq!(places.at[0], [0, 0]);
        assert_eq!(places.at[1], [240, 0]);
        assert_eq!(places.at[23], [0, 120]);
    }

    #[test]
    fn the_same_graph_gives_the_same_places_every_time() {
        let sizes = boxes(40);
        let edges: Vec<(usize, usize)> = (0..40)
            .flat_map(|i| [(i, (i * 7 + 3) % 40), (i, (i * 13 + 5) % 40)])
            .collect();
        let first = arrange(&sizes, &edges, Direction::Down);
        for _ in 0..20 {
            assert_eq!(arrange(&sizes, &edges, Direction::Down), first);
        }
        assert!(!overlap(&sizes, &first.at));
    }

    #[test]
    fn isotonic_placement_keeps_the_gaps_and_meets_each_wish_it_can() {
        assert_eq!(
            nearest_in_order(&[0, 500], &[200, 200], &[1, 1]),
            vec![0, 500]
        );
        // Both want 100 with the same weight: they share the difference around it.
        assert_eq!(
            nearest_in_order(&[100, 100], &[200, 200], &[1, 1]),
            vec![-20, 220]
        );
        // A box against the point of an edge: the box stays nearer its wish.
        assert_eq!(
            nearest_in_order(&[100, 100], &[200, 0], &[BOX_WEIGHT, 1]),
            vec![100, 340]
        );
    }
}
