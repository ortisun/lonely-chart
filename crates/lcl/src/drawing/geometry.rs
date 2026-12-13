//! The geometry the readers of drawings share: where a line leaves a box, the route of a
//! connector a tool computes when it draws, and where a label stands along a line
//! (design 30, decision 3).
//!
//! Only addition, subtraction, multiplication, division, square roots and comparisons are
//! used, so the same file gives the same bits on every machine and in WebAssembly
//! (design 30, decision 4). Numbers are rounded once, when a reader writes a part.
//!
//! Points are compared exactly: two points of a route are on one line when they share a
//! coordinate, which the arithmetic here gives exactly, never within a margin.

#![allow(clippy::float_cmp)]

/// A point, in the coordinates of the drawing.
pub(crate) type Point = [f64; 2];

/// A box of a drawing: its corner, its size and the outline a line is clipped to.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Area {
    pub(crate) x: f64,
    pub(crate) y: f64,
    pub(crate) width: f64,
    pub(crate) height: f64,
    pub(crate) outline: Outline,
}

/// The outline of a box, where a line that leaves it starts.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Outline {
    Rectangle,
    Ellipse,
    Diamond,
}

impl Area {
    pub(crate) fn middle(&self) -> Point {
        [self.x + self.width / 2.0, self.y + self.height / 2.0]
    }

    /// The point of the box at the fractions `fx` and `fy` of its width and height, as a
    /// constraint `exitX` and `exitY` names it.
    pub(crate) fn at(&self, fx: f64, fy: f64) -> Point {
        [self.x + fx * self.width, self.y + fy * self.height]
    }

    /// Where a line from the middle of the box toward `toward` crosses its outline.
    pub(crate) fn clip(&self, toward: Point) -> Point {
        let [cx, cy] = self.middle();
        let (dx, dy) = (toward[0] - cx, toward[1] - cy);
        let (rx, ry) = (self.width / 2.0, self.height / 2.0);
        if (dx == 0.0 && dy == 0.0) || rx <= 0.0 || ry <= 0.0 {
            return [cx, cy];
        }
        // The fraction of the way to `toward` at which the outline is reached.
        let scale = match self.outline {
            Outline::Rectangle => {
                let sx = if dx == 0.0 {
                    f64::INFINITY
                } else {
                    rx / dx.abs()
                };
                let sy = if dy == 0.0 {
                    f64::INFINITY
                } else {
                    ry / dy.abs()
                };
                sx.min(sy)
            }
            Outline::Ellipse => 1.0 / ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry)).sqrt(),
            Outline::Diamond => 1.0 / (dx.abs() / rx + dy.abs() / ry),
        };
        [cx + dx * scale, cy + dy * scale]
    }

    /// The side of the box a line toward `toward` leaves by: true for the left or the right
    /// side, false for the top or the bottom, comparing the distance across each half.
    fn leaves_sideways(&self, toward: Point) -> bool {
        let [cx, cy] = self.middle();
        let across = (toward[0] - cx).abs() * self.height.max(1.0);
        let down = (toward[1] - cy).abs() * self.width.max(1.0);
        across >= down
    }

    /// The middle of the side of the box that faces `toward`.
    fn facing(&self, toward: Point) -> Point {
        let [cx, cy] = self.middle();
        if self.leaves_sideways(toward) {
            if toward[0] >= cx {
                [self.x + self.width, cy]
            } else {
                [self.x, cy]
            }
        } else if toward[1] >= cy {
            [cx, self.y + self.height]
        } else {
            [cx, self.y]
        }
    }
}

/// One end of a line: a box it leaves or enters, with the point its constraint names, or a
/// point alone.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum End {
    Box { area: Area, fixed: Option<Point> },
    Point(Point),
}

impl End {
    fn middle(&self) -> Point {
        match self {
            Self::Box {
                fixed: Some(point), ..
            }
            | Self::Point(point) => *point,
            Self::Box { area, fixed: None } => area.middle(),
        }
    }
}

/// The route of a straight line from `start` through `points` to `end`, each end on the
/// outline of its box, toward the point next to it.
pub(crate) fn straight(start: End, points: &[Point], end: End) -> Vec<Point> {
    let first_toward = points.first().copied().unwrap_or_else(|| end.middle());
    let last_toward = points.last().copied().unwrap_or_else(|| start.middle());
    let mut route = vec![leave(start, first_toward)];
    route.extend_from_slice(points);
    route.push(leave(end, last_toward));
    route
}

fn leave(end: End, toward: Point) -> Point {
    match end {
        End::Box {
            fixed: Some(point), ..
        }
        | End::Point(point) => point,
        End::Box { area, fixed: None } => area.clip(toward),
    }
}

/// The route of a connector that turns at right angles, as Draw.io's orthogonal and elbow
/// styles draw it: it leaves its first box by the side that faces the next point, passes
/// through the file's points, and enters its last box by the side that faces the point
/// before. Between two points it turns once, or twice through the middle when it leaves and
/// enters across the same direction.
pub(crate) fn orthogonal(start: End, points: &[Point], end: End) -> Vec<Point> {
    let first_toward = points.first().copied().unwrap_or_else(|| end.middle());
    let last_toward = points.last().copied().unwrap_or_else(|| start.middle());
    let (from, from_sideways) = side(start, first_toward);
    let (to, to_sideways) = side(end, last_toward);
    let mut stops = vec![from];
    stops.extend_from_slice(points);
    stops.push(to);
    let mut route = vec![from];
    let count = stops.len();
    for index in 1..count {
        let a = stops[index - 1];
        let b = stops[index];
        let sideways = if index == 1 {
            from_sideways
        } else {
            // After a point of the file, go on across the direction the line came in by.
            let before = route[route.len().saturating_sub(2)];
            before[1] == a[1]
        };
        let entering_sideways = if index + 1 == count {
            Some(to_sideways)
        } else {
            None
        };
        if a[0] == b[0] || a[1] == b[1] {
            route.push(b);
            continue;
        }
        match entering_sideways {
            Some(enter) if enter == sideways && sideways => {
                let middle = f64::midpoint(a[0], b[0]);
                route.push([middle, a[1]]);
                route.push([middle, b[1]]);
            }
            Some(enter) if enter == sideways => {
                let middle = f64::midpoint(a[1], b[1]);
                route.push([a[0], middle]);
                route.push([b[0], middle]);
            }
            _ if sideways => route.push([b[0], a[1]]),
            _ => route.push([a[0], b[1]]),
        }
        route.push(b);
    }
    route.dedup();
    route
}

/// The point an end of an orthogonal route stands at, and whether it leaves sideways.
fn side(end: End, toward: Point) -> (Point, bool) {
    match end {
        End::Point(point) => (
            point,
            (toward[0] - point[0]).abs() >= (toward[1] - point[1]).abs(),
        ),
        End::Box {
            area,
            fixed: Some(point),
        } => {
            // A constraint on the left or the right side leaves sideways.
            let on_side = point[0] <= area.x || point[0] >= area.x + area.width;
            (point, on_side)
        }
        End::Box { area, fixed: None } => (area.facing(toward), area.leaves_sideways(toward)),
    }
}

/// The length of a route.
pub(crate) fn length(route: &[Point]) -> f64 {
    route
        .windows(2)
        .map(|pair| distance(pair[0], pair[1]))
        .sum()
}

fn distance(a: Point, b: Point) -> f64 {
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    (dx * dx + dy * dy).sqrt()
}

/// The point at `fraction` of the length of a route, from 0 at its start to 1 at its end,
/// and the unit vector across the route there, to its left, for a label set off from it.
pub(crate) fn along(route: &[Point], fraction: f64) -> (Point, Point) {
    let total = length(route);
    let mut left = fraction.clamp(0.0, 1.0) * total;
    for pair in route.windows(2) {
        let step = distance(pair[0], pair[1]);
        if step > 0.0 && (left <= step) {
            let t = left / step;
            let point = [
                pair[0][0] + (pair[1][0] - pair[0][0]) * t,
                pair[0][1] + (pair[1][1] - pair[0][1]) * t,
            ];
            let across = [
                -(pair[1][1] - pair[0][1]) / step,
                (pair[1][0] - pair[0][0]) / step,
            ];
            return (point, across);
        }
        left -= step;
    }
    (route.last().copied().unwrap_or([0.0, 0.0]), [0.0, 0.0])
}

// Used by the reader of Excalidraw's strokes (design 30, build step 2).
#[allow(dead_code)]
/// Thin a list of points to at most `most`, keeping the first, the last, and every n-th
/// between, n the smallest whole number that fits (design 30, decision 5).
pub(crate) fn thin(points: &[Point], most: usize) -> Vec<Point> {
    if points.len() <= most || most < 2 {
        return points.to_vec();
    }
    let inner = points.len() - 2;
    let room = most - 2;
    let step = inner.div_ceil(room.max(1));
    let mut kept = vec![points[0]];
    kept.extend(
        points[1..points.len() - 1]
            .iter()
            .step_by(step.max(1))
            .copied(),
    );
    kept.push(points[points.len() - 1]);
    kept
}

#[cfg(test)]
mod tests {
    use super::*;

    fn area(outline: Outline) -> Area {
        Area {
            x: 0.0,
            y: 0.0,
            width: 100.0,
            height: 50.0,
            outline,
        }
    }

    #[test]
    fn a_line_leaves_each_outline_where_it_crosses_it() {
        assert_eq!(area(Outline::Rectangle).clip([200.0, 25.0]), [100.0, 25.0]);
        assert_eq!(area(Outline::Rectangle).clip([50.0, 200.0]), [50.0, 50.0]);
        assert_eq!(area(Outline::Ellipse).clip([200.0, 25.0]), [100.0, 25.0]);
        assert_eq!(area(Outline::Diamond).clip([50.0, -100.0]), [50.0, 0.0]);
        // Halfway along the diagonal of a diamond, the line meets its side.
        let [x, y] = area(Outline::Diamond).clip([150.0, 75.0]);
        assert!((x - 75.0).abs() < 1e-9 && (y - 37.5).abs() < 1e-9);
    }

    #[test]
    fn an_orthogonal_route_turns_through_the_middle_between_boxes_side_by_side() {
        let a = End::Box {
            area: area(Outline::Rectangle),
            fixed: None,
        };
        let b = End::Box {
            area: Area {
                x: 500.0,
                y: 200.0,
                width: 100.0,
                height: 50.0,
                outline: Outline::Rectangle,
            },
            fixed: None,
        };
        let route = orthogonal(a, &[], b);
        assert_eq!(
            route,
            vec![[100.0, 25.0], [300.0, 25.0], [300.0, 225.0], [500.0, 225.0]]
        );
        // Every segment is horizontal or vertical.
        assert!(
            route
                .windows(2)
                .all(|p| p[0][0] == p[1][0] || p[0][1] == p[1][1])
        );
    }

    #[test]
    fn a_route_through_points_keeps_its_right_angles() {
        let a = End::Point([0.0, 0.0]);
        let b = End::Point([100.0, 100.0]);
        let route = orthogonal(a, &[[50.0, 20.0]], b);
        assert!(
            route
                .windows(2)
                .all(|p| p[0][0] == p[1][0] || p[0][1] == p[1][1])
        );
        assert!(route.contains(&[50.0, 20.0]));
    }

    #[test]
    fn a_label_stands_at_a_fraction_of_the_route() {
        let route = [[0.0, 0.0], [100.0, 0.0], [100.0, 100.0]];
        assert_eq!(along(&route, 0.5).0, [100.0, 0.0]);
        assert_eq!(along(&route, 0.25).0, [50.0, 0.0]);
        assert_eq!(along(&route, 0.25).1, [-0.0, 1.0]);
    }

    #[test]
    fn thinning_keeps_both_ends_and_fits_the_limit() {
        let points: Vec<Point> = (0..1001).map(|i| [f64::from(i), 0.0]).collect();
        let kept = thin(&points, 500);
        assert!(kept.len() <= 500);
        assert_eq!(kept.first(), Some(&[0.0, 0.0]));
        assert_eq!(kept.last(), Some(&[1000.0, 0.0]));
        assert_eq!(thin(&points[..10], 500).len(), 10);
    }
}
