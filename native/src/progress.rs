pub(crate) fn fraction(value: f32, minimum: f32, maximum: f32) -> f32 {
    if maximum <= minimum || ![value, minimum, maximum].iter().all(|x| x.is_finite()) {
        return 0.;
    }
    ((f64::from(value) - f64::from(minimum)) / (f64::from(maximum) - f64::from(minimum)))
        .clamp(0., 1.) as f32
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn normalizes_and_clamps_progress() {
        assert_eq!(fraction(30., 20., 60.), 0.25);
        assert_eq!(fraction(-1., 0., 100.), 0.);
        assert_eq!(fraction(120., 0., 100.), 1.);
        assert_eq!(fraction(0., f32::MIN, f32::MAX), 0.5);
    }
    #[test]
    fn invalid_ranges_render_empty() {
        assert_eq!(fraction(10., 10., 10.), 0.);
        assert_eq!(fraction(10., 20., 10.), 0.);
        assert_eq!(fraction(f32::NAN, 0., 1.), 0.);
    }
}
