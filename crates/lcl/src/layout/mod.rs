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
//! 6.  **Routes.** Each edge leaves its box from a port of the side that faces the flow, spread
//!     along that side, passes through the points reserved for it, and turns only in the gaps
//!     between layers, on a track of its own in each gap.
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
//! // Each edge runs straight down from the bottom of one box to the top of the next.
//! assert_eq!(places.routes[0], Some(vec![[100, 80], [100, 160]]));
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
    /// The route of each edge, in the order given: the points of an orthogonal line from the
    /// side of its first box to the side of its last, in the coordinates of [`Places::at`].
    /// `None` for an edge that was left out, and for every edge of a grid.
    pub routes: Vec<Option<Vec<[i64; 2]>>>,
}

/// Lays out boxes of the given sizes, linked by the given edges from one box to another by
/// their index, so that every edge points in `direction`.
///
/// An edge from a box to itself, or to an index past the boxes, is left out.
///
/// Each edge also gets its route: it leaves its first box from the side facing the flow and
/// enters its last box from the opposite side, at ports spread along each side, and its turns
/// fall in the gaps between layers. An edge that closes a cycle is routed backward and keeps
/// its way: its route still starts at its first box.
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
///
/// // The parent's two edges leave its right side from two ports, a third and two thirds of
/// // the way down, and turn in the middle of the gap toward the middle of each child's left.
/// let places = arrange(&[[200, 90], [200, 80], [200, 80]], &[(0, 1), (0, 2)], Direction::Right);
/// assert_eq!(places.at[0], [0, 55]);
/// assert_eq!(places.routes[0], Some(vec![[200, 85], [240, 85], [240, 40], [280, 40]]));
/// assert_eq!(places.routes[1], Some(vec![[200, 115], [240, 115], [240, 160], [280, 160]]));
/// ```
#[must_use]
pub fn arrange(sizes: &[[i64; 2]], edges: &[(usize, usize)], direction: Direction) -> Places {
    arrange_spaced(sizes, edges, direction, LAYER_GAP)
}

/// Lays out boxes as [`arrange`] does, with `gap` scene units between two layers in place of
/// [`LAYER_GAP`]: a Mermaid flowchart whose edges carry labels needs room for them between the
/// layers (design 23).
///
/// ```
/// use lcl::layout::{arrange_spaced, Direction};
/// let places = arrange_spaced(&[[200, 80], [200, 80]], &[(0, 1)], Direction::Right, 160);
/// assert_eq!(places.at, vec![[0, 0], [360, 0]]);
/// ```
#[must_use]
pub fn arrange_spaced(
    sizes: &[[i64; 2]],
    edges: &[(usize, usize)],
    direction: Direction,
    gap: i64,
) -> Places {
    let n = sizes.len();
    let given = edges.len();
    // The edges kept, each with its index among those given.
    let edges: Vec<(usize, (usize, usize))> = edges
        .iter()
        .copied()
        .enumerate()
        .filter(|&(_, (from, to))| from != to && from < n && to < n)
        .collect();
    if n > MOST_BOXES {
        return grid(sizes, given);
    }
    // Sizes across the flow (`along`, the width when the flow goes down) and along it (`depth`).
    let flowed: Vec<[i64; 2]> = sizes
        .iter()
        .map(|&[w, h]| if direction.across() { [h, w] } else { [w, h] })
        .collect();
    let mut at = vec![[0, 0]; n];
    let mut routes: Vec<Option<Vec<[i64; 2]>>> = vec![None; given];
    let mut along_end = 0;
    let mut depth_end = 0;
    let linked: Vec<(usize, usize)> = edges.iter().map(|&(_, edge)| edge).collect();
    for part in parts(n, &linked) {
        let local: Vec<usize> = {
            let mut index = vec![usize::MAX; n];
            for (i, &v) in part.iter().enumerate() {
                index[v] = i;
            }
            index
        };
        let (given_index, part_edges): (Vec<usize>, Vec<(usize, usize)>) = edges
            .iter()
            .filter(|&&(_, (from, _))| local[from] != usize::MAX)
            .map(|&(e, (from, to))| (e, (local[from], local[to])))
            .unzip();
        let part_sizes: Vec<[i64; 2]> = part.iter().map(|&v| flowed[v]).collect();
        let (places, part_routes, [along, depth]) = layered(&part_sizes, &part_edges, gap);
        let start = if along_end == 0 {
            0
        } else {
            along_end + PART_GAP
        };
        for (i, &v) in part.iter().enumerate() {
            at[v] = [start + places[i][0], places[i][1]];
        }
        for (route, e) in part_routes.into_iter().zip(given_index) {
            routes[e] = Some(route.into_iter().map(|[a, d]| [start + a, d]).collect());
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
    let page = |[a, d]: [i64; 2]| match direction {
        Direction::Down => [a, d],
        Direction::Up => [a, depth_end - d],
        Direction::Right => [d, a],
        Direction::Left => [depth_end - d, a],
    };
    let routes = routes
        .into_iter()
        .map(|route| route.map(|points| points.into_iter().map(page).collect()))
        .collect();
    let extent = if direction.across() {
        [depth_end, along_end]
    } else {
        [along_end, depth_end]
    };
    Places { at, extent, routes }
}

/// Boxes on a grid in the order written, for a view past [`MOST_BOXES`].
fn grid(sizes: &[[i64; 2]], edges: usize) -> Places {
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
        routes: vec![None; edges],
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

/// The places of the boxes of a part, the route of each of its edges and its extent, on the
/// flow's axes.
type Part = (Vec<[i64; 2]>, Vec<Vec<[i64; 2]>>, [i64; 2]);

/// The layered layout of one part: the places of its boxes on the flow's axes, the route of
/// each of its edges on the same axes, and its extent.
fn layered(sizes: &[[i64; 2]], given: &[(usize, usize)], gap: i64) -> Part {
    let n = sizes.len();
    let edges = acyclic(n, given);
    let layer = layers(n, &edges);
    let depth_of_layers = layer.iter().copied().max().map_or(0, |deepest| deepest + 1);

    // The nodes of the layered graph: the boxes, then one point a layer for each long edge.
    let mut node_layer = layer.clone();
    let mut node_along: Vec<i64> = sizes.iter().map(|s| s[0]).collect();
    // The key of the first order: a box by its index, a point after the box its edge leaves.
    let mut first_key: Vec<(usize, usize)> = (0..n).map(|v| (v, 0)).collect();
    let mut down: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut up: Vec<Vec<usize>> = vec![Vec::new(); n];
    // The nodes each edge passes through, from its upper box to its lower one.
    let mut chains: Vec<Vec<usize>> = Vec::with_capacity(edges.len());
    for (e, &(from, to)) in edges.iter().enumerate() {
        let mut chain = vec![from];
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
            chain.push(point);
            last = point;
        }
        down[last].push(to);
        up[to].push(last);
        chain.push(to);
        chains.push(chain);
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
        top[l] = top[l - 1] + band[l - 1] + gap;
    }
    let depth = top.last().copied().unwrap_or(0) + band.last().copied().unwrap_or(0);

    let x = coordinates(&rows, &node_along, &up, &down, n);
    // The points of long edges count too, so a route never leaves the drawing.
    let along = (0..node_along.len())
        .map(|v| x[v] + node_along[v])
        .max()
        .unwrap_or(0);
    let places: Vec<[i64; 2]> = (0..n)
        .map(|v| [x[v], top[layer[v]] + (band[layer[v]] - sizes[v][1]) / 2])
        .collect();
    let lanes = Lanes {
        sizes,
        places: &places,
        x: &x,
        node_layer: &node_layer,
        top: &top,
        band: &band,
    };
    let mut routes = lanes.routes(&chains);
    for (route, (&upper, &written)) in routes.iter_mut().zip(edges.iter().zip(given)) {
        // An edge laid out against its way is drawn from its first box all the same.
        if upper != written {
            route.reverse();
        }
    }
    (places, routes, [along, depth])
}

/// The least distance between a port moved to run an edge straight and a corner of its box,
/// in scene units.
const PORT_MARGIN: i64 = 10;

/// What routing needs of a laid-out part, on the flow's axes.
struct Lanes<'a> {
    sizes: &'a [[i64; 2]],
    places: &'a [[i64; 2]],
    x: &'a [i64],
    node_layer: &'a [usize],
    top: &'a [i64],
    band: &'a [i64],
}

/// One turn of a route in the gap below a layer: from one column to another.
struct Turn {
    edge: usize,
    step: usize,
    from: i64,
    to: i64,
}

impl Lanes<'_> {
    /// The center of a node across the flow.
    fn center(&self, v: usize) -> i64 {
        if v < self.sizes.len() {
            self.x[v] + self.sizes[v][0] / 2
        } else {
            self.x[v]
        }
    }

    /// The route of each chain, from its upper box to its lower one.
    fn routes(&self, chains: &[Vec<usize>]) -> Vec<Vec<[i64; 2]>> {
        let boxes = self.sizes.len();
        // The ports of each box: its edges, ordered across the flow by where they go.
        let mut leaving: Vec<Vec<usize>> = vec![Vec::new(); boxes];
        let mut entering: Vec<Vec<usize>> = vec![Vec::new(); boxes];
        for (e, chain) in chains.iter().enumerate() {
            leaving[chain[0]].push(e);
            entering[chain[chain.len() - 1]].push(e);
        }
        let mut out_port = vec![0; chains.len()];
        let mut in_port = vec![0; chains.len()];
        for v in 0..boxes {
            leaving[v].sort_by_key(|&e| (self.center(chains[e][1]), e));
            entering[v].sort_by_key(|&e| (self.center(chains[e][chains[e].len() - 2]), e));
            for (ports, list) in [(&mut out_port, &leaving[v]), (&mut in_port, &entering[v])] {
                let k = count(list.len());
                for (i, &e) in list.iter().enumerate() {
                    ports[e] = self.x[v] + self.sizes[v][0] * (count(i) + 1) / (k + 1);
                }
            }
        }
        // An edge between boxes of adjacent layers runs straight when one of its ends has no
        // other edge on that side and the other end's port faces that side, away from its
        // corners.
        let faces = |v: usize, column: i64| {
            self.x[v] + PORT_MARGIN <= column
                && column <= self.x[v] + self.sizes[v][0] - PORT_MARGIN
        };
        for (e, chain) in chains.iter().enumerate() {
            if let [from, to] = chain[..] {
                if entering[to].len() == 1 && faces(to, out_port[e]) {
                    in_port[e] = out_port[e];
                } else if leaving[from].len() == 1 && faces(from, in_port[e]) {
                    out_port[e] = in_port[e];
                }
            }
        }
        // The column of each chain at each of its nodes.
        let columns: Vec<Vec<i64>> = chains
            .iter()
            .enumerate()
            .map(|(e, chain)| {
                let last = chain.len() - 1;
                chain
                    .iter()
                    .enumerate()
                    .map(|(i, &v)| match i {
                        0 => out_port[e],
                        i if i == last => in_port[e],
                        _ => self.x[v],
                    })
                    .collect()
            })
            .collect();
        // The turns in the gap below each layer, each on a track of its own.
        let mut turns: Vec<Vec<Turn>> = (0..self.top.len()).map(|_| Vec::new()).collect();
        for (e, chain) in chains.iter().enumerate() {
            for step in 0..chain.len() - 1 {
                let (from, to) = (columns[e][step], columns[e][step + 1]);
                if from != to {
                    turns[self.node_layer[chain[step]]].push(Turn {
                        edge: e,
                        step,
                        from,
                        to,
                    });
                }
            }
        }
        let mut depth_of_turn: Vec<Vec<i64>> = chains.iter().map(|c| vec![0; c.len()]).collect();
        for (layer, gap) in turns.iter_mut().enumerate() {
            let gap_top = self.top[layer] + self.band[layer];
            let gap_size = self
                .top
                .get(layer + 1)
                .map_or(LAYER_GAP, |next| next - gap_top);
            for (turn, depth) in tracks(gap, gap_top, gap_size) {
                depth_of_turn[turn.0][turn.1] = depth;
            }
        }
        chains
            .iter()
            .enumerate()
            .map(|(e, chain)| {
                let first = chain[0];
                let last = chain[chain.len() - 1];
                let mut points =
                    vec![[columns[e][0], self.places[first][1] + self.sizes[first][1]]];
                for step in 0..chain.len() - 1 {
                    let (from, to) = (columns[e][step], columns[e][step + 1]);
                    if from != to {
                        let depth = depth_of_turn[e][step];
                        points.push([from, depth]);
                        points.push([to, depth]);
                    }
                }
                points.push([columns[e][chain.len() - 1], self.places[last][1]]);
                straightened(points)
            })
            .collect()
    }
}

/// The depth of each turn in one gap. Turns whose spans overlap take different tracks, spread
/// evenly across the gap. A turn toward larger columns goes higher the further along it
/// starts, and a turn toward smaller ones the further back, so that two turns the same way do
/// not cross.
fn tracks(turns: &mut [Turn], gap_top: i64, gap_size: i64) -> Vec<((usize, usize), i64)> {
    turns.sort_by_key(|turn| {
        let forward = turn.to > turn.from;
        (
            !forward,
            if forward { -turn.from } else { turn.from },
            turn.edge,
        )
    });
    let span = |turn: &Turn| (turn.from.min(turn.to), turn.from.max(turn.to));
    let mut track = vec![0_i64; turns.len()];
    for i in 0..turns.len() {
        let (lo, hi) = span(&turns[i]);
        track[i] = (0..i)
            .filter(|&j| {
                let (other_lo, other_hi) = span(&turns[j]);
                lo <= other_hi && other_lo <= hi
            })
            .map(|j| track[j] + 1)
            .max()
            .unwrap_or(0);
    }
    let used = track.iter().copied().max().map_or(0, |deepest| deepest + 1);
    turns
        .iter()
        .zip(track)
        .map(|(turn, t)| {
            (
                (turn.edge, turn.step),
                gap_top + gap_size * (t + 1) / (used + 1),
            )
        })
        .collect()
}

/// A route without its repeated points and without the points in the middle of a straight run.
fn straightened(points: Vec<[i64; 2]>) -> Vec<[i64; 2]> {
    let mut kept: Vec<[i64; 2]> = Vec::with_capacity(points.len());
    for point in points {
        if kept.last() == Some(&point) {
            continue;
        }
        if kept.len() >= 2 {
            let [a, b] = [kept[kept.len() - 2], kept[kept.len() - 1]];
            if (a[0] == b[0] && b[0] == point[0]) || (a[1] == b[1] && b[1] == point[1]) {
                kept.pop();
            }
        }
        kept.push(point);
    }
    kept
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

    /// Whether an axis-aligned segment passes through the inside of a box.
    fn through(a: [i64; 2], b: [i64; 2], at: [i64; 2], size: [i64; 2]) -> bool {
        let (x0, x1) = (a[0].min(b[0]), a[0].max(b[0]));
        let (y0, y1) = (a[1].min(b[1]), a[1].max(b[1]));
        let [left, top, right, bottom] = [at[0], at[1], at[0] + size[0], at[1] + size[1]];
        if x0 == x1 {
            left < x0 && x0 < right && y0 < bottom && y1 > top
        } else {
            top < y0 && y0 < bottom && x0 < right && x1 > left
        }
    }

    /// Whether a point lies on the outline of a box.
    fn on_side(point: [i64; 2], at: [i64; 2], size: [i64; 2]) -> bool {
        let inside_x = at[0] <= point[0] && point[0] <= at[0] + size[0];
        let inside_y = at[1] <= point[1] && point[1] <= at[1] + size[1];
        (inside_x && (point[1] == at[1] || point[1] == at[1] + size[1]))
            || (inside_y && (point[0] == at[0] || point[0] == at[0] + size[0]))
    }

    #[test]
    fn every_route_is_orthogonal_runs_from_side_to_side_and_crosses_no_box() {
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
            (0, 4),
        ];
        for direction in [
            Direction::Down,
            Direction::Right,
            Direction::Up,
            Direction::Left,
        ] {
            let places = arrange(&sizes, &edges, direction);
            for (e, &(from, to)) in edges.iter().enumerate() {
                let route = places.routes[e].as_ref().expect("every edge is routed");
                let context = format!("{direction:?}, edge {e}: {route:?}");
                assert!(route.len() >= 2, "{context}");
                assert!(on_side(route[0], places.at[from], sizes[from]), "{context}");
                assert!(
                    on_side(route[route.len() - 1], places.at[to], sizes[to]),
                    "{context}"
                );
                for pair in route.windows(2) {
                    let [a, b] = [pair[0], pair[1]];
                    assert!(a[0] == b[0] || a[1] == b[1], "not orthogonal: {context}");
                    for (v, &at) in places.at.iter().enumerate() {
                        assert!(!through(a, b, at, sizes[v]), "through box {v}: {context}");
                    }
                }
                for point in route {
                    assert!(point[0] >= 0 && point[0] <= places.extent[0], "{context}");
                    assert!(point[1] >= 0 && point[1] <= places.extent[1], "{context}");
                }
            }
        }
    }

    #[test]
    fn the_edge_that_closes_a_loop_goes_around_the_box_between_and_keeps_its_way() {
        // observe -> compare -> act -> observe: the last edge goes back up beside compare.
        let places = arrange(&boxes(3), &[(0, 1), (1, 2), (2, 0)], Direction::Down);
        // The edge down to compare runs straight from the second port of observe.
        assert_eq!(places.routes[0], Some(vec![[173, 80], [173, 160]]));
        // It leaves the top of act, beside the edge that enters it, passes left of compare, and
        // enters observe from below.
        let back = places.routes[2].clone().expect("routed");
        assert_eq!(back.first(), Some(&[106, 320]));
        assert_eq!(back.last(), Some(&[106, 80]));
        assert!(back.iter().any(|point| point[0] == 0));
    }

    #[test]
    fn the_edges_of_one_side_leave_from_ports_spread_along_it() {
        let places = arrange(&boxes(4), &[(0, 1), (0, 2), (0, 3)], Direction::Down);
        let ports: Vec<[i64; 2]> = places
            .routes
            .iter()
            .map(|route| route.as_ref().expect("routed")[0])
            .collect();
        let left = places.at[0][0];
        assert_eq!(
            ports,
            vec![[left + 50, 80], [left + 100, 80], [left + 150, 80]]
        );
    }

    #[test]
    fn two_turns_in_one_gap_take_separate_tracks() {
        // Two parents whose children sit far from them on opposite sides force turns that
        // overlap in the one gap: they must not share a depth.
        let edges = [(0, 3), (1, 2), (0, 2), (1, 3)];
        let places = arrange(&boxes(4), &edges, Direction::Down);
        let mut depths: Vec<(i64, i64, i64)> = Vec::new();
        for route in places.routes.iter().flatten() {
            for pair in route.windows(2) {
                if pair[0][1] == pair[1][1] {
                    let (lo, hi) = (pair[0][0].min(pair[1][0]), pair[0][0].max(pair[1][0]));
                    for &(depth, other_lo, other_hi) in &depths {
                        if lo <= other_hi && other_lo <= hi {
                            assert_ne!(depth, pair[0][1], "{:?}", places.routes);
                        }
                    }
                    depths.push((pair[0][1], lo, hi));
                }
            }
        }
        assert!(!depths.is_empty());
    }

    #[test]
    fn past_the_limit_the_boxes_go_on_a_grid_in_the_order_written() {
        let places = arrange(&boxes(MOST_BOXES + 1), &[(0, 1)], Direction::Down);
        assert_eq!(places.routes, vec![None]);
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
